const express = require('express');
const winston = require('winston');
const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');

const config = require('../config/config.json');

const app = express();
const PORT = process.env.REVIEW_ENGINE_PORT || config.reviewEnginePort || 3001;

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/review-engine.log', maxsize: 5242880 })
  ]
});

// Azure DevOps API client
class AzureDevOpsClient {
  constructor(config) {
    this.organization = config.azureDevOps.organization;
    this.project = config.azureDevOps.project;
    this.pat = config.azureDevOps.pat;
    this.baseUrl = `https://dev.azure.com/${this.organization}/${this.project}/_apis`;
  }

  async getPullRequest(prId) {
    const url = `${this.baseUrl}/git/repositories/${config.azureDevOps.repositoryId}/pullRequests/${prId}?api-version=7.1`;
    return this._makeRequest(url);
  }

  async getPullRequestChanges(prId) {
    const url = `${this.baseUrl}/git/repositories/${config.azureDevOps.repositoryId}/pullRequests/${prId}/changes?api-version=7.1`;
    return this._makeRequest(url);
  }

  async postComment(prId, comment) {
    const url = `${this.baseUrl}/git/repositories/${config.azureDevOps.repositoryId}/pullRequests/${prId}/threads?api-version=7.1`;
    return this._makeRequest(url, {
      method: 'POST',
      body: JSON.stringify({
        comments: [{ message: comment }],
        status: 'active'
      })
    });
  }

  async postReview(prId, review) {
    const url = `${this.baseUrl}/git/repositories/${config.azureDevOps.repositoryId}/pullRequests/${prId}/reviewers?api-version=7.1`;
    // This posts as a reviewer with a vote (-1 to 10, where 10 is approved)
    return this._makeRequest(url, {
      method: 'POST',
      body: JSON.stringify({
        reviewerUrl: `https://vssps.dev.azure.com/${this.organization}/_apis/Identities/${review.userId}`,
        vote: review.vote,
        comments: review.comments
      })
    });
  }

  async _makeRequest(url, options = {}) {
    const auth = Buffer.from(`:${this.pat}`).toString('base64');
    const defaultOptions = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`
      }
    };
    const finalOptions = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, finalOptions);
      if (!response.ok) {
        const error = await response.text();
        logger.error({ message: 'Azure DevOps API error', status: response.status, error });
        throw new Error(`Azure DevOps API error: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      logger.error({ message: 'Error making Azure DevOps request', error: error.message });
      throw error;
    }
  }
}

// Claude API client for code review
class ClaudeReviewClient {
  constructor(config) {
    this.apiKey = config.claude.apiKey;
    this.model = config.claude.model || 'claude-sonnet-4-6';
  }

  async reviewCode(files, policySettings) {
    const prompt = this._buildReviewPrompt(files, policySettings);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 8192,
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.status}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      logger.error({ message: 'Error calling Claude API', error: error.message });
      throw error;
    }
  }

  _buildReviewPrompt(files, policySettings) {
    let prompt = `You are an expert code reviewer. Review the following code changes and provide constructive feedback.\n\n`;

    if (policySettings.security) {
      prompt += `IMPORTANT: Pay special attention to security vulnerabilities such as:\n`;
      prompt += `- Hardcoded credentials or secrets\n`;
      prompt += `- SQL injection vulnerabilities\n`;
      prompt += `- XSS vulnerabilities\n`;
      prompt += `- Insecure cryptographic practices\n`;
      prompt += `- Access control issues\n\n`;
    }

    if (policySettings.bestPractices) {
      prompt += `Also check for:\n`;
      prompt += `- Code smells and anti-patterns\n`;
      prompt += `- DRY principle violations\n`;
      prompt += `- Naming conventions\n`;
      prompt += `- Error handling\n\n`;
    }

    prompt += `Files changed:\n`;
    files.forEach((file, index) => {
      prompt += `\n[${index + 1}] ${file.path}\n`;
      prompt += `\`\`\`\n${file.content}\n\`\`\`\n`;
    });

    prompt += `\nPlease provide your review in the following format:\n`;
    prompt += `## Summary\n\n`;
    prompt += `## Changes by File\n\n`;
    prompt += `For each file, list any issues found with:\n`;
    prompt += `- **Severity**: Critical/High/Medium/Low\n`;
    prompt += `- **Issue**: What's wrong\n`;
    prompt += `- **Suggestion**: How to fix\n`;

    return prompt;
  }
}

// Teams notifier
class TeamsNotifier {
  constructor(config) {
    this.webhookUrl = config.teams.webhookUrl;
  }

  async postSummary(pr, reviewResult, correlationId) {
    if (!this.webhookUrl) {
      logger.warn({ message: 'Teams webhook URL not configured', correlationId });
      return;
    }

    const cards = {
      type: 'AdaptiveCard',
      body: [
        {
          type: 'TextBlock',
          text: `Code Review Complete for PR #${pr.pullRequestId}`,
          size: 'Medium',
          weight: 'Bolder'
        },
        {
          type: 'FactSet',
          facts: [
            { title: 'Title', value: pr.title },
            { title: 'Author', value: pr.author.displayName },
            { title: 'Repository', value: pr.repository.name }
          ]
        },
        {
          type: 'TextBlock',
          text: '## Summary',
          wrap: true
        },
        {
          type: 'TextBlock',
          text: this._extractSummary(reviewResult),
          wrap: true
        }
      ]
    };

    try {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adaptiveCard: cards })
      });
      logger.info({ message: 'Teams notification sent', correlationId });
    } catch (error) {
      logger.error({ message: 'Error sending Teams notification', error: error.message });
    }
  }

  _extractSummary(text) {
    const summaryMatch = text.match(/## Summary[\s\S]*?(?=##|\n\n|$)/);
    return summaryMatch ? summaryMatch[0].replace('## Summary', '').trim() : text.substring(0, 500);
  }
}

// Review engine
const azureClient = new AzureDevOpsClient(config);
const claudeClient = new ClaudeReviewClient(config);
const teamsNotifier = new TeamsNotifier(config);

// Review endpoint
app.post('/reviews', async (req, res) => {
  const { prId, repositoryId, correlationId } = req.body;

  logger.info({
    correlationId: correlationId,
    message: 'Received review request',
    prId: prId
  });

  try {
    // Fetch PR details
    const pr = await azureClient.getPullRequest(prId);

    // Fetch changes
    const changes = await azureClient.getPullRequestChanges(prId);

    // Filter and prepare files for review
    const files = changes.changes
      .filter(change => {
        const shouldIgnore = config.review.ignorePatterns.some(pattern =>
          change.item.path.includes(pattern)
        );
        return !shouldIgnore && change.item.gitObjectType === 'blob';
      })
      .map(change => ({
        path: change.item.path,
        content: change.newContent || ''
      }))
      .slice(0, 10); // Limit to first 10 files for API token constraints

    // Review code
    const reviewResult = await claudeClient.reviewCode(files, config.review.reviewPolicies);

    // Post comment to PR
    await azureClient.postComment(prId, reviewResult);

    // Post summary to Teams
    await teamsNotifier.postSummary(pr, reviewResult, correlationId);

    logger.info({
      correlationId: correlationId,
      message: 'Review completed successfully'
    });

    res.status(200).json({ status: 'reviewed', prId: prId });
  } catch (error) {
    logger.error({
      correlationId: correlationId,
      message: 'Review failed',
      error: error.message
    });
    res.status(500).json({ status: 'error', error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  logger.info({
    message: `Review engine listening on port ${PORT}`,
    timestamp: new Date().toISOString()
  });
  console.log(`Review engine running on port ${PORT}`);
});

module.exports = app;

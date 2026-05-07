const winston = require('winston');
const fetch = require('node-fetch');

const config = require('../config/config.json');

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/teams-notifier.log', maxsize: 5242880 })
  ]
});

class TeamsNotifier {
  constructor(config) {
    this.webhookUrl = config.teams.webhookUrl;
    this.channelName = config.teams.channelName || 'dev-team';
  }

  async postMessage(message, title = 'Code Review Notification') {
    if (!this.webhookUrl) {
      logger.warn({ message: 'Teams webhook URL not configured' });
      return { success: false, error: 'Webhook URL not configured' };
    }

    const cards = {
      type: 'AdaptiveCard',
      body: [
        {
          type: 'TextBlock',
          text: title,
          size: 'Medium',
          weight: 'Bolder',
          color: 'Good'
        },
        {
          type: 'TextBlock',
          text: message,
          wrap: true
        }
      ],
      version: '1.4'
    };

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adaptiveCard: cards })
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error({
          message: 'Failed to post to Teams',
          status: response.status,
          error: error
        });
        return { success: false, error: error };
      }

      logger.info({ message: 'Message posted to Teams successfully' });
      return { success: true };
    } catch (error) {
      logger.error({ message: 'Error posting to Teams', error: error.message });
      return { success: false, error: error.message };
    }
  }

  async postReviewSummary(prData, reviewResult) {
    if (!this.webhookUrl) {
      logger.warn({ message: 'Teams webhook URL not configured' });
      return;
    }

    const cards = {
      type: 'AdaptiveCard',
      body: [
        {
          type: 'TextBlock',
          text: `Code Review Complete`,
          size: 'Medium',
          weight: 'Bolder'
        },
        {
          type: 'Container',
          items: [
            {
              type: 'TextBlock',
              text: `**PR #${prData.prId}**: ${prData.title}`,
              wrap: true
            },
            {
              type: 'TextBlock',
              text: `**Author**: ${prData.author}`,
              wrap: true,
              isSubtle: true
            },
            {
              type: 'TextBlock',
              text: `**Repository**: ${prData.repository}`,
              wrap: true,
              isSubtle: true
            }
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
        },
        {
          type: 'ActionSet',
          actions: [
            {
              type: 'Action.OpenUrl',
              title: 'View PR',
              url: prData.prUrl
            }
          ]
        }
      ],
      version: '1.4'
    };

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adaptiveCard: cards })
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error({
          message: 'Failed to post review summary',
          status: response.status,
          error: error
        });
        return;
      }

      logger.info({ message: 'Review summary posted to Teams' });
    } catch (error) {
      logger.error({ message: 'Error posting to Teams', error: error.message });
    }
  }

  _extractSummary(text) {
    const summaryMatch = text.match(/## Summary[\s\S]*?(?=##|\n\n|$)/);
    if (summaryMatch) {
      return summaryMatch[0].replace('## Summary', '').trim();
    }
    // Fallback: take first 2 paragraphs
    const paragraphs = text.split('\n\n');
    return paragraphs.slice(0, 2).join('\n\n').substring(0, 1000) + '...';
  }

  async postAlert(message, severity = 'Info') {
    const colors = {
      Info: 'Default',
      Warning: 'Attention',
      Error: 'Attention',
      Critical: 'Attention'
    };

    const cards = {
      type: 'AdaptiveCard',
      body: [
        {
          type: 'TextBlock',
          text: `${severity} Alert`,
          size: 'Medium',
          weight: 'Bolder',
          color: severity === 'Error' || severity === 'Critical' ? 'Bad' : 'Good'
        },
        {
          type: 'TextBlock',
          text: message,
          wrap: true
        }
      ],
      version: '1.4'
    };

    try {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adaptiveCard: cards })
      });
      logger.info({ message: 'Alert posted to Teams' });
    } catch (error) {
      logger.error({ message: 'Error posting alert', error: error.message });
    }
  }
}

// Export for use in other modules
module.exports = TeamsNotifier;

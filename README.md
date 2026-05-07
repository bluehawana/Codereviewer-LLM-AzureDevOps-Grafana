# CodeReviewerLLM

An AI-powered code review bot for Azure DevOps with Teams integration.

## Architecture

```
pr-reviewer/
├── webhook-server/        # HTTP endpoint for Azure DevOps webhooks
├── review-engine/         # Core logic: fetch PR, analyze code, generate comments
├── teams-notifier/        # Post reviews to Teams channels
├── config/                # Configuration (PAT, webhook URLs, model settings)
├── monitoring/            # Grafana dashboards, Splunk integrations
└── README.md
```

## Data Flow

1. Azure DevOps → webhook-server (POST on PR created/updated)
2. webhook-server → review-engine (pull PR changes)
3. review-engine → Claude API (analyze code)
4. review-engine → Azure DevOps (post PR comments)
5. review-engine → Teams webhook (post summary to channel)

## Setup

1. Copy `config/example.config.json` to `config/config.json`
2. Fill in Azure DevOps PAT, Teams webhook URL, Claude API key
3. Run: `npm install && npm start`

## Requirements

- Node.js 18+
- Claude API key
- Azure DevOps Personal Access Token (with code:write scope)
- Teams webhook URL

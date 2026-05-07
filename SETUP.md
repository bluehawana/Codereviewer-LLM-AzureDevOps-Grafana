// Azure DevOps PR Reviewer Setup Guide

## Prerequisites

- Node.js 18+
- Claude API key (https://console.anthropic.com/)
- Azure DevOps Personal Access Token (with `code:write` scope)
- Teams webhook URL (Incoming Webhook connector)

## Configuration

1. Copy `config/example.config.json` to `config/config.json`
2. Fill in the required values:

```json
{
  "azureDevOps": {
    "organization": "your-org-name",
    "project": "your-project-name",
    "repositoryId": "your-repo-uuid",
    "pat": "your-azure-devops-pat"
  },
  "claude": {
    "apiKey": "your-claude-api-key",
    "model": "claude-sonnet-4-6"
  },
  "teams": {
    "webhookUrl": "https://outlook.office.com/webhook/...",
    "channelName": "dev-team"
  },
  "server": {
    "port": 3000,
    "webhookSecret": "your-secret-string"
  }
}
```

## Installation

```bash
cd webhook-server && npm install
cd ../review-engine && npm install
cd ../teams-notifier && npm install
```

## Running

### Option 1: Start all services
```bash
npm run dev
```

### Option 2: Start individually
```bash
# Terminal 1: Webhook server
cd webhook-server && npm start

# Terminal 2: Review engine
cd review-engine && npm start

# Terminal 3: Teams notifier (if running standalone)
cd teams-notifier && npm start
```

## Azure DevOps Webhook Setup

1. Go to your Azure DevOps repo
2. **Settings > Service hooks**
3. Click **Create subscription**
4. Select: **Pull request created** and **Pull request updated**
5. Event type: **Pull request updated**
6. URL: `http://your-server:3000/webhooks/azure-devops`
7. Add header: `x-webhook-secret: your-secret-string`
8. Save

## Monitoring

- **Grafana**: Import `monitoring/dashboards/azure-devops-review-dashboard.json`
- **Splunk**: See `monitoring/SPLUNK_SETUP.md`

# CodeReviewerLLM

[![Azure DevOps](https://img.shields.io/badge/Azure%20DevOps-0078D7?logo=azure-devops&logoColor=white)](https://azure.microsoft.com/en-us/products/devops/)
[![Claude AI](https://img.shields.io/badge/Claude%20AI-1E2B4A?logo=claude&logoColor=white)](https://www.anthropic.com/claude)
[![Grafana](https://img.shields.io/badge/Grafana-F46830?logo=grafana&logoColor=white)](https://grafana.com/)

An AI-powered code review bot for Azure DevOps with Teams integration and monitoring dashboards.

## Why This Project?

### The Problem

In modern development teams, code review is:
- **Time-consuming** - Engineers spend hours reviewing PRs
- **Inconsistent** - Different reviewers catch different issues
- **Reactive** - Security and bug issues found late in the cycle
- **Silent** - Review feedback stays in PRs, not shared team-wide

### The Solution

CodeReviewerLLM automates the code review process using:
- **Claude AI** - Understanding context, identifying issues, suggesting fixes
- **Azure DevOps** - Native integration with PR workflow
- **Teams notifications** - Share insights with the whole team
- **Grafana/Splunk** - Visibility into review patterns and trends

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Azure DevOps  │────▶│  Webhook Server  │────▶│  Review Engine  │
│   (PR Events)   │     │  (port 3000)     │     │  (port 3001)    │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                                       │
                                          ┌────────────┴────────────┐
                                          │                       │
                                    ┌─────▼─────┐         ┌───────▼───────┐
                                    │ Claude AI │         │ Azure DevOps  │
                                    │  Review   │         │   Comments    │
                                    └───────────┘         └───────┬───────┘
                                                                  │
                                                          ┌───────▼───────┐
                                                          │   Teams       │
                                                          │   Notification│
                                                          └───────────────┘

┌─────────────────┐     ┌──────────────────┐
│    Grafana      │     │    Splunk        │
│  Dashboards     │     │   Logging        │
└─────────────────┘     └──────────────────┘
```

## Data Flow

1. **Trigger** - Azure DevOps sends webhook on PR created/updated
2. **Capture** - Webhook server receives and logs the event
3. **Fetch** - Review engine gets PR changes via Azure DevOps REST API
4. **Analyze** - Claude API reviews code for issues, best practices, security
5. **Notify** - Comments posted to PR, summary sent to Teams
6. **Monitor** - Metrics sent to Splunk, visualized in Grafana

## Features

- **Automated reviews** on all PRs (or opt-in via command)
- **Security scanning** - Detect hardcoded credentials, SQL injection, XSS
- **Best practices** - Code smells, DRY violations, naming conventions
- **Teams integration** - Share review summaries with the team
- **Monitoring** - Track review time, PR volume, issue trends
- **Configurable** - Customize ignore patterns, review policies

## Requirements

- Node.js 18+
- Claude API key (https://console.anthropic.com/)
- Azure DevOps Personal Access Token (with `code:write` scope)
- Teams webhook URL (Incoming Webhook connector)
- Optional: Splunk HEC token for logging
- Optional: Grafana for dashboards

## Setup

1. Copy `config/example.config.json` to `config/config.json`
2. Fill in Azure DevOps PAT, Teams webhook URL, Claude API key
3. Run: `npm install && npm start`

See [SETUP.md](SETUP.md) for detailed instructions.

## Monitoring

- **Grafana**: Import `monitoring/dashboards/azure-devops-review-dashboard.json`
- **Splunk**: See `monitoring/SPLUNK_SETUP.md`

## License

MIT

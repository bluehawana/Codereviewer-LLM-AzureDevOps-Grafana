# CodeReviewerLLM

An LLM code review bot for Azure DevOps pull requests. It receives PR webhooks, sends the changed files to Claude for review, posts the findings back to the PR as a comment thread and sends a summary to Microsoft Teams. Grafana and Splunk templates are included for monitoring.

## Why

Manual code review is slow and inconsistent, and security issues are often caught late. This bot gives every PR a first automated pass for bugs, security problems and best-practice issues, and shares the result with the team in Teams.

## Architecture

```
Azure DevOps (PR events)
        |
        v
Webhook server (:3000)  --->  Review engine (:3001)  --->  Claude API (Messages)
                                     |
                                     +--> Azure DevOps REST API: read PR changes, post comment thread
                                     +--> Teams incoming webhook: review summary

Monitoring templates: Grafana dashboard JSON, Splunk HEC log format
```

| Component | Path | Role |
|---|---|---|
| Webhook server | `webhook-server/src/index.js` | Express app; `POST /webhooks/azure-devops` receives PR created/updated events and forwards them to the review engine; `GET /health` |
| Review engine | `review-engine/src/index.js` | `POST /reviews`; fetches PR changes from the Azure DevOps REST API (v7.1), skips ignored files, builds a prompt from the enabled review policies, calls Claude and posts the result to the PR |
| Teams notifier | `teams-notifier/src/index.js` | Sends review summaries and alerts to a Teams incoming webhook |
| Monitoring | `monitoring/` | Grafana dashboard (`dashboards/azure-devops-review-dashboard.json`), Splunk HEC template and setup guide |

## Features

- Reviews PRs automatically on create and update events
- Configurable review policies: security (hard-coded credentials, SQL injection, XSS), best practices, complexity, documentation
- Ignore patterns and a maximum file size per review
- PR comment thread with the findings, plus a Teams summary
- Structured JSON logging with winston

## Tech stack

Node.js 18, Express, node-fetch, winston, Anthropic Messages API, Azure DevOps REST API, Microsoft Teams incoming webhooks, Grafana, Splunk HEC, Docker Compose.

## Requirements

- Node.js 18+
- Anthropic API key
- Azure DevOps personal access token with `Code (Read & Write)` scope
- Teams incoming webhook URL
- Optional: Splunk HEC token and Grafana for dashboards

## Setup

1. Copy `config/example.config.json` to `config/config.json` and fill in the Azure DevOps organisation, project, repository ID and PAT, the Claude API key and model, and the Teams webhook URL. Do not commit real values.
2. Install dependencies in each service folder (`webhook-server`, `review-engine`, `teams-notifier`) with `npm install`.
3. Start the services:
   ```bash
   npm start                 # webhook server on :3000
   npm run review-engine     # review engine on :3001
   ```
   or `docker compose up --build`.
4. In Azure DevOps, add a service hook for "Pull request created" and "Pull request updated" pointing at `http://<your-host>:3000/webhooks/azure-devops`.

See [SETUP.md](SETUP.md), [docs/CONFIG.md](docs/CONFIG.md), [docs/API.md](docs/API.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

## Monitoring

- **Grafana**: import `monitoring/dashboards/azure-devops-review-dashboard.json` and select a Splunk data source.
- **Splunk**: see [monitoring/SPLUNK_SETUP.md](monitoring/SPLUNK_SETUP.md) and `monitoring/splunk-hec-template.json`.

## Project status

Early prototype; not yet run end to end. Known gaps:

- The services load `../config/config.json` relative to their own `src/` folder, which resolves to `<service>/config/config.json`, not the root `config/` folder.
- `review-engine/package.json` does not list `express`, and `node-fetch` v3 is ESM-only while the code uses `require()`; pin `node-fetch@2` or switch to the built-in `fetch`.
- The Splunk and Grafana files are templates; the services do not send metrics to Splunk yet.

## License

MIT

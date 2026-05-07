# Architecture

## Components

### Webhook Server

**Port**: 3000

Receives Azure DevOps webhook events and forwards them to the review engine.

**Endpoints**:
- `GET /health` - Health check
- `GET /webhooks/azure-devops` - Webhook validation
- `POST /webhooks/azure-devops` - PR event handler

**Key Functions**:
- Validate webhook secret
- Parse Azure DevOps event types
- Trigger review engine

### Review Engine

**Port**: 3001

Core logic for fetching PR changes and calling Claude API.

**Endpoints**:
- `POST /reviews` - Trigger code review

**Key Functions**:
- Fetch PR details from Azure DevOps REST API
- Get file changes
- Filter files by ignore patterns
- Call Claude API for review
- Post comments to PR
- Notify Teams

### Teams Notifier

**Port**: N/A (library module)

Posts review summaries to Teams channels.

**Key Functions**:
- Send Adaptive Card messages
- Extract review summary
- Post alerts with severity levels

## Data Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Azure DevOps                                │
│  1. User creates/updates PR                                         │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                │ HTTP POST (Webhook)
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Webhook Server (3000)                          │
│  2. Receive event, validate secret, log correlation ID            │
│  3. Forward to review engine                                        │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                │ HTTP POST (Review API)
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Review Engine (3001)                           │
│  4. Fetch PR details via Azure DevOps REST API                      │
│  5. Get file changes                                                │
│  6. Call Claude API for code review                                 │
│  7. Post comments to PR                                             │
│  8. Notify Teams                                                    │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
          ┌─────────────────────┴─────────────────────┐
          │                                           │
          ▼                                           ▼
┌─────────────────────────┐                 ┌─────────────────────────┐
│     Azure DevOps        │                 │      Teams              │
│  - PR comments          │                 │  - Review summary       │
└─────────────────────────┘                 └─────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      Monitoring Layer                               │
│  Splunk (logs)    Grafana (dashboards)                             │
└─────────────────────────────────────────────────────────────────────┘
```

## Security

- Webhook secret validation
- PAT stored in config (not in code)
- Claude API key in config
- No secrets in logs

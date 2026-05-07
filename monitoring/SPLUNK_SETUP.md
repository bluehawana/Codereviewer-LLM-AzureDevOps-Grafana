# Splunk Configuration for CodeReviewerLLM

## HEC Token Setup

1. In Splunk Web, go to **Settings > Data Inputs > HTTP Event Collector**
2. Click **New HEC Worker**
3. Configure:
   - **Name**: CodeReviewerLLM
   - **Index**: Choose your index (e.g., `azure_devops`)
   - **Sources**: `azure-devops-webhook`, `pr_review`
   - **Sourcetypes**: `pr_webhook`, `pr_review`
4. Enable **Use ACK** and **Disabled** as needed
5. Copy the **Token Value**

## Log Format Examples

### Webhook Event
```json
{
  "time": 1715000000,
  "host": "codereviewerllm",
  "source": "azure-devops-webhook",
  "sourcetype": "pr_webhook",
  "event": {
    "correlation_id": "uuid",
    "event_type": "pullrequest.created",
    "pr_id": 123,
    "repository_id": "repo-uuid",
    "author": "John Doe",
    "title": "Fix authentication bug",
    "state": "active",
    "url": "https://dev.azure.com/..."
  }
}
```

### Review Event
```json
{
  "time": 1715000100,
  "host": "codereviewerllm",
  "source": "pr_review",
  "sourcetype": "pr_review",
  "event": {
    "correlation_id": "uuid",
    "pr_id": 123,
    "status": "completed",
    "review_time_seconds": 45,
    "issues_found": 5,
    "severity_critical": 0,
    "severity_high": 1,
    "severity_medium": 3,
    "severity_low": 1
  }
}
```

## Search Queries

### PRs Reviewed Today
```
index=azure_devops sourcetype=pr_review earliest=@d
| stats count by pr_id, repository
```

### Average Review Time
```
index=azure_devops sourcetype=pr_review
| stats avg(review_time_seconds) as avg_time by repository
```

### Critical Issues by Repository
```
index=azure_devops sourcetype=pr_review severity_critical > 0
| stats sum(severity_critical) as critical_issues by repository
| sort -critical_issues
```

### PRs by Author
```
index=azure_devops sourcetype=pr_webhook
| stats count by author
| sort -count
```

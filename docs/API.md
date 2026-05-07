# API Reference

## Webhook Server

### Health Check

```
GET /health
```

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2024-05-07T12:00:00.000Z"
}
```

### Webhook Validation

```
GET /webhooks/azure-devops
```

**Response**:
```json
{
  "message": "Azure DevOps webhook endpoint is active"
}
```

### PR Event Webhook

```
POST /webhooks/azure-devops
Headers:
  - X-Event-Type: pullrequest.created | pullrequest.updated
  - X-Webhook-Secret: <your-secret>
  - Content-Type: application/json
```

**Request Body** (Azure DevOps payload):
```json
{
  "resource": {
    "pullRequestId": 123,
    "repository": {
      "id": "repo-uuid"
    },
    "author": {
      "displayName": "John Doe"
    },
    "title": "Fix bug",
    "status": "active"
  }
}
```

**Response**:
```json
{
  "status": "received",
  "correlationId": "uuid"
}
```

## Review Engine

### Trigger Review

```
POST /reviews
Content-Type: application/json
```

**Request Body**:
```json
{
  "prId": 123,
  "repositoryId": "repo-uuid",
  "correlationId": "uuid"
}
```

**Response**:
```json
{
  "status": "reviewed",
  "prId": 123
}
```

**Error Response**:
```json
{
  "status": "error",
  "error": "Error message"
}
```

## Teams Notifier

### Post Message

```javascript
const notifier = new TeamsNotifier(config);
await notifier.postMessage('Hello', 'Title');
```

### Post Review Summary

```javascript
await notifier.postReviewSummary(
  {
    prId: 123,
    title: 'Fix bug',
    author: 'John Doe',
    repository: 'MyRepo',
    prUrl: 'https://dev.azure.com/...'
  },
  'Review result text'
);
```

### Post Alert

```javascript
await notifier.postAlert('Error occurred', 'Error');
// severity: Info | Warning | Error | Critical
```

# Configuration Guide

## Config File

Copy `config/example.config.json` to `config/config.json` and fill in your values.

```json
{
  "azureDevOps": {
    "organization": "your-org",
    "project": "your-project",
    "repositoryId": "your-repo-uuid",
    "pat": "your-personal-access-token"
  },
  "claude": {
    "apiKey": "your-claude-api-key",
    "model": "claude-sonnet-4-6"
  },
  "teams": {
    "webhookUrl": "your-teams-webhook-url",
    "channelName": "dev-team"
  },
  "server": {
    "port": 3000,
    "webhookSecret": "generate-a-secret-string"
  },
  "reviewEnginePort": 3001,
  "review": {
    "analyzeAllFiles": false,
    "maxFileSizeKB": 100,
    "ignorePatterns": ["node_modules", "*.lock", "*.min.js"],
    "reviewPolicies": {
      "security": true,
      "bestPractices": true,
      "complexity": true,
      "documentation": true
    }
  }
}
```

## Azure DevOps PAT

Create a PAT with `code:write` scope:

1. Go to Azure DevOps → User Settings → Personal Access Tokens
2. Create new token
3. Select `code:write` scope
4. Copy the token

## Getting Repository ID

The repository ID is a UUID. Find it by:

1. Go to your repo in Azure DevOps
2. Open the repo URL: `https://dev.azure.com/org/project/_git/repo-name`
3. Or use the API:
   ```bash
   curl -u :<PAT> "https://dev.azure.com/org/project/_apis/git/repositories?api-version=7.1"
   ```

## Claude API Model

Available models:
- `claude-sonnet-4-6` (default)
- `claude-opus-4-7`
- `claude-haiku-4-5-20251001`

## Review Policies

| Policy | Description |
|--------|-------------|
| `security` | Check for security vulnerabilities |
| `bestPractices` | Check for code smells and best practices |
| `complexity` | Analyze code complexity |
| `documentation` | Check for documentation needs |

## Webhook Secret

Generate a secure secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

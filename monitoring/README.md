# Monitoring

This folder contains dashboards and configurations for monitoring the CodeReviewerLLM.

## Components

- **dashboards/** - Grafana dashboard templates
- **splunk-hec-template.json** - Splunk HEC log format
- **SPLUNK_SETUP.md** - Splunk configuration guide

## Grafana Dashboard

Import `azure-devops-review-dashboard.json` into Grafana:

1. Go to **Dashboards > Import**
2. Upload the JSON file or paste the content
3. Select your Splunk datasource
4. Click **Import**

## Splunk Integration

See `SPLUNK_SETUP.md` for HEC token configuration.

### Key SPLUNK Queries

```
index=azure_devops sourcetype=pr_review
| timechart count by status
```

```
index=azure_devops sourcetype=pr_webhook
| stats count by author
| sort -count
```

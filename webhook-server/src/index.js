const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');
const path = require('path');

const config = require('../config/config.json');

const app = express();
const PORT = process.env.PORT || config.server.port || 3000;

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/webhook.log', maxsize: 5242880 })
  ]
});

// Middleware
app.use(bodyParser.json({ limit: '10mb' }));
app.use((req, res, next) => {
  req.correlationId = uuidv4();
  logger.info({
    correlationId: req.correlationId,
    method: req.method,
    path: req.path,
    body: req.body
  });
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Webhook endpoint
app.post('/webhooks/azure-devops', (req, res) => {
  const eventType = req.headers['x-event-type'];

  logger.info({
    correlationId: req.correlationId,
    eventType: eventType,
    webhookPayload: req.body
  });

  // Validate webhook secret
  if (req.headers['x-webhook-secret'] !== config.server.webhookSecret) {
    logger.warn({
      correlationId: req.correlationId,
      message: 'Invalid webhook secret'
    });
    return res.status(401).json({ error: 'Invalid webhook secret' });
  }

  // Handle different event types
  switch (eventType) {
    case 'pullrequest.created':
    case 'pullrequest.updated':
      handlePullRequestEvent(req.body, req.correlationId);
      break;
    default:
      logger.info({
        correlationId: req.correlationId,
        message: 'Unhandled event type',
        eventType: eventType
      });
  }

  res.status(200).json({ status: 'received', correlationId: req.correlationId });
});

// Webhook validation (Azure DevOps checks with GET)
app.get('/webhooks/azure-devops', (req, res) => {
  logger.info({
    correlationId: req.correlationId,
    message: 'Webhook validation request'
  });
  res.json({ message: 'Azure DevOps webhook endpoint is active' });
});

// Handle pull request events
async function handlePullRequestEvent(payload, correlationId) {
  const pr = payload.resource;

  logger.info({
    correlationId: correlationId,
    message: 'Processing pull request event',
    prId: pr.pullRequestId,
    repositoryId: pr.repository.id,
    author: pr.author.displayName,
    title: pr.title
  });

  // Trigger review engine
  try {
    const reviewEngineUrl = `http://localhost:${config.reviewEnginePort || 3001}/reviews`;
    const response = await fetch(reviewEngineUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prId: pr.pullRequestId,
        repositoryId: pr.repository.id,
        correlationId: correlationId
      })
    });

    if (response.ok) {
      logger.info({
        correlationId: correlationId,
        message: 'Review triggered successfully'
      });
    } else {
      logger.error({
        correlationId: correlationId,
        message: 'Failed to trigger review',
        status: response.status
      });
    }
  } catch (error) {
    logger.error({
      correlationId: correlationId,
      message: 'Error triggering review',
      error: error.message
    });
  }
}

// Start server
app.listen(PORT, () => {
  logger.info({
    message: `Webhook server listening on port ${PORT}`,
    timestamp: new Date().toISOString()
  });
  console.log(`Webhook server running on port ${PORT}`);
});

module.exports = app;

FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY webhook-server/package.json webhook-server/
COPY review-engine/package.json review-engine/
COPY teams-notifier/package.json teams-notifier/
COPY package.json .

# Install dependencies
RUN npm install
RUN cd webhook-server && npm install
RUN cd ../review-engine && npm install
RUN cd ../teams-notifier && npm install

# Copy source code
COPY webhook-server/src ./webhook-server/src
COPY review-engine/src ./review-engine/src
COPY teams-notifier/src ./teams-notifier/src
COPY config/ ./config/

# Create logs directory
RUN mkdir -p logs

EXPOSE 3000
EXPOSE 3001

CMD ["node", "webhook-server/src/index.js"]

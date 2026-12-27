FROM node@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
# Coolify's health check runs curl inside the container.
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -r /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN npm ci --omit=dev --ignore-scripts
ARG SOURCE_COMMIT
ENV SOURCE_COMMIT=$SOURCE_COMMIT NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "server.js"]

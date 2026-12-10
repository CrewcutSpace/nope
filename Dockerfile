FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runs as the image's unprivileged "node" user (uid 1000) on 3000, so the pod
# can meet the restricted Pod Security Standard.
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server/migrations ./server/migrations
COPY server/public ./server/public
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]

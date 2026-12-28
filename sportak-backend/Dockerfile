# Sportak API — production image.
# Works on any container host that gives the service a PORT env var.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY package.json ./

# The platform sets PORT; 4000 is only the local default.
EXPOSE 4000
CMD ["node", "src/server.js"]

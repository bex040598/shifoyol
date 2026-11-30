FROM node:22
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=3000 DB_FILE=/tmp/shifoyol.db
EXPOSE 3000
CMD ["node", "server/index.js"]

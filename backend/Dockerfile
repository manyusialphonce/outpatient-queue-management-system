FROM node:22-bookworm-slim
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --include=dev
COPY backend/prisma ./prisma
RUN DATABASE_URL=postgresql://oqms:build-placeholder@localhost:5432/oqms npx prisma generate
COPY backend/src ./src
COPY backend/scripts ./scripts
EXPOSE 4000
CMD ["sh","-c","npx prisma migrate deploy && npm run permissions:seed && node src/server.js"]

FROM node:22-alpine

WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
RUN npm run db:generate && npm run build

ENV NODE_ENV=production
EXPOSE 4000
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node --env-file-if-exists=.env dist/prisma/seed.js && node dist/src/main.js"]

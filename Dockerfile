FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm install --production

COPY knexfile.js ./
COPY migrations ./migrations
COPY src ./src

ENV NODE_ENV=production

CMD ["npm", "start"]


FROM node:22.12-alpine

WORKDIR /home/app

COPY package*.json tsconfig.json ./

RUN npm ci

COPY . .

RUN npm run build

EXPOSE 4000

CMD ["node", "dist/server.js"]
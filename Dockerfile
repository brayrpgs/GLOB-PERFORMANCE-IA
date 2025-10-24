FROM node:22.12-alpine

WORKDIR /home/app

COPY package*.json ./

RUN npm i

COPY . .

#RUN npm run build

EXPOSE 4000

CMD ["npm", "start"]
FROM node:22.12-alpine

WORKDIR /home/app

COPY package*.json ./

RUN npm i

COPY . .

RUN npm run build

# AÑADE ESTO PARA DEPURAR
RUN echo "=== CONTENIDO DE /home/app/src ===" && ls -la src/ || echo "src/ no existe"
RUN echo "=== CONTENIDO DE /home/app/dist ===" && ls -la dist/ || echo "dist/ no existe o está vacío"
RUN find . -name "*.ts" -o -name "*.js" | head -20

EXPOSE 4000

CMD ["npm", "start"]
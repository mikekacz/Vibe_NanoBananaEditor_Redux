FROM node:25-alpine3.22

WORKDIR /app

# install app deps
COPY package*.json ./
RUN npm install

# copy the bundle (secrets and junk excluded via .dockerignore)
COPY . .

EXPOSE 3000

# dev mode: tsx server.ts starts Express and mounts Vite as middleware
CMD [ "npm", "run", "dev" ]

# Build the Phaser/Vite game
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Serve the production build with Nginx.
# Render injects $PORT; the official nginx image runs envsubst
# on templates in /etc/nginx/templates automatically at startup.
FROM nginx:1.27-alpine

# Default for local docker runs; Render overrides PORT automatically.
ENV PORT=10000

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 10000

CMD ["nginx", "-g", "daemon off;"]

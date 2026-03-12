# Étape 1 : Base & Dépendances
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm install

# Étape 2 : Développement
FROM base AS development
COPY . .
EXPOSE 4200
CMD ["npm", "run", "start", "--", "--host", "0.0.0.0", "--poll", "2000"]

# Étape 3 : Build de production
FROM base AS build
COPY . .
RUN npm run build

# Étape 4 : Serveur de production (Nginx)
FROM nginx:alpine AS production
COPY --from=build /app/dist/ollmark-template-plugin/browser /usr/share/nginx/html
# Note: Vérifiez le chemin de sortie dans angular.json si nécessaire
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

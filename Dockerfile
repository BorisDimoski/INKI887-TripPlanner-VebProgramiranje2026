FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --ignore-scripts
COPY client client
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY server/src server/src
COPY wireframes wireframes
COPY --from=build /app/client/dist client/dist
EXPOSE 5000
USER node
CMD ["npm", "start"]

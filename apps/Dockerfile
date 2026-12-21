# Telas da TV (/tv/) e do celular (/m/), montadas pelo Vite e servidas pelo nginx.
# Contexto: a raiz do projeto. casos/ nunca entra aqui (ver .dockerignore).
FROM node:24-slim AS montar
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY compartilhado/package.json compartilhado/
COPY servidor/package.json servidor/
COPY apps/tv/package.json apps/tv/
COPY apps/celular/package.json apps/celular/
RUN npm ci -w @caso-aberto/compartilhado -w @caso-aberto/tv -w @caso-aberto/celular --no-audit --no-fund
COPY compartilhado/ compartilhado/
COPY apps/ apps/
RUN npm run build -w @caso-aberto/tv && npm run build -w @caso-aberto/celular

FROM nginx:1.29-alpine
COPY apps/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=montar /app/apps/tv/dist /telas/tv
COPY --from=montar /app/apps/celular/dist /telas/m
EXPOSE 80

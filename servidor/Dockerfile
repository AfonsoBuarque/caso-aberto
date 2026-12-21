FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
# Os package.json das telas entram só porque o package-lock é um só para o projeto todo.
COPY package.json package-lock.json tsconfig.base.json ./
COPY compartilhado/package.json compartilhado/
COPY servidor/package.json servidor/
COPY apps/tv/package.json apps/tv/
COPY apps/celular/package.json apps/celular/
RUN npm ci --omit=dev -w @caso-aberto/servidor -w @caso-aberto/compartilhado --no-audit --no-fund
COPY compartilhado/ compartilhado/
COPY servidor/ servidor/
USER node
WORKDIR /app/servidor
EXPOSE 3000
# node direto (sem npm): o SIGTERM do "stop" chega ao servidor, que grava o relógio antes de sair.
CMD ["node", "--import", "tsx", "src/index.ts"]

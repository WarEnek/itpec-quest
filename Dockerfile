FROM node:24.18.0-bookworm-slim
WORKDIR /app
COPY package.json build.mjs server.mjs ./
COPY vendor ./vendor
COPY integration ./integration
COPY public ./public
RUN node build.mjs
ENV NODE_ENV=production PORT=1337 DATA_DIR=/mnt/data
EXPOSE 1337
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:1337/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]

FROM node:22-alpine
WORKDIR /game
COPY package.json ./
COPY server ./server
COPY dist ./dist
ENV PORT=8080 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 8080
CMD ["node","server/server.mjs"]

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG PLANNER_ORIGIN
ARG VENUE_ORIGIN
ARG TRANSIT_ORIGIN
RUN test -n "$PLANNER_ORIGIN" && test -n "$VENUE_ORIGIN" && test -n "$TRANSIT_ORIGIN" && npm run check && npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist dist
COPY server server
COPY scripts/host.mjs scripts/
COPY src/evidence.ts src/
COPY sdk sdk
COPY LICENSE ./
ENV HOST=0.0.0.0 PORT=8080
EXPOSE 8080
USER node
CMD ["node","--experimental-strip-types","server/start.mjs"]

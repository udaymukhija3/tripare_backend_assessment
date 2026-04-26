# Hotel Offer Orchestrator

Backend service that aggregates hotel offers from two mock suppliers, selects the cheapest offer per hotel name, stores the deduplicated result in Redis, and supports price filtering through Redis. Temporal orchestrates the supplier fetch, aggregation, and Redis persistence flow.

## Tech Stack

- Node.js, TypeScript, Express
- Temporal workflow and worker
- Redis
- Docker Compose

## Setup And Deployment

Prerequisites:

- Docker Desktop
- Docker Compose

Start the complete application stack:

```bash
docker compose up -d --build
```

This starts:

- API: `http://localhost:3000`
- Temporal UI: `http://localhost:18080`
- Redis
- Temporal server
- Temporal worker
- Postgres for Temporal

No `.env` file is required when running with Docker Compose.

Stop the stack:

```bash
docker compose down
```

## Verify The API

Health check:

```bash
curl http://localhost:3000/health
```

Get deduplicated hotel offers:

```bash
curl "http://localhost:3000/api/hotels?city=delhi"
```

Filter by price range:

```bash
curl "http://localhost:3000/api/hotels?city=delhi&minPrice=5000&maxPrice=7000"
```

City with no results:

```bash
curl "http://localhost:3000/api/hotels?city=chennai"
```

Simulate one supplier being unavailable:

```bash
curl "http://localhost:3000/api/hotels?city=delhi&supplierA=down"
curl "http://localhost:3000/api/hotels?city=delhi&supplierB=down"
```

## API Endpoints

```http
GET /health
GET /api/hotels?city=delhi
GET /api/hotels?city=delhi&minPrice=5000&maxPrice=7000
GET /supplierA/hotels?city=delhi
GET /supplierB/hotels?city=delhi
```

## Postman Collection

The Postman collection is available at:

```text
postman/Hotel Offer Orchestrator.postman_collection.json
```

Import it into Postman and use the default `baseUrl` value:

```text
http://localhost:3000
```

## Aggregation Rules

- Supplier A and Supplier B are fetched in parallel by a Temporal workflow.
- Hotels are deduplicated by normalized hotel name.
- For duplicate hotel names, the cheaper price is selected.
- If prices are equal, the higher commission percentage is selected.
- Hotels returned by only one supplier are included.
- The final deduplicated list is saved in Redis.
- Price filtering is performed using Redis.
- Results are sorted by price ascending.

# Hotel Offer Orchestrator

Backend service that aggregates hotel offers from two supplier endpoints, selects the best offer per hotel, stores results in Redis, and exposes an API for city and price based searches. Temporal coordinates supplier fetch, aggregation, and Redis persistence steps.

## Tech Stack

- Node.js, TypeScript, Express
- Temporal workflow and worker
- Redis for cached offer data and price filtering
- Docker Compose for local infrastructure

## Run With Docker

```bash
docker compose up -d --build
```

The API runs on `http://localhost:3000`.

Temporal UI runs on `http://localhost:18080`.

To stop the stack:

```bash
docker compose down
```

## Run Locally

Start Redis and Temporal, then copy the example environment file:

```bash
cp .env.example .env
npm install
npm run build
```

Start the API and worker in separate terminals:

```bash
npm run dev:api
```

```bash
npm run dev:worker
```

## API Endpoints

Health check:

```http
GET /health
```

Aggregate hotel offers:

```http
GET /api/hotels?city=delhi
```

Filter offers by price:

```http
GET /api/hotels?city=delhi&minPrice=5000&maxPrice=7000
```

Simulate one supplier being unavailable:

```http
GET /api/hotels?city=delhi&supplierA=down
GET /api/hotels?city=delhi&supplierB=down
```

Supplier mock endpoints:

```http
GET /supplierA/hotels?city=delhi
GET /supplierB/hotels?city=delhi
```

Direct supplier failure simulation:

```http
GET /supplierA/hotels?city=delhi&down=true
GET /supplierB/hotels?city=delhi&down=true
```

## Validation

```bash
npm run typecheck
npm run build
```

The Postman collection is available at:

```text
postman/Hotel Offer Orchestrator.postman_collection.json
```

Import it into Postman and use the default `baseUrl` variable of `http://localhost:3000`.

## Aggregation Rules

- Supplier requests are executed in parallel through a Temporal workflow.
- If one supplier is unavailable, results from the available supplier are still returned.
- If both suppliers are unavailable, the API returns an aggregation failure.
- Duplicate hotel names are normalized with trim, lowercase, and whitespace collapsing.
- For duplicate hotel names, the lower price wins.
- If prices match, the higher commission percentage wins.
- Aggregated results are sorted by price ascending.

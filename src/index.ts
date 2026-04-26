import express from "express";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import { hotelsRouter } from "./routes/hotels.routes";
import { suppliersRouter } from "./routes/suppliers.routes";
import { healthRouter } from "./routes/health.routes";

const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));

app.use(healthRouter);
app.use(suppliersRouter);
app.use(hotelsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "API server started");
});
import axios from "axios";
import { Request, Response } from "express";
import { env } from "../config/env";
import { redis } from "../services/redisHotelStore";
import { getTemporalClient } from "../temporal/client";

async function checkRedis(): Promise<"ok" | "down"> {
  try {
    const result = await redis.ping();
    return result === "PONG" ? "ok" : "down";
  } catch {
    return "down";
  }
}

async function checkTemporal(): Promise<"ok" | "down"> {
  try {
    await getTemporalClient();
    return "ok";
  } catch {
    return "down";
  }
}

async function checkSupplier(path: string): Promise<"ok" | "down"> {
  try {
    await axios.get(`${env.SUPPLIER_BASE_URL}${path}`, {
      params: { city: "delhi" },
      timeout: 2000
    });
    return "ok";
  } catch {
    return "down";
  }
}

export async function healthCheck(_req: Request, res: Response): Promise<void> {
  const [redisHealth, temporalHealth, supplierAHealth, supplierBHealth] = await Promise.all([
    checkRedis(),
    checkTemporal(),
    checkSupplier("/supplierA/hotels"),
    checkSupplier("/supplierB/hotels")
  ]);

  const services = {
    api: "ok",
    redis: redisHealth,
    temporal: temporalHealth,
    supplierA: supplierAHealth,
    supplierB: supplierBHealth
  };

  const status = Object.values(services).every((value) => value === "ok") ? "ok" : "degraded";

  res.status(status === "ok" ? 200 : 503).json({ status, services });
}
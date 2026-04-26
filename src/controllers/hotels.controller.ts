import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { env } from "../config/env";
import { getTemporalClient } from "../temporal/client";
import { hotelAggregationWorkflow } from "../temporal/workflows";
import { filterHotelOffersByPriceInRedis } from "../services/redisHotelStore";
import { normalizeCity } from "../utils/normalize";
import { logger } from "../utils/logger";

function parseOptionalPrice(value: unknown, fieldName: string): number | undefined {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} must be a non-negative number`);
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${fieldName} must be a non-negative number`);
  }

  return parsed;
}

function isSupplierDown(value: unknown): boolean {
  return typeof value === "string" && value.toLowerCase() === "down";
}

export async function getHotels(req: Request, res: Response): Promise<void> {
  try {
    const cityRaw = req.query.city;

    if (!cityRaw || typeof cityRaw !== "string" || cityRaw.trim().length === 0) {
      res.status(400).json({ error: "city query parameter is required" });
      return;
    }

    const city = normalizeCity(cityRaw);

    let minPrice: number | undefined;
    let maxPrice: number | undefined;

    try {
      minPrice = parseOptionalPrice(req.query.minPrice, "minPrice");
      maxPrice = parseOptionalPrice(req.query.maxPrice, "maxPrice");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid price filter";
      res.status(400).json({ error: message });
      return;
    }

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      res.status(400).json({ error: "minPrice cannot be greater than maxPrice" });
      return;
    }

    const simulateSupplierADown = isSupplierDown(req.query.supplierA);
    const simulateSupplierBDown = isSupplierDown(req.query.supplierB);

    logger.info(
      { city, minPrice, maxPrice, simulateSupplierADown, simulateSupplierBDown },
      "Hotel aggregation request received"
    );

    const client = await getTemporalClient();

    const offers = await client.workflow.execute(hotelAggregationWorkflow, {
      taskQueue: env.TEMPORAL_TASK_QUEUE,
      workflowId: `hotel-aggregation-${city}-${randomUUID()}`,
      args: [{ city, simulateSupplierADown, simulateSupplierBDown }]
    });

    const shouldFilter = minPrice !== undefined || maxPrice !== undefined;

    if (!shouldFilter) {
      res.json(offers);
      return;
    }

    const effectiveMinPrice = minPrice ?? 0;
    const effectiveMaxPrice = maxPrice ?? Number.MAX_SAFE_INTEGER;

    const filteredOffers = await filterHotelOffersByPriceInRedis(city, effectiveMinPrice, effectiveMaxPrice);

    logger.info(
      { city, minPrice: effectiveMinPrice, maxPrice: effectiveMaxPrice, count: filteredOffers.length },
      "Returned Redis-filtered hotel offers"
    );

    res.json(filteredOffers);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    logger.error({ error: message }, "Failed to get hotels");
    res.status(500).json({ error: "Failed to aggregate hotel offers", message });
  }
}

import { Context } from "@temporalio/activity";
import { aggregateBestHotelOffers } from "../services/aggregation";
import { saveHotelOffersToRedis } from "../services/redisHotelStore";
import { fetchSupplierAHotels, fetchSupplierBHotels } from "../services/supplierClient";
import { HotelOffer, SupplierHotel, SupplierName } from "../types/hotel";

export interface SupplierFetchInput {
  city: string;
  simulateDown?: boolean;
}

export interface SupplierFetchResult {
  supplier: SupplierName;
  success: boolean;
  hotels: SupplierHotel[];
  error?: string;
}

export async function fetchSupplierAActivity(input: SupplierFetchInput): Promise<SupplierFetchResult> {
  const logger = Context.current().log;

  try {
    logger.info("Fetching hotels from Supplier A", { city: input.city, simulateDown: input.simulateDown });
    const hotels = await fetchSupplierAHotels(input.city, { simulateDown: input.simulateDown });
    logger.info("Fetched hotels from Supplier A", { city: input.city, count: hotels.length });
    return { supplier: "Supplier A", success: true, hotels };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Supplier A error";
    logger.error("Supplier A fetch failed", { city: input.city, error: message });
    return { supplier: "Supplier A", success: false, hotels: [], error: message };
  }
}

export async function fetchSupplierBActivity(input: SupplierFetchInput): Promise<SupplierFetchResult> {
  const logger = Context.current().log;

  try {
    logger.info("Fetching hotels from Supplier B", { city: input.city, simulateDown: input.simulateDown });
    const hotels = await fetchSupplierBHotels(input.city, { simulateDown: input.simulateDown });
    logger.info("Fetched hotels from Supplier B", { city: input.city, count: hotels.length });
    return { supplier: "Supplier B", success: true, hotels };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Supplier B error";
    logger.error("Supplier B fetch failed", { city: input.city, error: message });
    return { supplier: "Supplier B", success: false, hotels: [], error: message };
  }
}

export async function aggregateHotelOffersActivity(results: SupplierFetchResult[]): Promise<HotelOffer[]> {
  const logger = Context.current().log;

  const successfulResults = results.filter((result) => result.success);

  if (successfulResults.length === 0) {
    throw new Error("All suppliers failed");
  }

  const offers = aggregateBestHotelOffers(
    successfulResults.map((result) => ({ supplier: result.supplier, hotels: result.hotels }))
  );

  logger.info("Aggregated hotel offers", {
    suppliers: results.map((r) => ({ supplier: r.supplier, success: r.success, count: r.hotels.length })),
    finalCount: offers.length
  });

  return offers;
}

export async function saveHotelOffersToRedisActivity(input: {
  city: string;
  offers: HotelOffer[];
}): Promise<void> {
  const logger = Context.current().log;
  await saveHotelOffersToRedis(input.city, input.offers);
  logger.info("Saved hotel offers to Redis", { city: input.city, count: input.offers.length });
}
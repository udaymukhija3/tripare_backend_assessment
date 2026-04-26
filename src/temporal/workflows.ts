import { log, proxyActivities } from "@temporalio/workflow";
import type * as activities from "./activities";
import { HotelOffer } from "../types/hotel";

const {
  fetchSupplierAActivity,
  fetchSupplierBActivity,
  aggregateHotelOffersActivity,
  saveHotelOffersToRedisActivity
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "10 seconds",
  retry: {
    initialInterval: "1 second",
    maximumInterval: "5 seconds",
    maximumAttempts: 3
  }
});

export interface HotelAggregationWorkflowInput {
  city: string;
  simulateSupplierADown?: boolean;
  simulateSupplierBDown?: boolean;
}

export async function hotelAggregationWorkflow(
  input: HotelAggregationWorkflowInput
): Promise<HotelOffer[]> {
  log.info("Hotel aggregation workflow started", {
    city: input.city,
    simulateSupplierADown: input.simulateSupplierADown,
    simulateSupplierBDown: input.simulateSupplierBDown
  });

  try {
    const supplierResults = await Promise.all([
      fetchSupplierAActivity({ city: input.city, simulateDown: input.simulateSupplierADown }),
      fetchSupplierBActivity({ city: input.city, simulateDown: input.simulateSupplierBDown })
    ]);

    log.info("Supplier fetch activities completed", {
      city: input.city,
      suppliers: supplierResults.map((result) => ({
        supplier: result.supplier,
        success: result.success,
        count: result.hotels.length
      }))
    });

    const offers = await aggregateHotelOffersActivity(supplierResults);

    await saveHotelOffersToRedisActivity({ city: input.city, offers });

    log.info("Hotel aggregation workflow completed", { city: input.city, count: offers.length });

    return offers;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected workflow error";
    log.error("Hotel aggregation workflow failed", { city: input.city, error: message });
    throw error;
  }
}

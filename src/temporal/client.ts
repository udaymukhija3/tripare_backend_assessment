import { Client, Connection } from "@temporalio/client";
import { env } from "../config/env";

let temporalClient: Client | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectWithRetry(maxAttempts = 20): Promise<Connection> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await Connection.connect({ address: env.TEMPORAL_ADDRESS });
    } catch (error) {
      lastError = error;
      await sleep(Math.min(attempt * 500, 5000));
    }
  }
  throw lastError;
}

export async function getTemporalClient(): Promise<Client> {
  if (temporalClient) return temporalClient;
  const connection = await connectWithRetry();
  temporalClient = new Client({ connection });
  return temporalClient;
}
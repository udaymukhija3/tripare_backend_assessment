import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./temporal/activities";
import { env } from "./config/env";
import { logger } from "./utils/logger";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectWorkerWithRetry(maxAttempts = 20): Promise<NativeConnection> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await NativeConnection.connect({ address: env.TEMPORAL_ADDRESS });
    } catch (error) {
      lastError = error;
      logger.warn(
        { attempt, maxAttempts, temporalAddress: env.TEMPORAL_ADDRESS },
        "Temporal worker connection failed; retrying"
      );
      await sleep(Math.min(attempt * 500, 5000));
    }
  }
  throw lastError;
}

async function runWorker(): Promise<void> {
  const connection = await connectWorkerWithRetry();

  const worker = await Worker.create({
    connection,
    namespace: "default",
    taskQueue: env.TEMPORAL_TASK_QUEUE,
    workflowsPath: require.resolve("./temporal/workflows"),
    activities
  });

  logger.info(
    { taskQueue: env.TEMPORAL_TASK_QUEUE, temporalAddress: env.TEMPORAL_ADDRESS },
    "Temporal worker started"
  );

  await worker.run();
}

runWorker().catch((error) => {
  logger.error({ error }, "Temporal worker failed");
  process.exit(1);
});
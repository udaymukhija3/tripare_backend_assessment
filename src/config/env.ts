import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),

  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().default(6379),

  TEMPORAL_ADDRESS: z.string().default("localhost:7233"),
  TEMPORAL_TASK_QUEUE: z.string().default("hotel-offer-task-queue"),

  SUPPLIER_BASE_URL: z.string().default("http://localhost:3000")
});

export const env = envSchema.parse(process.env);

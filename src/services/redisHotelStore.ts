import Redis from "ioredis";
import { env } from "../config/env";
import { HotelOffer } from "../types/hotel";
import { normalizeCity, normalizeHotelName } from "../utils/normalize";

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: 3
});

function dataKey(city: string): string {
  return `hotel-offers:${normalizeCity(city)}:data`;
}

function pricesKey(city: string): string {
  return `hotel-offers:${normalizeCity(city)}:prices`;
}

export async function saveHotelOffersToRedis(city: string, offers: HotelOffer[]): Promise<void> {
  const normalizedCity = normalizeCity(city);
  const hashKey = dataKey(normalizedCity);
  const zsetKey = pricesKey(normalizedCity);

  const pipeline = redis.pipeline();

  pipeline.del(hashKey);
  pipeline.del(zsetKey);

  for (const offer of offers) {
    const member = normalizeHotelName(offer.name);
    pipeline.hset(hashKey, member, JSON.stringify(offer));
    pipeline.zadd(zsetKey, offer.price, member);
  }

  pipeline.expire(hashKey, 300);
  pipeline.expire(zsetKey, 300);

  await pipeline.exec();
}

export async function getAllHotelOffersFromRedis(city: string): Promise<HotelOffer[]> {
  const values = await redis.hvals(dataKey(city));
  return values
    .map((value) => JSON.parse(value) as HotelOffer)
    .sort((a, b) => a.price - b.price);
}

export async function filterHotelOffersByPriceInRedis(
  city: string,
  minPrice: number,
  maxPrice: number
): Promise<HotelOffer[]> {
  const hotelNames = await redis.zrangebyscore(pricesKey(city), minPrice, maxPrice);

  if (hotelNames.length === 0) {
    return [];
  }

  const hotelJsonValues = await redis.hmget(dataKey(city), ...hotelNames);

  return hotelJsonValues
    .filter((value): value is string => Boolean(value))
    .map((value) => JSON.parse(value) as HotelOffer)
    .sort((a, b) => a.price - b.price);
}

export async function hasHotelOffersForCity(city: string): Promise<boolean> {
  const count = await redis.zcard(pricesKey(city));
  return count > 0;
}
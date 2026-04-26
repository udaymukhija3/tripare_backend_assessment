import { HotelOffer, SupplierHotel, SupplierName } from "../types/hotel";
import { normalizeHotelName } from "../utils/normalize";

interface SupplierResult {
  supplier: SupplierName;
  hotels: SupplierHotel[];
}

function isBetterOffer(candidate: HotelOffer, existing: HotelOffer): boolean {
  if (candidate.price !== existing.price) {
    return candidate.price < existing.price;
  }
  if (candidate.commissionPct !== existing.commissionPct) {
    return candidate.commissionPct > existing.commissionPct;
  }
  return false;
}

export function aggregateBestHotelOffers(results: SupplierResult[]): HotelOffer[] {
  const bestByHotelName = new Map<string, HotelOffer>();

  for (const result of results) {
    for (const hotel of result.hotels) {
      const key = normalizeHotelName(hotel.name);

      const offer: HotelOffer = {
        name: hotel.name.trim(),
        price: hotel.price,
        supplier: result.supplier,
        commissionPct: hotel.commissionPct
      };

      const existing = bestByHotelName.get(key);

      if (!existing || isBetterOffer(offer, existing)) {
        bestByHotelName.set(key, offer);
      }
    }
  }

  return Array.from(bestByHotelName.values()).sort((a, b) => a.price - b.price);
}
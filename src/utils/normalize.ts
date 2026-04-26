export function normalizeHotelName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeCity(city: string): string {
  return city.trim().toLowerCase();
}

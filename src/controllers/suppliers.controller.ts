import { Request, Response } from "express";
import { supplierAHotels } from "../data/supplierA";
import { supplierBHotels } from "../data/supplierB";
import { normalizeCity } from "../utils/normalize";

function shouldSimulateDown(req: Request): boolean {
  return req.query.down === "true";
}

export function getSupplierAHotels(req: Request, res: Response): void {
  if (shouldSimulateDown(req)) {
    res.status(503).json({ error: "Supplier A is temporarily unavailable" });
    return;
  }

  const city = normalizeCity(String(req.query.city || ""));
  const hotels = supplierAHotels.filter((hotel) => normalizeCity(hotel.city) === city);
  res.json(hotels);
}

export function getSupplierBHotels(req: Request, res: Response): void {
  if (shouldSimulateDown(req)) {
    res.status(503).json({ error: "Supplier B is temporarily unavailable" });
    return;
  }

  const city = normalizeCity(String(req.query.city || ""));
  const hotels = supplierBHotels.filter((hotel) => normalizeCity(hotel.city) === city);
  res.json(hotels);
}
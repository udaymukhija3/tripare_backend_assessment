import axios from "axios";
import { env } from "../config/env";
import { SupplierHotel } from "../types/hotel";

export interface SupplierFetchOptions {
  simulateDown?: boolean;
}

export async function fetchSupplierAHotels(
  city: string,
  options: SupplierFetchOptions = {}
): Promise<SupplierHotel[]> {
  const response = await axios.get<SupplierHotel[]>(`${env.SUPPLIER_BASE_URL}/supplierA/hotels`, {
    params: { city, down: options.simulateDown ? "true" : undefined },
    timeout: 3000
  });
  return response.data;
}

export async function fetchSupplierBHotels(
  city: string,
  options: SupplierFetchOptions = {}
): Promise<SupplierHotel[]> {
  const response = await axios.get<SupplierHotel[]>(`${env.SUPPLIER_BASE_URL}/supplierB/hotels`, {
    params: { city, down: options.simulateDown ? "true" : undefined },
    timeout: 3000
  });
  return response.data;
}
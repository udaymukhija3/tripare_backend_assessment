import { Router } from "express";
import { getSupplierAHotels, getSupplierBHotels } from "../controllers/suppliers.controller";

export const suppliersRouter = Router();

suppliersRouter.get("/supplierA/hotels", getSupplierAHotels);
suppliersRouter.get("/supplierB/hotels", getSupplierBHotels);
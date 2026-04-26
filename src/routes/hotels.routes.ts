import { Router } from "express";
import { getHotels } from "../controllers/hotels.controller";

export const hotelsRouter = Router();

hotelsRouter.get("/api/hotels", getHotels);
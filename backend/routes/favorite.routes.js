import express from "express";
import { addFavori, deleteFavori, getMyFavori } from "../controllers/favorite.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/:id/favorites", verifyToken, addFavori);

router.delete("/:id/favorites/me", verifyToken, deleteFavori);

router.get("/:id/favorites/me", verifyToken, getMyFavori);

export default router;
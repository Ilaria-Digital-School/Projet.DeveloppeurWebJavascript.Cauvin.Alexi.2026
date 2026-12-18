import express from "express";
import { addRating, getMyRating, getRatingByRecette, updateRating, deleteRating } from "../controllers/rating.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/:id/ratings", verifyToken, addRating);

router.get("/:id/ratings", getRatingByRecette);

router.get("/:id/ratings/me", verifyToken, getMyRating);

router.put("/:id/ratings/me", verifyToken, updateRating);

router.delete("/:id/ratings/me", verifyToken, deleteRating);

export default router;
import express from "express";
import { getMyProfil, updateMyProfil, getUserProfile, getMyRecettes, updatePassword } from "../controllers/profile.controller.js";
import { getMyFavoris } from "../controllers/favorite.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Récupérer mon profil
router.get("/me", verifyToken, getMyProfil);

// Update du Profil 
router.put("/me", verifyToken, updateMyProfil);

// Mes Recettes
router.get("/me/recipes", verifyToken, getMyRecettes);

// Mes Favoris
router.get("/me/favorites", verifyToken, getMyFavoris);

// Changement pwd
router.put("/me/pwd", verifyToken, updatePassword);

// Récupération profil public
router.get("/:id", getUserProfile);


export default router;
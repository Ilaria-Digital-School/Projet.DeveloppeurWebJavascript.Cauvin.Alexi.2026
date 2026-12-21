import express from "express";
import { addRecette, deleteRecette, getAllRecettes, getRecetteByID, updateRecette } from "../controllers/recette.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { searchRecettes } from "../controllers/search.controller.js";
import { uploadRecipeImage, parseRecipeData, validateRecipeImage } from "../middlewares/upload.middleware.js";

const router = express.Router();

// Filtres

router.get("/search", searchRecettes);

// Recettes

router.get("/", getAllRecettes);
router.get("/:id", getRecetteByID);

router.post("/", verifyToken, uploadRecipeImage, parseRecipeData, validateRecipeImage, addRecette);

router.put("/:id", verifyToken, uploadRecipeImage, parseRecipeData, validateRecipeImage, updateRecette);

router.delete('/:id', verifyToken, deleteRecette);


export default router;
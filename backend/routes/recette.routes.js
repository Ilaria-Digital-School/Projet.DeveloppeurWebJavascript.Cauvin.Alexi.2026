import express from "express";
import { addRecette, deleteRecette, getAllRecettes, getRecetteByID, updateRecette } from "../controllers/recette.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", getAllRecettes);
router.get("/:id", getRecetteByID);

router.post("/", verifyToken, addRecette);

router.put("/:id", verifyToken, updateRecette);

router.delete('/:id', verifyToken, deleteRecette);



export default router;
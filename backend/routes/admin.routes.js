import express from "express";
import { getAllUsers, getAllReports, getReportById, updateReportStatus, moderateComment, moderateRecette } from "../controllers/admin.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { verifyAdmin } from "../middlewares/admin.middleware.js";

const router = express.Router();

router.get("/users", verifyToken, verifyAdmin, getAllUsers);

router.get("/reports", verifyToken, verifyAdmin, getAllReports);

router.get("/reports/:id", verifyToken, verifyAdmin, getReportById);

router.patch("/reports/:id", verifyToken, verifyAdmin, updateReportStatus);

router.delete("/comments/:id", verifyToken, verifyAdmin, moderateComment);

router.delete("/recipes/:id", verifyToken, verifyAdmin, moderateRecette);

export default router;
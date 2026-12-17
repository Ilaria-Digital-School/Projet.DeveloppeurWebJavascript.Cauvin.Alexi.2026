import express from "express";
import { addReport } from "../controllers/report.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/", verifyToken, addReport);

export default router;
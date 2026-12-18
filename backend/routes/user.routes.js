import express from "express";
import { signup, login } from "../controllers/user.controller.js";
import { authLimiter } from "../middlewares/rateLimit.middleware.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/signup", authLimiter, signup);

router.post("/login", authLimiter, login)

export default router;
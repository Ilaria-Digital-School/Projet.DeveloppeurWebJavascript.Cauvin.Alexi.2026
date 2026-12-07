import express from "express";
import { addComment, getCommentsByRecette, updateComment, deleteComment } from "../controllers/comments.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/:id/comments", verifyToken, addComment);

router.get("/:id/comments", getCommentsByRecette );

router.put("/comments/:commentId", verifyToken, updateComment);

router.delete("/comments/:commentId", verifyToken, deleteComment);

export default router;
import mongoose from "mongoose";
import Report from "../models/report.model.js";
import Recette from "../models/recette.model.js";
import Comment from "../models/comments.model.js";
import User from "../models/user.model.js";

export const addReport = async (req, res, next) => {
    try {

        const {
            targetType,
            targetId,
            reason,
            details = ""
        } = req.body || {};

        // Vérification du type de contenu
        if (!["Recette", "Comment"].includes(targetType)) {
            const error = new Error(
                "Type de contenu invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification de l'identifiant
        if (
            typeof targetId !== "string" ||
            !mongoose.isObjectIdOrHexString(targetId)
        ) {
            const error = new Error(
                "Identifiant du contenu invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification du motif
        const allowedReasons = Report.schema
            .path("reason").enumValues;

        if (!allowedReasons.includes(reason)) {
            const error = new Error(
                "Motif de signalement invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification de la précision facultative
        if (
            typeof details !== "string" ||
            details.trim().length > 500
        ) {
            const error = new Error(
                "La précision doit être un texte de 500 caractères maximum !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification de l'existence de l'utilisateur
        const user = await User.exists({
            _id: req.userId
        });

        if (!user) {
            const error = new Error(
                "Utilisateur introuvable !"
            );
            error.statusCode = 401;
            throw error;
        }

        // Recherche du contenu signalé
        let target;

        if (targetType === "Recette") {
            target = await Recette.findById(targetId)
                .select("userId");
        } else {
            target = await Comment.findById(targetId)
                .select("userId isDeleted");
        }

        // Vérification de l'existence du contenu
        if (!target || target.isDeleted === true) {
            const error = new Error(
                "Contenu introuvable ou supprimé !"
            );
            error.statusCode = 404;
            throw error;
        }

        // Interdiction de signaler son propre contenu
        if (target.userId.toString() === req.userId) {
            const error = new Error(
                "Vous ne pouvez pas signaler votre propre contenu !"
            );
            error.statusCode = 403;
            throw error;
        }

        // Vérification des signalements existants
        const existingReport = await Report.findOne({
            userId: req.userId,
            targetType: targetType,
            targetId: target._id
        });

        if (existingReport) {
            const error = new Error(
                "Vous avez déjà signalé ce contenu !"
            );
            error.statusCode = 409;
            throw error;
        }

        // Création du signalement
        const report = new Report({
            userId: req.userId,
            targetType: targetType,
            targetId: target._id,
            reason: reason,
            details: details.trim()
        });

        await report.save();

        res.status(201).json({
            message: "Signalement enregistré avec succès !",
            report: report
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant invalide !";
            error.statusCode = 400;
        }

        if (error.code === 11000) {
            error.message = "Vous avez déjà signalé ce contenu !";
            error.statusCode = 409;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la création du signalement !";
            error.statusCode = 500;
        }

        next(error);
    }
}
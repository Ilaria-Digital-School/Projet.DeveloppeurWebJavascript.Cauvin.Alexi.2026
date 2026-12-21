import mongoose from "mongoose";
import User from "../models/user.model.js";
import Report from "../models/report.model.js";
import Comment from "../models/comments.model.js";
import Recette from "../models/recette.model.js";
import Rating from "../models/rating.model.js";
import Favorite from "../models/favorite.model.js";
import { resolveReports } from "../utils/report.utils.js";
import { cleanupRecipeImage } from "../utils/image.utils.js";


export const getAllUsers = async (req, res, next) => {
    try {

        const users = await User.find()
            .select("userName email imgUrl userRole createdAt")
            .sort({ createdAt: -1, _id: -1 });

        res.status(200).json(users);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération des utilisateurs !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getAllReports = async (req, res, next) => {
    try {

        const allowedFilters = ["status", "targetType"];

        const invalidFilters = Object.keys(req.query).filter(key => !allowedFilters.includes(key));

        if (invalidFilters.length > 0) {
            const error = new Error("Paramètre de filtrage invalide !");
            error.statusCode = 400;
            throw error;
        }

        const { status, targetType } = req.query;

        const filters = {};

        // Vérification du statut
        if (status !== undefined) {

            const allowedStatuses = Report.schema
                .path("status").enumValues;

            if (!allowedStatuses.includes(status)) {
                const error = new Error(
                    "Statut de signalement invalide !"
                );
                error.statusCode = 400;
                throw error;
            }

            filters.status = status;
        }

        // Vérification du type de contenu
        if (targetType !== undefined) {

            const allowedTypes = Report.schema
                .path("targetType").enumValues;

            if (!allowedTypes.includes(targetType)) {
                const error = new Error(
                    "Type de contenu invalide !"
                );
                error.statusCode = 400;
                throw error;
            }

            filters.targetType = targetType;
        }

        // Récupération des signalements
        const reports = await Report.find(filters)
            .populate("userId", "userName imgUrl")
            .populate(
                "targetId",
                "nom_recette content userId recetteId isDeleted"
            )
            .populate("reviewedBy", "userName")
            .sort({ createdAt: -1, _id: -1 });

        res.status(200).json(reports);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération des signalements !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getReportById = async (req, res, next) => {
    try {

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de signalement invalide !");
            error.statusCode = 400;
            throw error;
        }

        const report = await Report.findById(req.params.id)
            .populate("userId", "userName imgUrl")
            .populate({
                path: "targetId",
                populate: {
                    path: "userId",
                    select: "userName imgUrl"
                }
            })
            .populate("reviewedBy", "userName");

        if (!report) {
            const error = new Error(
                "Signalement introuvable !"
            );
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json(report);

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de signalement invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération du signalement !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const updateReportStatus = async (req, res, next) => {
    try {

        const { status } = req.body || {};

        // Vérification de l'identifiant
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error(
                "Identifiant de signalement invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification du statut demandé
        if (status !== "rejected") {
            const error = new Error(
                "Seul le rejet du signalement est autorisé depuis cette route !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Recherche du signalement
        const report = await Report.findById(req.params.id);

        if (!report) {
            const error = new Error(
                "Signalement introuvable !"
            );
            error.statusCode = 404;
            throw error;
        }

        // Vérification du statut actuel
        if (report.status !== "pending") {
            const error = new Error(
                "Ce signalement a déjà été traité !"
            );
            error.statusCode = 409;
            throw error;
        }

        // Mise à jour du signalement
        const updatedReport = await Report.findOneAndUpdate(
            {
                _id: report._id,
                status: "pending"
            },
            {
                status: status,
                reviewedBy: req.userId,
                reviewedAt: new Date()
            },
            {
                new: true,
                runValidators: true
            }
        );

        // Vérification de la mise à jour
        if (!updatedReport) {
            const error = new Error(
                "Ce signalement n'est plus disponible pour traitement !"
            );
            error.statusCode = 409;
            throw error;
        }

        res.status(200).json({
            message: "Signalement rejeté avec succès !",
            report: updatedReport
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors du traitement du signalement !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const moderateComment = async (req, res, next) => {
    try {

        // Vérification de l'identifiant
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error(
                "Identifiant de commentaire invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Recherche du commentaire
        const comment = await Comment.findById(req.params.id);

        if (!comment || comment.isDeleted === true) {
            const error = new Error(
                "Commentaire introuvable ou déjà supprimé !"
            );
            error.statusCode = 404;
            throw error;
        }

        // Vérification de la présence de réponses
        const hasReplies = await Comment.exists({
            parentId: comment._id
        });

        let deletionType;

        if (hasReplies) {

            // Suppression logique
            const deletedComment = await Comment.findOneAndUpdate(
                {
                    _id: comment._id,
                    isDeleted: { $ne: true }
                },
                {
                    content: "Ce commentaire a été supprimé par un administrateur.",
                    isDeleted: true
                },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!deletedComment) {
                const error = new Error(
                    "Commentaire déjà supprimé !"
                );
                error.statusCode = 404;
                throw error;
            }

            deletionType = "soft";

        } else {

            // Suppression physique
            const deletedComment = await Comment.findOneAndDelete({
                _id: comment._id,
                isDeleted: { $ne: true }
            });

            if (!deletedComment) {
                const error = new Error(
                    "Commentaire déjà supprimé !"
                );
                error.statusCode = 404;
                throw error;
            }

            deletionType = "hard";
        }

        // Résolution des signalements associés
        const resolvedReports = await resolveReports(
            "Comment",
            comment._id,
            req.userId
        );

        res.status(200).json({
            message: "Commentaire modéré avec succès !",
            commentId: comment._id,
            deletionType: deletionType,
            resolvedReports: resolvedReports
        });

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de commentaire invalide !";
            error.statusCode = 400;
        }

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modération du commentaire !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const moderateRecette = async (req, res, next) => {
    try {

        // Vérification de l'identifiant
        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error(
                "Identifiant de recette invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Recherche de la recette
        const recette = await Recette.findById(req.params.id);

        if (!recette) {
            const error = new Error(
                "Recette introuvable !"
            );
            error.statusCode = 404;
            throw error;
        }

        // Récupération des identifiants des commentaires
        const comments = await Comment.find({
            recetteId: recette._id
        }).select("_id");

        const commentIds = comments.map(
            comment => comment._id
        );

        // Suppression de la recette
        const deletedRecette = await Recette.findByIdAndDelete(
            recette._id
        );

        if (!deletedRecette) {
            const error = new Error(
                "Recette introuvable !"
            );
            error.statusCode = 404;
            throw error;
        }

        // Nettoyage de l'image associée à la recette supprimée
        await cleanupRecipeImage(deletedRecette.imgUrl);

        // Suppression en cascade des commentaires
        const deletedComments = await Comment.deleteMany({
            recetteId: recette._id
        });

        // Suppression en cascade des notes
        const deletedRatings = await Rating.deleteMany({
            recetteId: recette._id
        });

        // Suppression en cascade des favoris
        const deletedFavorites = await Favorite.deleteMany({
            recetteId: recette._id
        });

        // Résolution des signalements de la recette
        const resolvedRecetteReports = await resolveReports(
            "Recette",
            recette._id,
            req.userId
        );

        // Résolution des signalements des commentaires
        const resolvedCommentReports = await resolveReports(
            "Comment",
            commentIds,
            req.userId
        );

        res.status(200).json({
            message: "Recette modérée avec succès !",
            recetteId: recette._id,
            deletedComments: deletedComments.deletedCount,
            deletedRatings: deletedRatings.deletedCount,
            deletedFavorites: deletedFavorites.deletedCount,
            resolvedRecetteReports: resolvedRecetteReports,
            resolvedCommentReports: resolvedCommentReports,
            resolvedReports:
                resolvedRecetteReports + resolvedCommentReports
        });

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modération de la recette !";
            error.statusCode = 500;
        }

        next(error);
    }
}
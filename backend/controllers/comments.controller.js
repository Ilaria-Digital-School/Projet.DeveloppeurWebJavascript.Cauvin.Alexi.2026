import mongoose from "mongoose";
import Comment from "../models/comments.model.js";
import Recette from "../models/recette.model.js";
import { resolveReports } from "../utils/report.utils.js";

export const addComment = async (req, res, next) => {
    try {

        const { content, parentId } = req.body || {};

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        const recette = await Recette.findById(req.params.id);

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // format du commentaire
        if ( typeof content !== "string" || !content.trim() || content.trim().length > 500 ) {
            const error = new Error("Le commentaire doit contenir entre 1 et 500 caractères !");
            error.statusCode = 400;
            throw error;
        }

        // commentaire est une réponse
        if (parentId !== undefined && parentId !== null) {

            if (typeof parentId !== "string" || !mongoose.isObjectIdOrHexString(parentId)) {
                const error = new Error("Identifiant du commentaire parent invalide !");
                error.statusCode = 400;
                throw error;
            }

            const parentComment = await Comment.findById(parentId);

            // commentaire parent existe
            if (!parentComment || parentComment.isDeleted === true) {
                const error = new Error("Commentaire parent introuvable !");
                error.statusCode = 404;
                throw error;
            }

            // parent appartient à la même recette
            if (parentComment.recetteId.toString() !== recette._id.toString()) {
                const error = new Error("Ce commentaire appartient à une autre recette !");
                error.statusCode = 400;
                throw error;
            }

            // Limiter les réponses à un seul niveau
            if (parentComment.parentId !== null) {
                const error = new Error("Vous ne pouvez pas répondre à une réponse !");
                error.statusCode = 400;
                throw error;
            }
        }

        const comment = new Comment({
            userId: req.userId,
            recetteId: recette._id,
            parentId: parentId,
            content: content
        });

        await comment.save();

        res.status(201).json({ message: "Commentaire ajouté avec succès !", comment });

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de l'ajout du commentaire !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getCommentsByRecette = async (req, res, next) => {
    try {

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        const recette = await Recette.findById(req.params.id);

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Récupérer tous les commentaires de la recette
        const comments = await Comment.find({recetteId: req.params.id}).populate("userId", "userName imgUrl").sort({createdAt: 1});

        // Récupérer les commentaires principaux
        const mainComments = comments.filter(comment => comment.parentId === null);

        // Associer les réponses aux commentaires principaux
        const commentsWithReplies = mainComments.map(comment => {

            const replies = comments.filter(reply =>
                reply.parentId !== null &&
                reply.parentId.toString() === comment._id.toString()
            );

            return {
                ...comment.toObject(),
                userId: comment.isDeleted === true ? null : comment.userId,
                replies: replies
            };
        });

        res.status(200).json(commentsWithReplies);

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération des commentaires !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const updateComment = async (req, res, next) => {
    try {

        const { content } = req.body || {};

        // Vérification de l'identifiant
        if (!mongoose.isObjectIdOrHexString(req.params.commentId)) {
            const error = new Error("Identifiant de commentaire invalide !");
            error.statusCode = 400;
            throw error;
        }

        const comment = await Comment.findById(req.params.commentId);

        if (!comment || comment.isDeleted === true) {
            const error = new Error("Commentaire introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Vérification de l'auteur
        if (comment.userId.toString() !== req.userId) {
            const error = new Error("Vous ne pouvez pas modifier ce commentaire !");
            error.statusCode = 403;
            throw error;
        }

        // Validation du contenu
        if (
            typeof content !== "string" ||
            !content.trim() ||
            content.trim().length > 500
        ) {
            const error = new Error("Le commentaire doit contenir entre 1 et 500 caractères !");
            error.statusCode = 400;
            throw error;
        }

        // Modifier le contenu du commentaire
        comment.content = content.trim();

        await comment.save();

        res.status(200).json({
            message: "Commentaire modifié avec succès !",
            comment
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            error.message = "Les données du commentaire sont invalides !";
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant de commentaire invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modification du commentaire !";
            error.statusCode = 500;
        }

        next(error);
    }
};

export const deleteComment = async (req, res, next) => {
    try {

        if (!mongoose.isObjectIdOrHexString(req.params.commentId)) {
            const error = new Error("Identifiant de commentaire invalide !");
            error.statusCode = 400;
            throw error;
        }

        const comment = await Comment.findById(req.params.commentId);

        if (!comment || comment.isDeleted === true) {
            const error = new Error("Commentaire introuvable !");
            error.statusCode = 404;
            throw error;
        }

        if (comment.userId.toString() !== req.userId) {
            const error = new Error("Vous ne pouvez pas supprimer ce commentaire !");
            error.statusCode = 403;
            throw error;
        }

        const replies = await Comment.exists({parentId: comment._id});

        if (replies) {

            // Suppression logique
            comment.content = "Ce commentaire a été supprimé.";
            comment.isDeleted = true;

            await comment.save();

        } else {

            // Suppression physique
            await Comment.findByIdAndDelete(comment._id);

        }

        // Clôture des signalements associés
        await resolveReports("Comment", comment._id);

        res.status(200).json({
            message: "Commentaire supprimé avec succès !"
        });

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de commentaire invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la suppression du commentaire !";
            error.statusCode = 500;
        }

        next(error);
    }
}
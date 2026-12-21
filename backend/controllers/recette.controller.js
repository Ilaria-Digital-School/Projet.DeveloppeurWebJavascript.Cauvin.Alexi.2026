import mongoose from "mongoose";
import Recette from "../models/recette.model.js";
import Comment from "../models/comments.model.js";
import Rating from "../models/rating.model.js";
import Favorite from "../models/favorite.model.js";
import favorite from "../models/favorite.model.js";
import { saveRecipeImage, cleanupRecipeImage } from "../utils/image.utils.js";
import { validateRecetteData } from "../utils/recette.utils.js";
import { addRatingsToRecettes } from "../utils/rating.utils.js";
import { resolveReports } from "../utils/report.utils.js";


// Créer une recette 

export const addRecette = async (req, res, next) => {

    let newImageUrl;

    try {

        // Validation des données de la recette
        const recetteData = validateRecetteData(req.body);

        // Enregistrement de l'image si elle est présente
        if (req.recipeImage) {
            newImageUrl = await saveRecipeImage(req.recipeImage);
            recetteData.imgUrl = newImageUrl;
        }

        // Création de la recette
        const recette = new Recette({
            ...recetteData,
            userId: req.userId
        });

        // Enregistrement dans MongoDB
        await recette.save();

        res.status(201).json({
            message: "Recette ajoutée avec succès !",
            recette: recette
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            // Nettoyage si MongoDB refuse la validation
            await cleanupRecipeImage(newImageUrl);

            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de l'ajout de la recette !";
            error.statusCode = 500;
        }
        next(error);
    }
};

// Récupérer toutes les recettes

export const getAllRecettes = async (req, res, next) => {
  try {

    const recettes = await Recette.find().populate("userId", "userName");

    const recettesWithRatings = await addRatingsToRecettes(recettes);

    res.status(200).json(recettesWithRatings);

  } catch (error) {
    console.error(error);

    error.message = "Erreur lors de la récupération des recettes";
    error.statusCode = 500;
    next(error);
  }
}


// Récupérer une recette par son ID 

export const getRecetteByID = async (req, res, next) => {
    try {

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        const recette = await Recette.findById(req.params.id)
            .populate("userId", "userName");

        if (!recette) {
            const error = new Error("Recette Introuvable !");
            error.statusCode = 404;
            throw error;
        }

        const recettesWithRatings = await addRatingsToRecettes([recette]);

        res.status(200).json(recettesWithRatings[0]);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération de la recette par ID";
            error.statusCode = 500;
        }

        next(error);
    }
}

// Modifier une recette

export const updateRecette = async (req, res, next) => {

    let newImageUrl;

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
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Vérification du propriétaire
        if (recette.userId.toString() !== req.userId) {

            const error = new Error(
                "Vous ne pouvez modifier que vos propres recettes !"
            );

            error.statusCode = 403;
            throw error;
        }

        // Validation des nouvelles données
        const recetteData = validateRecetteData(req.body);

        // Conservation du chemin de l'ancienne image
        const oldImageUrl = recette.imgUrl;

        // Enregistrement de la nouvelle image
        if (req.recipeImage) {
            newImageUrl = await saveRecipeImage(req.recipeImage);
            recetteData.imgUrl = newImageUrl;
        }

        // Conditions de modification
        const filters = {
            _id: recette._id,
            userId: req.userId
        };

        // Vérification que l'image n'a pas changé entre-temps
        if (newImageUrl) {
            filters.imgUrl = oldImageUrl ?? null;
        }

        // Mise à jour dans MongoDB
        const recetteModifie = await Recette.findOneAndUpdate(
            filters,
            recetteData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!recetteModifie) {
            await cleanupRecipeImage(newImageUrl);
            const error = new Error(
                "La recette n'est plus disponible ou a été modifiée !"
            );

            error.statusCode = 409;
            throw error;
        }

        // Suppression de l'ancienne image après la mise à jour
        if (newImageUrl) {
            await cleanupRecipeImage(oldImageUrl);
        }

        res.status(200).json({
            message: "Recette modifiée avec succès !",
            recetteModifie: recetteModifie
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            await cleanupRecipeImage(newImageUrl);
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modification de la recette !";
            error.statusCode = 500;
        }
        next(error);
    }
};

// Supprimer une recette 

export const deleteRecette = async (req, res, next) => {
    
    try {

        // Vérification de l'identifiant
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

        // Vérification du propriétaire
        if (recette.userId.toString() !== req.userId) {
            const error = new Error("Vous ne pouvez pas supprimer cette recette !");
            error.statusCode = 403;
            throw error;
        }

        // Récupération des identifiants des commentaires
        const comments = await Comment.find({ recetteId: recette._id }).select("_id");

        const commentIds = comments.map(comment => comment._id);

        // Suppression de la recette
        const recetteSupr = await Recette.findByIdAndDelete(recette._id);

        if (!recetteSupr) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Suppression de l'image associée à la recette
        await cleanupRecipeImage(recetteSupr.imgUrl);

        // Suppression des commentaires associés
        const commentsSuppr = await Comment.deleteMany({
            recetteId: recette._id
        });

        // Suppression des notes associées
        const ratingsSuppr = await Rating.deleteMany({
            recetteId: recette._id
        });

        // Suppression des favoris associés
        const favorisSuppr = await Favorite.deleteMany({
            recetteId: recette._id
        });

        // Clôture des signalements de la recette
        await resolveReports("Recette", recette._id);

        // Clôture des signalements des commentaires
        await resolveReports("Comment", commentIds);

        res.status(200).json({
            message: "Recette supprimée avec succès !",
            recette: recetteSupr,
            deletedComments: commentsSuppr.deletedCount,
            deletedRatings: ratingsSuppr.deletedCount,
            deleteFavori: favorisSuppr.deletedCount
        });

    } catch (error) {
        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }
        if (!error.statusCode) {
            error.message = "Erreur lors de la suppression de la recette";
            error.statusCode = 500;
        }
        next(error);
    }
};
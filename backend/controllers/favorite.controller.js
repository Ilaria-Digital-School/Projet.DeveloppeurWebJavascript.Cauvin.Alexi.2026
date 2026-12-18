import mongoose from "mongoose";
import Favorite from "../models/favorite.model.js";
import Recette from "../models/recette.model.js";
import { addRatingsToRecettes } from "../utils/rating.utils.js";

export const addFavori = async (req, res, next) => {
    try {

        const recette = await Recette.findById(req.params.id);

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        const existingFavorite = await Favorite.findOne({
            userId: req.userId,
            recetteId: recette._id
        });

        if (existingFavorite) {
            const error = new Error("Cette recette est déjà dans vos favoris !");
            error.statusCode = 409;
            throw error;
        }

        // Créer le favori
        const favorite = new Favorite({
            userId: req.userId,
            recetteId: recette._id
        });

        await favorite.save();

        res.status(201).json({message: "Recette ajoutée aux favoris avec succès !", favorite: favorite});

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (error.code === 11000) {
            error.message = "Cette recette est déjà dans vos favoris !";
            error.statusCode = 409;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de l'ajout aux favoris !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const deleteFavori = async (req, res, next) => {
    try {

        const recette = await Recette.findById(req.params.id);

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Rechercher et supprimer le favori de l'utilisateur connecté
        const favoriteSuppr = await Favorite.findOneAndDelete({
            userId: req.userId,
            recetteId: recette._id
        });

        if (!favoriteSuppr) {
            const error = new Error("Cette recette ne figure pas dans vos favoris !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({message: "Recette retirée des favoris avec succès !"});

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la suppression du favori !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getMyFavori = async (req, res, next) => {
    try {

        const recette = await Recette.findById(req.params.id);

        if (!mongoose.isObjectIdOrHexString(req.params.id)) {
            const error = new Error("Identifiant de recette invalide !");
            error.statusCode = 400;
            throw error;
        }

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Vérifier si la recette appartient aux favoris
        const favorite = await Favorite.exists({
            userId: req.userId,
            recetteId: recette._id
        });

        res.status(200).json({isFavorite: Boolean(favorite)});

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la vérification du favori !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getMyFavoris = async (req, res, next) => {
    try {

        // Récupérer les favoris de l'utilisateur connecté
        const favorites = await Favorite.find({
            userId: req.userId
        })
        .sort({ createdAt: -1 })
        .populate({
            path: "recetteId",
            populate: {
                path: "userId",
                select: "userName"
            }
        });

        // Récupérer uniquement les recettes
        const recettes = favorites
            .map(favorite => favorite.recetteId)
            .filter(recette => recette !== null);

        const recettesWithRatings = await addRatingsToRecettes(recettes);

        res.status(200).json(recettesWithRatings);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération de vos favoris !";
            error.statusCode = 500;
        }

        next(error);
    }
}

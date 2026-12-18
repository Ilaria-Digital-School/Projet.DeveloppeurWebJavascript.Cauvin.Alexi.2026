import mongoose from "mongoose";
import Rating from "../models/rating.model.js";
import Recette from "../models/recette.model.js";

export const addRating = async (req, res, next) => {
    try {
        
        const { rating } = req.body || {};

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

        // Empêcher de noter sa propre recette
        if (recette.userId.toString() === req.userId) {
            const error = new Error("Vous ne pouvez pas noter votre propre recette !");
            error.statusCode = 403;
            throw error;
        }

        // Vérifier le format de la note
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            const error = new Error("La note doit être un nombre entier compris entre 1 et 5 !");
            error.statusCode = 400;
            throw error;
        }

        // Vérifier si l'utilisateur a déjà noté la recette
        const existingRating = await Rating.findOne({
            userId: req.userId,
            recetteId: recette._id
        });

        if (existingRating) {
            const error = new Error("Vous avez déjà noté cette recette !");
            error.statusCode = 409;
            throw error;
        }

        // Créer la note
        const newRating = new Rating({
            userId: req.userId,
            recetteId: recette._id,
            rating: rating
        });

        await newRating.save();

        res.status(201).json({message: "Note ajoutée avec succès !", rating: newRating});

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (error.code === 11000) {
            error.message = "Vous avez déjà noté cette recette !";
            error.statusCode = 409;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de l'ajout de la note !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getRatingByRecette = async (req, res, next) => {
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

        // Calculer les statistiques de notation
        const ratings = await Rating.aggregate([
            {
                $match: {
                    recetteId: recette._id
                }
            },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: "$rating" },
                    totalRatings: { $sum: 1 }
                }
            }
        ]);

        // Vérifier si la recette possède des notes
        if (ratings.length === 0) {
            return res.status(200).json({
                averageRating: null,
                totalRatings: 0
            });
        }

        // Retourner les statistiques
        res.status(200).json({
            averageRating: ratings[0].averageRating,
            totalRatings: ratings[0].totalRatings
        });

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération des notes !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const getMyRating = async (req, res, next) => {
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

        // Rechercher la note de l'utilisateur connecté
        const rating = await Rating.findOne({
            userId: req.userId,
            recetteId: recette._id
        });

        // Vérifier si l'utilisateur a déjà noté la recette
        if (!rating) {
            return res.status(200).json({
                rating: null
            });
        }

        // Retourner la note personnelle
        res.status(200).json({rating: rating.rating});

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération de votre note !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const updateRating = async (req, res, next) => {
    try {

        const { rating } = req.body || {};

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

        if (recette.userId.toString() === req.userId) {
            const error = new Error("Vous ne pouvez pas noter votre propre recette !");
            error.statusCode = 403;
            throw error;
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            const error = new Error("La note doit être un nombre entier compris entre 1 et 5 !");
            error.statusCode = 400;
            throw error;
        }

        // Rechercher la note de l'utilisateur connecté
        const existingRating = await Rating.findOne({
            userId: req.userId,
            recetteId: recette._id
        });

        // Vérifier si la note existe
        if (!existingRating) {
            const error = new Error("Vous n'avez pas encore noté cette recette !");
            error.statusCode = 404;
            throw error;
        }

        // Modifier la note
        existingRating.rating = rating;

        await existingRating.save();

        res.status(200).json({message: "Note modifiée avec succès !", rating: existingRating});

    } catch (error) {

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modification de la note !";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const deleteRating = async (req, res, next) => {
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

        // Rechercher et supprimer la note personnelle
        const ratingSuppr = await Rating.findOneAndDelete({
            userId: req.userId,
            recetteId: recette._id
        });

        // Vérifier si la note existait
        if (!ratingSuppr) {
            const error = new Error("Vous n'avez pas encore noté cette recette !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({
            message: "Note supprimée avec succès !"
        });

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant de recette invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la suppression de la note !";
            error.statusCode = 500;
        }

        next(error);
    }
}
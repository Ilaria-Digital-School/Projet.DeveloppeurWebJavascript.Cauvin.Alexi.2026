import Recette from "../models/recette.model.js";
import Comment from "../models/comments.model.js";
import { addRatingsToRecettes } from "../utils/rating.utils.js";
import Rating from "../models/rating.model.js";
import Favorite from "../models/favorite.model.js";
import { deleteFavori } from "./favorite.controller.js";

// Créer une recette 

export const addRecette = async (req, res, next) =>{
    try {
        const recette = new Recette({
            userId: req.userId,
            nom_recette: req.body.nom_recette,
            imgUrl: req.body.imgUrl,
            time: req.body.time,
            Kcal: req.body.Kcal,
            difficulty: req.body.difficulty,
            people: req.body.people,
            ingredients: req.body.ingredients,
            instructions: req.body.instructions,
            tag: req.body.tag,
        })

        await recette.save()

        res.status(201).json({
            message: "Recette ajoutée avec succès",
            recette
        })

    } catch (error) {

        console.error("Erreur originale :", error);

        if (error.name === "ValidationError") {
            error.statusCode = 400;
        } else {
            error.message = "Erreur lors de l'ajout de la recette";
            error.statusCode = 500;
        };
    
        next(error);
    }
}

// Récupérer toutes les recettes

export const getAllRecettes = async (req, res) => {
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
};


// Récupérer une recette par son ID 

export const getRecetteByID = async (req,res,next) => {
    try {

        const recette = await Recette.findById(req.params.id).populate("userId", "userName");;

        if(!recette){
            const error = new Error("Recette Introuvable !");
            error.statusCode = 404;
            throw error;
        }

        const recettesWithRatings = await addRatingsToRecettes([recette]);

        res.status(200).json(recettesWithRatings);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération de la recette par ID";
            error.statusCode = 500;
        }
        next(error);
    }
}

// Modifier une recette

export const updateRecette = async (req,res,next) => {
    try {
        
        // Rechercher la recette
        const recette = await Recette.findById(req.params.id);

        // Vérifier si la recette existe
        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Vérifier si l'utilisateur est l'auteur
        if (recette.userId.toString() !== req.userId) {
            const error = new Error("Vous ne pouvez pas modifier cette recette !");
            error.statusCode = 403;
            throw error;
        }

        // Modifier la recette
        const recetteModifie = await Recette.findByIdAndUpdate(
            req.params.id,
            {
                nom_recette: req.body.nom_recette,
                imgUrl: req.body.imgUrl,
                time: req.body.time,
                Kcal: req.body.Kcal,
                difficulty: req.body.difficulty,
                people: req.body.people,
                ingredients: req.body.ingredients,
                instructions: req.body.instructions,
                tag: req.body.tag
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!recetteModifie) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({message: "recette modifié", recetteModifie})

    } catch (error) {
        if (!error.statusCode) {
            error.message = "Erreur lors de la modification de la recette !";
            error.statusCode = 500;
        }
        next(error);
    }
}

// Supprimer une recette 

export const deleteRecette = async (req,res,next) =>{
    try {

        const recette = await Recette.findById(req.params.id);

        if (!recette) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        if (recette.userId.toString() !== req.userId) {
            const error = new Error("Vous ne pouvez pas supprimer cette recette !");
            error.statusCode = 403;
            throw error;
        }
        
        const recetteSupr = await Recette.findByIdAndDelete(req.params.id)

        if (!recetteSupr) {
            const error = new Error("Recette introuvable !");
            error.statusCode = 404;
            throw error;
        }

        // Supprimer les commentaires associés
        const commentsSuppr = await Comment.deleteMany({
            recetteId: recette._id
        });

        // Supprimer les notes associées
        const ratingsSuppr = await Rating.deleteMany({
            recetteId: recette._id
        });

        // Supprimer les favoris associés
        const favorisSuppr = await Rating.deleteMany({
            recetteId: recette._id
        });


        res.status(200).json({
            message: "Recette supprimée avec succès !",
            recette: recetteSupr,
            deletedComments: commentsSuppr.deletedCount,
            deletedRatings: ratingsSuppr.deletedCount,
            deleteFavori: favorisSuppr.deletedCount
        });

        res.status(200).json({message: "recette supprimé !", recette})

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
}
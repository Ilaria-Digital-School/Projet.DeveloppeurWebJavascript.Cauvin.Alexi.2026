import User from "../models/user.model.js";
import Recette from "../models/recette.model.js";
import bcrypt from "bcrypt";
import { addRatingsToRecettes } from "../utils/rating.utils.js";

export const getMyProfil = async (req, res, next) => {
    try {
        
        const user = await User.findById(req.userId);

        if(!user){
            const error = new Error("Utilisateur introuvable !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json(user);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération du profil";
            error.statusCode = 500;
        }

        next(error);
    }
}

export const updateMyProfil = async (req, res, next) =>{
    try {
        
        const { userName, imgUrl } = req.body;

        const user = await User.findByIdAndUpdate(
            req.userId,
            {
                userName: userName,
                imgUrl: imgUrl
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            const error = new Error("Utilisateur introuvable !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json({message: "Profil modifié avec succès !", user });

    } catch (error) {
        
        if (error.name === "ValidationError") {
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la modification du profil";
            error.statusCode = 500;
        }

        next(error);

    }
}

export const getUserProfile = async (req, res, next) => {
    try {

        const user = await User.findById(req.params.id).select("userName imgUrl createdAt");

        if (!user) {
            const error = new Error("Utilisateur introuvable !");
            error.statusCode = 404;
            throw error;
        }

        res.status(200).json(user);

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant utilisateur invalide !";
            error.statusCode = 400;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération du profil utilisateur";
            error.statusCode = 500;
        }

        next(error);
    }
};

export const getMyRecettes = async (req, res, next) => {
    try {

        const recettes = await Recette.find({userId: req.userId}).populate("userId", "userName");

        const recettesWithRatings = await addRatingsToRecettes(recettes);

        res.status(200).json(recettesWithRatings);

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la récupération de mes recettes";
            error.statusCode = 500;
        }

        next(error);
    }
};

export const updatePassword = async (req, res, next) => {
    try {

        const { oldPwd, newPwd, confirmPwd } = req.body;

        if (!oldPwd || !newPwd || !confirmPwd) {
            const error = new Error("Tous les champs sont obligatoires !");
            error.statusCode = 400;
            throw error;
        }

        if (typeof oldPwd !== "string" || typeof newPwd !== "string" || typeof confirmPwd !== "string") {
            const error = new Error("Format de mot de passe invalide !");
            error.statusCode = 400;
            throw error;
        }

        if (newPwd.length < 8) {
            const error = new Error("Le mot de passe doit contenir au moins 8 caractères !");
            error.statusCode = 400;
            throw error;
        }

        if (Buffer.byteLength(newPwd, "utf8") > 72) {
            const error = new Error("Le mot de passe est trop long !");
            error.statusCode = 400;
            throw error;
        }

        if (newPwd !== confirmPwd) {
            const error = new Error("Les mots de passe ne correspondent pas !");
            error.statusCode = 400;
            throw error;
        }

        const user = await User.findById(req.userId).select("+pwd");

        if (!user) {
            const error = new Error("Utilisateur introuvable !");
            error.statusCode = 404;
            throw error;
        }

        const validPassword = await bcrypt.compare(oldPwd, user.pwd);

        if (!validPassword) {
            const error = new Error("Ancien mot de passe incorrect !");
            error.statusCode = 403;
            throw error;
        }

        const samePassword = await bcrypt.compare(newPwd, user.pwd);

        if (samePassword) {
            const error = new Error("Le nouveau mot de passe doit être différent de l'ancien !");
            error.statusCode = 400;
            throw error;
        }

        const hashedPassword = await bcrypt.hash(newPwd, 12);

        user.pwd = hashedPassword;

        await user.save();

        res.status(200).json({message: "Mot de passe modifié avec succès !"});

    } catch (error) {

        if (!error.statusCode) {
            error.message = "Erreur lors de la modification du mot de passe";
            error.statusCode = 500;
        }

        next(error);
    }
};
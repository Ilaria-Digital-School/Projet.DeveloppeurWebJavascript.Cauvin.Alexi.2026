import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


//INSCRIPTION

export const signup = async (req, res, next) => {
    try {

        const {userName, email, pwd} = req.body || {};

        if (
            typeof userName !== "string" ||
            typeof email !== "string" ||
            typeof pwd !== "string"
        ) {
            const error = new Error("Les données renseignées sont invalides !");
            error.statusCode = 400;
            throw error;
        }

        const normalizedUserName = userName.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (
            normalizedUserName.length < 2 ||
            normalizedUserName.length > 50
        ) {
            const error = new Error("Le nom utilisateur doit contenir entre 2 et 50 caractères !");
            error.statusCode = 400;
            throw error;
        }

        if (
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {
            const error = new Error("L'adresse email est invalide !");
            error.statusCode = 400;
            throw error;
        }

        if (pwd.length < 8) {
            const error = new Error("Le mot de passe doit contenir au moins 8 caractères !");
            error.statusCode = 400;
            throw error;
        }

        if (Buffer.byteLength(pwd, "utf8") > 72) {
            const error = new Error("Le mot de passe ne doit pas dépasser 72 octets !");
            error.statusCode = 400;
            throw error;
        }

        const userExist = await User.findOne({
            email: normalizedEmail
        });

        if (userExist) {
            const error = new Error("Cette adresse email est déjà utilisée !");
            error.statusCode = 409;
            throw error;
        }

        const hashedPwd = await bcrypt.hash(pwd, 12);

        const user = new User({
            userName: normalizedUserName,
            email: normalizedEmail,
            pwd: hashedPwd,
            userRole: "user"
        });

        await user.save();

        res.status(201).json({
            message: "Utilisateur créé avec succès !",
            userId: user._id,
            userName: user.userName,
            email: user.email,
            userRole: user.userRole
        });

    } catch (error) {

        if (error.code === 11000) {
            error.statusCode = 409;
            error.message = "Cette adresse email est déjà utilisée !";
        }

        if (error.name === "ValidationError") {
            error.statusCode = 400;
            error.message = "Les données renseignées sont invalides !";
        }

        if (!error.message) {
            error.message = "Erreur lors de la création de l'utilisateur !";
        }

        next(error);
    }
};

// CONNEXION

export const login = async (req, res, next) => {
    try {

        // Récupération des données
        const { email, pwd } = req.body || {};

        // Vérification des champs obligatoires
        if (
            typeof email !== "string" ||
            typeof pwd !== "string" ||
            !email.trim() ||
            !pwd
        ) {
            const error = new Error("Tous les champs sont obligatoires !");
            error.statusCode = 400;
            throw error;
        }

        // Normalisation de l'adresse email
        const normalizedEmail = email.trim().toLowerCase();

        // Validation de l'adresse email
        if (
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {
            const error = new Error("L'adresse email est invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification de la limite bcrypt
        if (Buffer.byteLength(pwd, "utf8") > 72) {
            const error = new Error("Le mot de passe ne doit pas dépasser 72 octets !");
            error.statusCode = 400;
            throw error;
        }

        // Vérifier User by Email
        const user = await User.findOne({
            email: normalizedEmail
        }).select("+pwd");

        if (!user) {
            const error = new Error("Email / Mot de passe incorrect !");
            error.statusCode = 401;
            throw error;
        }

        // Comparer le password
        const isMatch = await bcrypt.compare(pwd, user.pwd);

        if (!isMatch) {
            const error = new Error("Email / Mot de passe incorrect !");
            error.statusCode = 401;
            throw error;
        }

        // Générer un token
        const token = jwt.sign({
                userId: user._id,
                userName: user.userName,
                tokenVersion: user.tokenVersion ?? 0
            },
                process.env.JWT_SECRET,
            {
                expiresIn: "1d",
                algorithm: "HS256"
            }
        );

        // Réponse envoyée au client
        res.status(200).json({
            message: "Connexion réussie !",
            userId: user._id,
            userName: user.userName,
            email: user.email,
            userRole: user.userRole,
            token: token
        });

    } catch (error) {

        if (!error.message) {
            error.message = "Erreur lors de la connexion";
        }

        next(error);
    }
};
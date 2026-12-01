import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


//INSCRIPTION

export const signup = async(req, res, next) => {
    try {

        // recuperation des données
        const {userName, email, pwd} = req.body;

        // Vérification des champs 
        if (!userName || !email || !pwd) {
            return res.status(400).json({
                message: "Tous les champs sont obligatoires"
            });
        }

        // Vérification du mot de passe
        if (typeof pwd !== "string" || pwd.length < 8) {
            const error = new Error("Le mot de passe doit contenir au moins 8 caractères !");
            error.statusCode = 400;
            throw error;
        }

        // Limite technique de bcrypt
        if (Buffer.byteLength(pwd, "utf8") > 72) {
            const error = new Error("Le mot de passe est trop long !");
            error.statusCode = 400;
            throw error;
        }

        // Vérifier si l'utilisateur ou email existe
        const existedUser = await User.findOne({email: email});

        if(existedUser) {
            const error = new Error("Email déjà utilisé !");
            error.statusCode = 400;
            throw error;
        }

        

        // Hash du pwd
        const hashedPassword = await bcrypt.hash(pwd, 12);

        // Création de l'utilisateur
        const user = new User({
            userName,
            email,
            pwd: hashedPassword,
            userRole: "user"
        })

        // Sauvegarde dans la BDD
        await user.save();

        res.status(201).json({
            message: "Inscription réussi !", 
            userId: user._id,
            userName: user.userName,
            email: user.email,
            userRole: user.userRole
        });

    } catch (error) {

        if(!error.message){
            error.message = "Erreur lors de l'inscription";
        }
        next(error);
    }
}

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

        // Vérifier User by Email
        const user = await User.findOne({
            email: email.trim().toLowerCase()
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
        const token = jwt.sign(
            {
                userId: user._id,
                userName: user.userName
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
        
        if(!error.message){
            error.message = "Erreur lors de la connexion";
        }
        next(error);
    }
}
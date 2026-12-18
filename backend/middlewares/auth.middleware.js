import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.model.js";

export const verifyToken = async (req, res, next) => {
    try {

        // Récupération du header Authorization
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            const error = new Error("Token requis !");
            error.statusCode = 401;
            throw error;
        }

        // Vérification du format Bearer
        const [type, token, extra] = authHeader.split(" ");

        if (type !== "Bearer" || !token || extra !== undefined) {
            const error = new Error("Format du token invalide !");
            error.statusCode = 401;
            throw error;
        }

        // Vérification du JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        // Vérification des données du JWT
        if (
            typeof decoded !== "object" ||
            decoded === null ||
            typeof decoded.userId !== "string" ||
            !mongoose.isObjectIdOrHexString(decoded.userId) ||
            !Number.isInteger(decoded.tokenVersion) ||
            decoded.tokenVersion < 0 ||
            !Number.isFinite(decoded.exp)
        ) {
            const error = new Error("Token invalide !");
            error.statusCode = 401;
            throw error;
        }

        // Vérification de l'existence de l'utilisateur
        const user = await User.findById(decoded.userId)
            .select("tokenVersion");

        if (!user) {
            const error = new Error("Utilisateur introuvable !");
            error.statusCode = 401;
            throw error;
        }

        // Vérification de la version du JWT
        if (decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
            const error = new Error("Session expirée, veuillez vous reconnecter !");
            error.statusCode = 401;
            throw error;
        }

        // Transmission de l'identifiant au controller
        req.userId = user._id.toString();

        next();

    } catch (error) {

        if (error.name === "TokenExpiredError") {
            error.statusCode = 401;
            error.message = "Token expiré !";
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            error.statusCode = 401;
            error.message = "Token invalide !";
        }

        if (!error.statusCode) {
            error.statusCode = 500;
            error.message = "Erreur lors de la vérification du token !";
        }

        next(error);
    }
};
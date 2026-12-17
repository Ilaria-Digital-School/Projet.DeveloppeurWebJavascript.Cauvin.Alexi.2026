import User from "../models/user.model.js";

export const verifyAdmin = async (req, res, next) => {
    try {

        // Vérification de l'identité de l'utilisateur
        if (!req.userId) {
            const error = new Error(
                "Authentification requise !"
            );
            error.statusCode = 401;
            throw error;
        }

        // Récupération du rôle de l'utilisateur
        const user = await User.findById(req.userId)
            .select("userRole");

        // Vérification de l'existence de l'utilisateur
        if (!user) {
            const error = new Error(
                "Utilisateur introuvable !"
            );
            error.statusCode = 401;
            throw error;
        }

        // Vérification du rôle administrateur
        if (user.userRole !== "admin") {
            const error = new Error(
                "Accès réservé aux administrateurs !"
            );
            error.statusCode = 403;
            throw error;
        }

        next();

    } catch (error) {

        if (error.name === "CastError") {
            error.message = "Identifiant utilisateur invalide !";
            error.statusCode = 401;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la vérification des droits administrateur !";
            error.statusCode = 500;
        }

        next(error);
    }
}
import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
    try {

        // Récupérer le token
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            const error = new Error("Token requis !");
            error.statusCode = 401;
            throw error;
        }

        // Récupérer le Bearer Token
        const token = authHeader.split(" ")[1];

        // Vérifier le format du header
        if (!authHeader.startsWith("Bearer ") || !token) {
            const error = new Error("Format du token invalide !");
            error.statusCode = 401;
            throw error;
        }

        // Vérification du token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        // Récupérer user ID à partir du Token
        req.userId = decoded.userId;

        next();

    } catch (error) {
        if (!error.message) {
            error.message = "Erreur lors de la verification du token";
        }
        next(error);
    }
};
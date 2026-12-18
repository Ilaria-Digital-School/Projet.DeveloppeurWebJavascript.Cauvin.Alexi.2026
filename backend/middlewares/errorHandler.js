export const errorHandler = (err, req, res, next) => {

    // Vérification de l'état de la réponse
    if (res.headersSent) {
        return next(err);
    }

    // Récupération du code HTTP
    let statusCode = err.statusCode || err.status || 500;

    if (
        !Number.isInteger(statusCode) ||
        statusCode < 400 ||
        statusCode > 599
    ) {
        statusCode = 500;
    }

    let message = err.message || "Une erreur est survenue !";

    // JSON malformé
    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Le format JSON est invalide !";
    }

    // Requête trop volumineuse
    if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "La taille de la requête est trop importante !";
    }

    // Protection des informations internes
    if (statusCode >= 500) {
        console.error("Erreur serveur :", err.name, err.code || "");
        message = "Une erreur interne est survenue !";
    }

    res.status(statusCode).json({
        success: false,
        message: message
    });
};
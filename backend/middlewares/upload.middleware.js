import multer from "multer";
import sharp from "sharp";

// Formats autorisés
const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const allowedFormats = [
    "jpeg",
    "png",
    "webp"
];

// Configuration de Multer
const upload = multer({

    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 1,
        fieldSize: 100 * 1024,
        parts: 3
    },

    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.includes(file.mimetype)) {

            const error = new Error(
                "Seuls les formats JPEG, PNG et WebP sont autorisés !"
            );

            error.statusCode = 415;
            return callback(error);
        }
        callback(null, true);
    }
});

// Réception de l'image
export const uploadRecipeImage = (req, res, next) => {

    upload.single("image")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                error.statusCode = 413;
                error.message = "L'image ne doit pas dépasser 5 Mio !";
            } else {
                error.statusCode = 400;
                error.message = "Le fichier envoyé est invalide !";
            }

        }
        if (error) {
            return next(error);
        }
        next();
    });

};

// Vérification et optimisation de l'image
export const validateRecipeImage = async (req, res, next) => {

    // L'image reste facultative
    if (!req.file) {
        return next();
    }

    try {
        const image = sharp(req.file.buffer, {
            limitInputPixels: 25000000
        });

        const metadata = await image.metadata();

        // Vérification du format réel
        if (!allowedFormats.includes(metadata.format)) {

            const error = new Error(
                "Le format réel de l'image est invalide !"
            );

            error.statusCode = 415;
            throw error;

        }

        // Refus des images animées
        if ((metadata.pages ?? 1) > 1) {

            const error = new Error(
                "Les images animées ne sont pas autorisées !"
            );

            error.statusCode = 400;
            throw error;

        }

        // Dimensions après prise en compte de l'orientation
        const { width, height } = metadata.autoOrient ?? metadata;

        if (width < 1200 || height < 600) {

            const error = new Error(
                "L'image doit mesurer au minimum 1200 x 600 pixels !"
            );

            error.statusCode = 400;
            throw error;

        }

        // Optimisation et conversion de l'image
        req.recipeImage = await image
            .rotate()
            .resize({
                width: 1920,
                height: 1920,
                fit: "inside",
                withoutEnlargement: true
            })
            .webp({
                quality: 85
            })
            .toBuffer();

    } catch (error) {
        if (!error.statusCode) {
            error.statusCode = 400;
            error.message = "L'image est invalide ou trop volumineuse !";
        }
        return next(error);
    }
    next();

};

// Décodage des données de la recette
export const parseRecipeData = (req, res, next) => {

    // Compatibilité avec les anciennes requêtes JSON
    if (req.is("application/json")) {
        return next();
    }

    // Vérification du type de requête
    if (!req.is("multipart/form-data")) {

        const error = new Error(
            "Le format de la requête est invalide !"
        );

        error.statusCode = 415;
        return next(error);
    }

    // Vérification du champ recipe
    if (typeof req.body?.recipe !== "string") {

        const error = new Error(
            "Les données de la recette sont manquantes ou invalides !"
        );

        error.statusCode = 400;
        return next(error);
    }

    try {

        // Conversion de la chaîne JSON en objet JavaScript
        const recipeData = JSON.parse(req.body.recipe);

        // Vérification de la structure des données
        if ( recipeData === null || typeof recipeData !== "object" || Array.isArray(recipeData)) {

            const error = new Error(
                "Les données de la recette doivent être un objet !"
            );

            error.statusCode = 400;
            throw error;
        }

        // Remplacement du body par les données décodées
        req.body = recipeData;

    } catch (error) {
        if (error instanceof SyntaxError) {
            error.statusCode = 400;
            error.message = "Le JSON de la recette est invalide !";

        }
        return next(error);
    }
    next();

};
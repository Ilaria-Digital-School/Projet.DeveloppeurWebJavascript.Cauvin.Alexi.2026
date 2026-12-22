import Recette from "../models/recette.model.js";
import { addRatingsToRecettes, buildRatingSortPipeline } from "../utils/rating.utils.js";
import { buildAccentInsensitiveRegex } from "../utils/search.utils.js";

const searchMaxTimeMS = 5000;

export const searchRecettes = async (req, res, next) => {
    try {

        // Liste des paramètres autorisés
        const allowedParams = [
            "search",
            "tags",
            "ingredients",
            "maxTime",
            "sortBy",
            "order",
            "page",
            "limit"
        ];

        // Récupération des paramètres reçus
        const receivedParams = Object.keys(req.query);

        // Identification des paramètres inconnus
        const unknownParams = receivedParams.filter(
            param => !allowedParams.includes(param)
        );

        // Vérification des paramètres inconnus
        if (unknownParams.length > 0) {
            const error = new Error(
                `Paramètre(s) inconnu(s) : ${unknownParams.join(", ")}`
            );
            error.statusCode = 400;
            throw error;
        }

        // Récupération des paramètres
        const {
            search,
            tags,
            ingredients,
            maxTime,
            sortBy = "date",
            order = "desc",
            page = "1",
            limit = "12"
        } = req.query;

        // Vérification du type de search
        if (search !== undefined && typeof search !== "string") {
            const error = new Error("Paramètre de recherche invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification de la longueur de search
        if (search !== undefined && search.length > 100) {
            const error = new Error(
                "La recherche ne doit pas dépasser 100 caractères !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification du type de tags
        if (tags !== undefined && typeof tags !== "string") {
            const error = new Error("Paramètre de tags invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification de la longueur du paramètre tags
        if (tags !== undefined && tags.length > 500) {
            const error = new Error("Le paramètre tags est trop long !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification du type de ingredients
        if (
            ingredients !== undefined &&
            typeof ingredients !== "string"
        ) {
            const error = new Error(
                "Paramètre d'ingrédients invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification de la longueur du paramètre ingredients
        if (
            ingredients !== undefined &&
            ingredients.length > 1000
        ) {
            const error = new Error(
                "Le paramètre ingredients est trop long !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification du format du temps maximal
        if ( maxTime !== undefined && ( typeof maxTime !== "string" || !/^[1-9][0-9]*$/.test(maxTime))) {
            const error = new Error(
                "Temps maximal invalide !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Conversion du temps maximal en nombre
        const maxTimeNumber = maxTime !== undefined ? Number(maxTime) : undefined;

        // Vérification des limites du temps maximal
        if ( maxTimeNumber !== undefined && (!Number.isSafeInteger(maxTimeNumber) || maxTimeNumber < 1 || maxTimeNumber > 1440 )) {
            const error = new Error(
                "Le temps maximal doit être compris entre 1 et 1440 minutes !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Vérification du critère de tri
        if (sortBy !== "date" && sortBy !== "rating") {
            const error = new Error("Critère de tri invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification du sens du tri
        if (order !== "asc" && order !== "desc") {
            const error = new Error("Sens du tri invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification du format de page
        if (
            typeof page !== "string" ||
            !/^[1-9][0-9]*$/.test(page)
        ) {
            const error = new Error("Numéro de page invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification du format de limit
        if (
            typeof limit !== "string" ||
            !/^[1-9][0-9]*$/.test(limit)
        ) {
            const error = new Error("Limite de recettes invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Conversion des paramètres en nombres
        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        // Vérification du numéro de page
        if (!Number.isSafeInteger(pageNumber)) {
            const error = new Error("Numéro de page invalide !");
            error.statusCode = 400;
            throw error;
        }

        // Vérification du nombre maximal de recettes
        if (
            !Number.isSafeInteger(limitNumber) ||
            limitNumber > 48
        ) {
            const error = new Error(
                "La limite doit être comprise entre 1 et 48 recettes !"
            );
            error.statusCode = 400;
            throw error;
        }

        // Calcul du nombre de documents à ignorer
        const skip = (pageNumber - 1) * limitNumber;

        if (!Number.isSafeInteger(skip)) {
            const error = new Error("Numéro de page trop élevé !");
            error.statusCode = 400;
            throw error;
        }

        // Création de l'objet contenant les filtres
        const filters = {};

        // Recherche par nom de recette ou par ingrédients
        if (search && search.trim() !== "") {

            // Transformation de la recherche en mots
            const searchTerms = search
                .trim()
                .toLowerCase()
                .split(/[\s,]+/)
                .filter(term => term !== "");

            // Suppression des mots génériques et des doublons
            const ignoredTerms = ["recette", "recettes", "recipe", "recipes"];
            const selectedTerms = [...new Set(searchTerms)].filter(term => !ignoredTerms.includes(term));

            // Construction des expressions régulières
            const searchRegexes = selectedTerms.map(term => buildAccentInsensitiveRegex(term)).filter(regex => regex !== "");

            // Recherche de chaque mot dans le nom ou les ingrédients
            if (searchRegexes.length > 0) {
                filters.$and = searchRegexes.map(regex => ({
                    $or: [
                        {
                            nom_recette: {
                                $regex: regex,
                                $options: "i"
                            }
                        },
                        {
                            ingredients: {
                                $regex: regex,
                                $options: "i"
                            }
                        }
                    ]
                }));
            }
        }

        // Filtrage par tags
        if (tags && tags.trim() !== "") {

            const selectedTags = tags
                .split(",")
                .map(tag => tag.trim())
                .filter(tag => tag !== "");

            if (selectedTags.length > 10) {
                const error = new Error(
                    "Vous ne pouvez pas sélectionner plus de 10 tags !"
                );
                error.statusCode = 400;
                throw error;
            }

            if (selectedTags.some(tag => tag.length > 50)) {
                const error = new Error(
                    "Un tag ne doit pas dépasser 50 caractères !"
                );
                error.statusCode = 400;
                throw error;
            }

            if (selectedTags.length > 0) {
                filters.tag = {
                    $all: selectedTags
                };
            }
        }

        // Filtrage par ingrédients
        if (ingredients && ingredients.trim() !== "") {

            // Transformation du paramètre en tableau
            const selectedIngredients = ingredients
                .split(",")
                .map(ingredient => ingredient.trim())
                .filter(ingredient => ingredient !== "");

            // Vérification du nombre d'ingrédients recherchés
            if (selectedIngredients.length > 10) {
                const error = new Error(
                    "Vous ne pouvez pas rechercher plus de 10 ingrédients !"
                );
                error.statusCode = 400;
                throw error;
            }

            // Vérification de la longueur des ingrédients
            if (
                selectedIngredients.some(
                    ingredient => ingredient.length > 100
                )
            ) {
                const error = new Error(
                    "Un ingrédient recherché ne doit pas dépasser 100 caractères !"
                );
                error.statusCode = 400;
                throw error;
            }

            // Construction des expressions régulières
            const ingredientRegexes = selectedIngredients
                .map(ingredient =>
                    buildAccentInsensitiveRegex(ingredient)
                )
                .filter(regex => regex !== "")
                .map(regex => new RegExp(regex, "i"));

            // Application du filtre MongoDB
            if (ingredientRegexes.length > 0) {
                filters.ingredients = {
                    $all: ingredientRegexes
                };
            }
        }

        // Filtrage par temps de préparation maximal
        if (maxTimeNumber !== undefined) {

            filters.time = {
                $lte: maxTimeNumber
            };

        }

        // Détermination de la collation selon les filtres utilisés
        const searchCollation = filters.tag ? { locale: "fr", strength: 1 } : { locale: "simple" };

        // Comptage des recettes correspondant aux filtres
        const totalRecettes = await Recette.countDocuments(filters).collation(searchCollation).maxTimeMS(searchMaxTimeMS);

        // Calcul du nombre total de pages
        const totalPages = Math.ceil(totalRecettes / limitNumber);

        // Construction des informations de pagination
        const pagination = {
            currentPage: pageNumber,
            limit: limitNumber,
            totalRecettes: totalRecettes,
            totalPages: totalPages
        };

        // Aucun résultat disponible sur la page demandée
        if (skip >= totalRecettes) {
            return res.status(200).json({
                recettes: [],
                pagination: pagination
            });
        }

        // Définition du sens du tri
        const sortOrder = order === "asc" ? 1 : -1;

        // Tri par moyenne des évaluations
        if (sortBy === "rating") {

            // Construction du pipeline
            const pipeline = buildRatingSortPipeline(
                filters,
                sortOrder
            );

            // Ajout de la pagination au pipeline
            pipeline.push(
                { $skip: skip },
                { $limit: limitNumber }
            );

            // Exécution de l'agrégation
            const recettes = await Recette.aggregate(pipeline).collation(searchCollation).option({
                maxTimeMS: searchMaxTimeMS
            });

            // Récupération du nom des auteurs
            await Recette.populate(recettes, {
                path: "userId",
                select: "userName"
            });

            return res.status(200).json({
                recettes: recettes,
                pagination: pagination
            });
        }

        // Construction de l'objet de tri par date
        const sortOptions = {
            createdAt: sortOrder,
            _id: sortOrder
        };

        // Récupération des recettes avec pagination
        const recettes = await Recette.find(filters).collation(searchCollation).sort(sortOptions).skip(skip).limit(limitNumber).maxTimeMS(searchMaxTimeMS).populate("userId", "userName");
        
        // Ajout des statistiques de notation
        const recettesWithRatings = await addRatingsToRecettes(recettes);

        // Envoi des recettes et des informations de pagination
        res.status(200).json({
            recettes: recettesWithRatings,
            pagination: pagination
        });

    } catch (error) {
        if (error.code === 50) {
            error.message = "La recherche a dépassé le temps autorisé !";
            error.statusCode = 503;
        }

        if (!error.statusCode) {
            error.message = "Erreur lors de la recherche des recettes !";
            error.statusCode = 500;
        }

        next(error);
    }
}

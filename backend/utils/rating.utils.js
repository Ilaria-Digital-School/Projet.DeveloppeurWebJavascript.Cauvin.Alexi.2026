
import Rating from "../models/rating.model.js";

export const addRatingsToRecettes = async (recettes) => {

    // Vérifier si le tableau contient des recettes
    if (recettes.length === 0) { return []; }

    // Récupérer les identifiants des recettes
    const recetteIds = recettes.map(recette => recette._id);

    // Calculer les statistiques pour chaque recette
    const ratings = await Rating.aggregate([
        {
            $match: {
                recetteId: { $in: recetteIds }
            }
        },
        {
            $group: {
                _id: "$recetteId",
                averageRating: { $avg: "$rating" },
                totalRatings: { $sum: 1 }
            }
        }
    ]);

    // Associer chaque statistique à son identifiant de recette
    const ratingsMap = new Map();

    ratings.forEach(rating => {
        ratingsMap.set(rating._id.toString(), rating);
    });

    // Ajouter les statistiques à chaque recette
    const recettesWithRatings = recettes.map(recette => {

        const stats = ratingsMap.get(recette._id.toString());

        return {
            ...recette.toObject(),
            averageRating: stats ? stats.averageRating : null,
            totalRatings: stats ? stats.totalRatings : 0
        };
    });

    return recettesWithRatings;
}

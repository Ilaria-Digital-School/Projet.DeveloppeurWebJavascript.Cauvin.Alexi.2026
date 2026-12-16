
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

// Filtre

export const buildRatingSortPipeline = (filters, sortOrder) => {

    const pipeline = [
        // Application des filtres de recherche
        {
            $match: filters
        },

        // Récupération des statistiques de notation
        {
            $lookup: {
                from: Rating.collection.name,
                localField: "_id",
                foreignField: "recetteId",
                pipeline: [
                    {
                        $group: {
                            _id: null,
                            averageRating: { $avg: "$rating" },
                            totalRatings: { $sum: 1 }
                        }
                    }
                ],
                as: "ratingStats"
            }
        },

        // Ajout de la moyenne et du nombre de notes
        {
            $addFields: {
                averageRating: {
                    $ifNull: [
                        {
                            $arrayElemAt: [
                                "$ratingStats.averageRating", 0
                            ]
                        },
                        null
                    ]
                },
                totalRatings: {
                    $ifNull: [
                        {
                            $arrayElemAt: [
                                "$ratingStats.totalRatings", 0
                            ]
                        },
                        0
                    ]
                }
            }
        },

        // Identification des recettes notées
        {
            $addFields: {
                hasRating: {
                    $cond: [
                        { $gt: ["$totalRatings", 0] },
                        1,
                        0
                    ]
                }
            }
        },

        // Tri des recettes par moyenne
        {
            $sort: {
                hasRating: -1,
                averageRating: sortOrder,
                createdAt: -1,
                _id: -1
            }
        },

        // Suppression des propriétés temporaires
        {
            $project: {
                ratingStats: 0,
                hasRating: 0
            }
        }
    ];

    return pipeline;
}

export const validateRecetteData = (data) => {
    
    const {
        nom_recette,
        imgUrl,
        time,
        Kcal,
        difficulty,
        people,
        ingredients,
        instructions,
        tag
    } = data || {};

    // Validation du nom de la recette
    if (
        typeof nom_recette !== "string" ||
        nom_recette.trim().length < 2 ||
        nom_recette.trim().length > 100
    ) {
        const error = new Error("Le nom de la recette est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation de l'image
    if (
        imgUrl !== undefined &&
        (
            typeof imgUrl !== "string" ||
            imgUrl.trim().length > 2048
        )
    ) {
        const error = new Error("L'image de la recette est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation du temps
    if (
        !Number.isInteger(time) ||
        time < 1 ||
        time > 1440
    ) {
        const error = new Error("Le temps de préparation est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation des calories
    if (
        !Number.isFinite(Kcal) ||
        Kcal < 0 ||
        Kcal > 20000
    ) {
        const error = new Error("Le nombre de calories est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation du nombre de personnes
    if (
        !Number.isInteger(people) ||
        people < 1 ||
        people > 100
    ) {
        const error = new Error("Le nombre de personnes est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation de la difficulté
    if (
        !Array.isArray(difficulty) ||
        difficulty.length === 0 ||
        difficulty.some(value =>
            typeof value !== "string" ||
            !value.trim() ||
            value.trim().length > 50
        )
    ) {
        const error = new Error("La difficulté est invalide !");
        error.statusCode = 400;
        throw error;
    }

    // Validation des ingrédients
    if (
        !Array.isArray(ingredients) ||
        ingredients.length === 0 ||
        ingredients.length > 100 ||
        ingredients.some(value =>
            typeof value !== "string" ||
            !value.trim() ||
            value.trim().length > 200
        )
    ) {
        const error = new Error("Les ingrédients sont invalides !");
        error.statusCode = 400;
        throw error;
    }

    // Validation des instructions
    if (
        typeof instructions !== "string" ||
        !instructions.trim() ||
        instructions.trim().length > 20000
    ) {
        const error = new Error("Les instructions sont invalides !");
        error.statusCode = 400;
        throw error;
    }

    // Validation des tags
    if (
        !Array.isArray(tag) ||
        tag.length === 0 ||
        tag.length > 10 ||
        tag.some(value =>
            typeof value !== "string" ||
            !value.trim() ||
            value.trim().length > 50
        )
    ) {
        const error = new Error("Les tags sont invalides !");
        error.statusCode = 400;
        throw error;
    }

    // Retourner uniquement les données autorisées
    return {
        nom_recette: nom_recette.trim(),
        imgUrl: imgUrl?.trim(),
        time,
        Kcal,
        difficulty: difficulty.map(value => value.trim()),
        people,
        ingredients: ingredients.map(value => value.trim()),
        instructions: instructions.trim(),
        tag: tag.map(value => value.trim())
    };
};
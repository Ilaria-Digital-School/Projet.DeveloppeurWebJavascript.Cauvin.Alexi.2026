import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Chemin absolu du dossier de stockage
export const recipeUploadDir = fileURLToPath(
    new URL("../uploads/recettes/", import.meta.url)
);

// Préfixe public des images
const recipeImagePrefix = "/uploads/recettes/";

// Enregistrement d'une image
export const saveRecipeImage = async (imageBuffer) => {

    // Création automatique du dossier
    await mkdir(recipeUploadDir, {
        recursive: true
    });

    // Génération d'un nom unique
    const filename = `${randomUUID()}.webp`;

    // Construction du chemin du fichier
    const filePath = path.join(
        recipeUploadDir,
        filename
    );

    // Enregistrement sur le disque
    await writeFile(filePath, imageBuffer, {
        flag: "wx"
    });

    // Retour du chemin public
    return recipeImagePrefix + filename;

};

// Suppression d'une image
export const deleteRecipeImage = async (imgUrl) => {

    // Vérification du chemin
    if (
        typeof imgUrl !== "string" ||
        !imgUrl.startsWith(recipeImagePrefix)
    ) {
        return;
    }

    const filename = imgUrl.slice(
        recipeImagePrefix.length
    );

    // Vérification du format du nom de fichier
    const validFilename =
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/i;

    if (!validFilename.test(filename)) {
        return;
    }

    const filePath = path.join(
        recipeUploadDir,
        filename
    );

    try {

        await unlink(filePath);

    } catch (error) {
        // Ignorer un fichier déjà absent
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
};

// Nettoyage d'une image sans interrompre une opération déjà réalisée
export const cleanupRecipeImage = async (imgUrl) => {

    try {

        await deleteRecipeImage(imgUrl);

    } catch (error) {
        console.error(
            "Erreur lors du nettoyage d'une image de recette :",
            error.code || error.name
        );
    }
};
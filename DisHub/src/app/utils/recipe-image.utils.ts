import { environment } from '../../environnements/environnement';

// Image utilisée lorsqu'une recette ne possède pas d'image
export const DEFAULT_RECIPE_IMAGE = '/assets/img/recettes/img_recette.png';

// Adresse du serveur qui héberge les images uploadées
const backendOrigin = new URL(environment.apiUrl).origin;

// Résolution du chemin de l'image d'une recette
export function resolveRecipeImageUrl(
  imgUrl?: string | null
): string {

  // Recette sans image
  if (!imgUrl || !imgUrl.trim()) {
    return DEFAULT_RECIPE_IMAGE;
  }

  // Image hébergée par Express
  if (imgUrl.startsWith('/uploads/recettes/')) {
    return backendOrigin + imgUrl;
  }

  // Ancienne image locale Angular
  if (imgUrl.startsWith('/assets/')) {
    return imgUrl;
  }

  // Chemin non reconnu
  return DEFAULT_RECIPE_IMAGE;

}

// Remplacement d'une image impossible à charger
export function handleRecipeImageError(event: Event): void {
  const image = event.target as HTMLImageElement;

  // Éviter une boucle si l'image par défaut est indisponible
  if (image.getAttribute('src') !== DEFAULT_RECIPE_IMAGE) {
    image.src = DEFAULT_RECIPE_IMAGE;
  }
}
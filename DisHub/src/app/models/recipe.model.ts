// Structure des données du formulaire de recette
export interface RecipeForm {
  nom_recette: string;
  time: number | null;
  people: number | null;
  Kcal: number | null;
  difficulty: string;
  ingredients: string[];
  instructions: string;
  tag: string[];
}

// Structure des données envoyées au backend
export interface RecipeData {
  nom_recette: string;
  time: number;
  people: number;
  Kcal: number;
  difficulty: string[];
  ingredients: string[];
  instructions: string;
  tag: string[];
}

// Réponse du backend après la création d'une recette
export interface CreateRecipeResponse {
  message: string;
  recette: RecipeData & {
    _id: string;
    userId: string;
    imgUrl?: string;
    createdAt: string;
  };

}

// Structure d'une recette récupérée depuis le backend
export interface RecipeDetailsData extends RecipeData {
  _id: string;
  userId: {
    _id: string;
    userName: string;
  } | null;
  imgUrl?: string;
  createdAt: string;
  averageRating: number | null;
  totalRatings: number;
}

// Réponse du backend après la modification d'une recette
export interface UpdateRecipeResponse {
  message: string;
  recetteModifie: RecipeData & {
    _id: string;
    userId: string;
    imgUrl?: string;
    createdAt: string;
  };
}
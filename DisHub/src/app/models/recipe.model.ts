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

// Paramètres de recherche des recettes
export interface RecipeSearchParams {
  search?: string;
  tags?: string[];
  ingredients?: string[];
  maxTime?: number;
  sortBy?: 'date' | 'rating';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// Informations de pagination des recettes
export interface RecipePagination {
  currentPage: number;
  limit: number;
  totalRecettes: number;
  totalPages: number;
}

// Réponse du backend après une recherche de recettes
export interface RecipeSearchResponse {
  recettes: RecipeDetailsData[];
  pagination: RecipePagination;
}

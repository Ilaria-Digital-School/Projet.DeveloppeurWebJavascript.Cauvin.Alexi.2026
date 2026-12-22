import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environnements/environnement';
import { RecipeData, CreateRecipeResponse, RecipeDetailsData, UpdateRecipeResponse, RecipeSearchParams, RecipeSearchResponse} from '../models/recipe.model';

@Injectable({
  providedIn: 'root',
})
export class RecipeService {

  // Adresse de notre API REST
  recipeUrl: string = environment.apiUrl + '/recipes';

  // Injection de HttpClient
  private httpClient = inject(HttpClient);
  
  // Construction des données multipart de la recette
  private buildRecipeFormData( recipeData: RecipeData, image: File | null = null ): FormData {

    const formData = new FormData();

    // Conversion des données de la recette en JSON
    formData.append('recipe', JSON.stringify(recipeData));

    // Ajout facultatif de l'image
    if (image) {
      formData.append('image', image);
    }
    return formData;
  }

  // Récupération de toutes les recettes
  getAllRecipe() {
    return this.httpClient.get<any[]>(this.recipeUrl);
  }

  // Recherche avancée des recettes
  searchRecipes(searchParams: RecipeSearchParams = {}) {

    // Construction des paramètres de recherche
    let params = new HttpParams();

    // Recherche par nom
    if (searchParams.search?.trim()) {
      params = params.set('search', searchParams.search.trim());
    }

    // Filtrage par tags
    if (searchParams.tags && searchParams.tags.length > 0) {
      params = params.set('tags', searchParams.tags.join(','));
    }

    // Filtrage par ingrédients
    if (searchParams.ingredients && searchParams.ingredients.length > 0) {
      params = params.set(
        'ingredients',
        searchParams.ingredients.join(',')
      );
    }

    // Filtrage par temps de préparation maximal
    if (searchParams.maxTime !== undefined) {
      params = params.set('maxTime', searchParams.maxTime);
    }

    // Critère de tri
    if (searchParams.sortBy !== undefined) {
      params = params.set('sortBy', searchParams.sortBy);
    }

    // Sens du tri
    if (searchParams.order !== undefined) {
      params = params.set('order', searchParams.order);
    }

    // Numéro de page
    if (searchParams.page !== undefined) {
      params = params.set('page', searchParams.page);
    }

    // Nombre de recettes par page
    if (searchParams.limit !== undefined) {
      params = params.set('limit', searchParams.limit);
    }

    // Envoi de la requête de recherche
    return this.httpClient.get<RecipeSearchResponse>(
      this.recipeUrl + '/search',
      { params: params }
    );
  }


  // Création d'une recette
  AddRecipe( recipeData: RecipeData, image: File | null = null ) {
    const formData = this.buildRecipeFormData( recipeData, image );

    return this.httpClient.post<CreateRecipeResponse>(
      this.recipeUrl,
      formData
    );
  }

  // Récupération d'une recette par son ID
  getRecipeByID(id: string) {
    return this.httpClient.get<RecipeDetailsData>(
      this.recipeUrl + '/' + id
    );
  }

  // Suppression d'une recette
  deleteRecipeByID(id: string) {
    return this.httpClient.delete<unknown>(this.recipeUrl + '/' + id);
  }

  // Modification d'une recette
  updateRecipe( id: string, recipeData: RecipeData, image: File | null = null ) {

    const formData = this.buildRecipeFormData(
      recipeData,
      image
    );

    return this.httpClient.put<UpdateRecipeResponse>(
      this.recipeUrl + '/' + id,
      formData
    );
  }

}
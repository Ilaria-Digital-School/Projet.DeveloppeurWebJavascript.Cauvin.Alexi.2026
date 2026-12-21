import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environnements/environnement';
import { RecipeData, CreateRecipeResponse, RecipeDetailsData, UpdateRecipeResponse} from '../models/recipe.model';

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
  deleteRecipeByID(id: any) {
    return this.httpClient.delete(this.recipeUrl + '/' + id);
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
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environnements/environnement';

@Injectable({
  providedIn: 'root',
})
export class RecipeService {

  // Adresse de notre API REST
  recipeUrl: string = environment.apiUrl + '/recipes';

  // Injection de HttpClient
  private httpClient = inject(HttpClient);

  // Récupération de toutes les recettes
  getAllRecipe() {
    return this.httpClient.get<any[]>(this.recipeUrl);
  }

  // Création d'une recette
  AddRecipe(recipeObj: any) {
    return this.httpClient.post(this.recipeUrl, recipeObj);
  }

  // Récupération d'une recette par son ID
  getRecipeByID(id: any) {
    return this.httpClient.get(this.recipeUrl + '/' + id);
  }

  // Suppression d'une recette
  deleteRecipeByID(id: any) {
    return this.httpClient.delete(this.recipeUrl + '/' + id);
  }

  // Modification d'une recette
  updateRecipe(recipeObj: any) {
    return this.httpClient.put(
      this.recipeUrl + '/' + recipeObj._id,
      recipeObj
    );
  }

}
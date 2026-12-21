import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { resolveRecipeImageUrl, handleRecipeImageError } from '../../utils/recipe-image.utils';


@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.css',
})
export class RecipeCard {

  @Input() recipeInput:any;

  // Fonction de résolution des images
  resolveRecipeImageUrl = resolveRecipeImageUrl;
  handleRecipeImageError = handleRecipeImageError;

}

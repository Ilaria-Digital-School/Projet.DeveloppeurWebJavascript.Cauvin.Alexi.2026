import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipeCard } from '../recipe-card/recipe-card';
import { RecipeService } from '../../services/recipe-service';

@Component({
  selector: 'app-all-recipes',
  imports: [RecipeCard, RouterLink],
  templateUrl: './all-recipes.html',
  styleUrl: './all-recipes.css',
})

export class AllRecipes {

  private recipeService = inject(RecipeService);

  recipes = signal<any[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');

  ngOnInit() {
    this.recipeService.getAllRecipe().subscribe({
      next: (res) => {
        this.recipes.set(res);
        this.isLoading.set(false);
      },

      error: () => {
        this.errorMessage.set(
          'Erreur lors de la récupération des recettes.'
        );
        this.isLoading.set(false);

      }
    });
  }
}
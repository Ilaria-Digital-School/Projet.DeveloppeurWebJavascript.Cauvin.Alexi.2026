import { Component, inject, signal, computed } from '@angular/core';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, catchError, EMPTY } from 'rxjs';
import { RecipeService } from '../../services/recipe-service';
import { RecipeCard } from '../recipe-card/recipe-card';
import { resolveRecipeImageUrl, handleRecipeImageError } from '../../utils/recipe-image.utils';


@Component({
  selector: 'app-recipe-details',
  imports: [CarouselModule, RecipeCard],
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})

export class RecipeDetails {

  // Fonction de résolution des images
  resolveRecipeImageUrl = resolveRecipeImageUrl;
  handleRecipeImageError = handleRecipeImageError;

  recipeCarouselOptions: OwlOptions = {
    loop: false,
    autoWidth: true,
    margin: 25,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    navSpeed: 700
  };

  private activatedRoute = inject(ActivatedRoute);
  private recipeService = inject(RecipeService);

  recipeID = signal<string | null>(null);
  recipe = signal<any>(null);
  recipes = signal<any[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  moreRecipesError = signal('');

  // Exclusion de la recette actuellement consultée
  otherRecipes = computed(() => {

    return this.recipes().filter(
      recipeItem => recipeItem._id !== this.recipeID()
    );

  });

  constructor() {

    // Récupération de la recette consultée
    this.activatedRoute.paramMap.pipe(

      switchMap(params => {

        const id = params.get('id');

        this.recipeID.set(id);
        this.recipe.set(null);
        this.errorMessage.set('');
        this.isLoading.set(true);

        if (!id) {
          this.errorMessage.set('Recipe not found.');
          this.isLoading.set(false);

          return EMPTY;
        }

        return this.recipeService.getRecipeByID(id).pipe(
          catchError(err => {
            if (err.status === 404) {
              this.errorMessage.set('Recipe not found.');
            } else if (err.status === 400) {
              this.errorMessage.set('Invalid recipe ID.');
            } else {
              this.errorMessage.set(
                'Unable to load this recipe.'
              );
            }
            this.isLoading.set(false);
            return EMPTY;
          })
        );
      }),

      takeUntilDestroyed()

    ).subscribe({
      next: (res) => {
        this.recipe.set(res);
        this.isLoading.set(false);
      }
    });

    // Récupération des autres recettes
    this.recipeService.getAllRecipe().pipe(
      takeUntilDestroyed()
    ).subscribe({
      next: (res) => {
        this.recipes.set(res);
      },
      error: () => {
        this.moreRecipesError.set(
          'Unable to load other recipes.'
        );
      }
    });
  }
}
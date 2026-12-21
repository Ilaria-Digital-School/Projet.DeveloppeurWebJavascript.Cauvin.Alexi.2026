import { Component, OnDestroy, inject, signal, DestroyRef } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { RecipeForm, RecipeData } from '../../models/recipe.model';
import { RecipeService } from '../../services/recipe-service';

@Component({
  selector: 'app-create-recipe',
  imports: [CarouselModule, FormsModule],
  templateUrl: './create-recipe.html',
  styleUrl: './create-recipe.css',
})
export class CreateRecipe implements OnDestroy {

  // Injection des dépendances
  private recipeService = inject(RecipeService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  tagCarouselOptions: OwlOptions = {
    loop: false,
    autoWidth: true,
    margin: 15,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    navSpeed: 700,

    responsive: {
      0: {
        items: 2
      },
      500: {
        items: 3
      },
      768: {
        items: 4
      },
      1200: {
        items: 5
      }
    }
  };

  // Données du formulaire
  recipe: RecipeForm = {
    nom_recette: '',
    time: null,
    people: null,
    Kcal: null,
    difficulty: '',
    ingredients: [],
    instructions: '',
    tag: [],
  };

  // Ingrédient en cours de saisie
  newIngredient = '';

  // Gestion de l'image
  selectedImage: File | null = null;
  imagePreview: string | null = null;
  imageError = '';
  isImageLoading = false;

  // Identification de la sélection en cours
  private imageSelectionId = 0;

  // URL temporaire en cours de validation
  private pendingImageUrl: string | null = null;

  // Liste des tags disponibles
  availableTags: string[] = [
    'Pizzas',
    'Burger',
    'Pâtes',
    'Légumes',
    'Viandes'
  ];

  // Messages du formulaire
  ingredientError = '';
  errorMessage = '';
  successMessage = '';

  // État de la publication
  isSubmitting = signal(false);

  // Identifiant de la recette publiée
  createdRecipeId = signal<string | null>(null);

  // Ajout d'un ingrédient
  addIngredient(): void {

    this.ingredientError = '';

    const ingredient = this.newIngredient.trim();

    if (ingredient === '') {
      this.ingredientError = 'Please enter an ingredient.';
      return;
    }

    if (ingredient.length > 200) {
      this.ingredientError = 'An ingredient cannot exceed 200 characters.';
      return;
    }

    if (this.recipe.ingredients.length >= 100) {
      this.ingredientError = 'You cannot add more than 100 ingredients.';
      return;
    }

    this.recipe.ingredients.push(ingredient);
    this.newIngredient = '';

  }

  // Suppression d'un ingrédient
  removeIngredient(index: number): void {
    this.recipe.ingredients.splice(index, 1);
    this.ingredientError = '';
  }

  // Sélection ou désélection d'un tag
  toggleTag(tag: string): void {

    const index = this.recipe.tag.indexOf(tag);

    if (index === -1) {

      if (this.recipe.tag.length >= 10) {
        return;
      }

      this.recipe.tag.push(tag);

    } else {

      this.recipe.tag.splice(index, 1);

    }

  }

  // Sélection et validation d'une image
  async onImageSelected(event: Event): Promise<void> {

    const input = event.target as HTMLInputElement;

    const file = input.files?.[0];

    if (!file) {
      return;
    }

    // Nettoyage de la sélection précédente
    this.clearImage();

    const selectionId = this.imageSelectionId;

    // Formats autorisés
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {

      this.imageError = 'Only JPEG, PNG and WebP images are allowed.';
      input.value = '';
      return;

    }

    // Vérification du poids
    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {

      this.imageError = 'The image cannot exceed 5 MiB.';
      input.value = '';
      return;

    }

    if (file.size === 0) {

      this.imageError = 'The selected image is empty.';
      input.value = '';
      return;

    }

    this.isImageLoading = true;

    // Création d'une URL temporaire
    const previewUrl = URL.createObjectURL(file);

    this.pendingImageUrl = previewUrl;

    try {

      // Chargement de l'image
      const image = new Image();

      image.src = previewUrl;

      await image.decode();

      // Vérification que la sélection est toujours actuelle
      if (selectionId !== this.imageSelectionId) {
        return;
      }

      // Vérification des dimensions
      if (image.naturalWidth < 1200 ||
        image.naturalHeight < 600) {

        this.imageError = 'The image must be at least 1200 × 600 pixels.';
        input.value = '';
        return;

      }

      // Conservation du fichier validé
      this.selectedImage = file;
      this.imagePreview = previewUrl;
      this.pendingImageUrl = null;

    } catch {

      if (selectionId === this.imageSelectionId) {
        this.imageError = 'The selected image is invalid or corrupted.';
        input.value = '';
      }

    } finally {

      if (selectionId === this.imageSelectionId) {
        // Libération de l'URL si l'image a été refusée
        if (this.pendingImageUrl === previewUrl) {
          URL.revokeObjectURL(previewUrl);
          this.pendingImageUrl = null;
        }
        this.isImageLoading = false;
      }
    }
  }

  // Nettoyage des ressources liées à l'image
  private clearImage(): void {

    // Invalidation des validations précédentes
    this.imageSelectionId++;

    if (this.imagePreview) {
      URL.revokeObjectURL(this.imagePreview);
    }

    if (this.pendingImageUrl) {
      URL.revokeObjectURL(this.pendingImageUrl);
    }
    this.selectedImage = null;
    this.imagePreview = null;
    this.pendingImageUrl = null;
    this.imageError = '';
    this.isImageLoading = false;
  }

  // Suppression de l'image par l'utilisateur
  removeImage(input: HTMLInputElement): void {
    this.clearImage();
    input.value = '';
  }

  // Nettoyage lors de la destruction du composant
  ngOnDestroy(): void {
    this.clearImage();
  }

  // Validation et préparation de la recette
  addOrEditRecipe(recipeForm: NgForm): void {

    // Empêcher une double publication
    if (this.isSubmitting() || this.createdRecipeId()) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    // Attendre la fin de la validation de l'image
    if (this.isImageLoading) {
      this.errorMessage = 'Please wait while the image is being checked.';
      return;
    }

    // Empêcher la validation avec une image refusée
    if (this.imageError) {
      this.errorMessage = 'Please select a valid image or remove it.';
      return;
    }

    if (recipeForm.invalid) {
      recipeForm.form.markAllAsTouched();
      this.errorMessage = 'Please complete all required fields correctly.';
      return;
    }

    const {
      nom_recette,
      time,
      people,
      Kcal,
      difficulty,
      ingredients,
      instructions,
      tag
    } = this.recipe;

    // Validation du nom après suppression des espaces
    if (nom_recette.trim().length < 2 ||
      nom_recette.trim().length > 100) {

      this.errorMessage = 'The recipe name must contain between 2 and 100 characters.';
      return;

    }

    // Validation du temps
    if (time === null || !Number.isInteger(time) || time < 1 || time > 1440) {
      this.errorMessage = 'Preparation time must be a whole number between 1 and 1440.';
      return;
    }

    // Validation du nombre de personnes
    if (people === null || !Number.isInteger(people) || people < 1 || people > 100) {
      this.errorMessage = 'The number of people must be a whole number between 1 and 100.';
      return;
    }

    // Validation des calories
    if (Kcal === null || !Number.isFinite(Kcal) || Kcal < 0 || Kcal > 20000) {
      this.errorMessage = 'Calories must be between 0 and 20000.';
      return;
    }

    // Validation de la difficulté
    if (!['easy', 'medium', 'hard'].includes(difficulty)) {
      this.errorMessage = 'Please select a difficulty.';
      return;
    }

    // Validation des ingrédients
    if (ingredients.length < 1 || ingredients.length > 100) {
      this.errorMessage = 'Please add between 1 and 100 ingredients.';
      return;
    }

    // Validation des instructions
    if (instructions.trim().length < 1 || instructions.trim().length > 20000) {
      this.errorMessage = 'Please enter valid instructions.';
      return;
    }

    // Validation des tags
    if (tag.length < 1 || tag.length > 10) {
      this.errorMessage = 'Please select between 1 and 10 tags.';
      return;
    }

    // Préparation des données pour le backend
    const recipeData: RecipeData = {
      nom_recette: nom_recette.trim(),
      time: time,
      people: people,
      Kcal: Kcal,
      difficulty: [difficulty],
      ingredients: [...ingredients],
      instructions: instructions.trim(),
      tag: [...tag]
    };

    // Début de la publication
    this.isSubmitting.set(true);

    // Envoi de la recette et de son éventuelle image
    this.recipeService.AddRecipe( recipeData, this.selectedImage ).pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSubmitting.set(false);
        })
      ).subscribe({

        next: (res) => {

          // Conservation de l'identifiant de la recette créée
          this.createdRecipeId.set(res.recette._id);
          this.successMessage = 'Recipe published successfully!';

          // Redirection vers la nouvelle recette
          this.goToCreatedRecipe();
        },
        error: (err) => {

          if (err.status === 0) {
            this.errorMessage =
              'Unable to reach the server. Please check your connection.';

          } else if (err.status === 401) {
            this.errorMessage =
              'Your session has expired. Please sign in again.';

          } else if (err.status >= 500) {
            this.errorMessage =
              'A server error occurred. Please try again later.';
          } else {
            this.errorMessage =
              err.error?.message ||
              'Unable to publish your recipe.';
          }
        }
      });
  }
  // Navigation vers la recette publiée
  async goToCreatedRecipe(): Promise<void> {

    const recipeId = this.createdRecipeId();

    if (!recipeId) {
      return;
    }

    this.errorMessage = '';

    try {
      const navigationSuccess = await this.router.navigate([
        '/RecipeDetails',
        recipeId
      ]);

      if (!navigationSuccess) {
        this.errorMessage =
          'Your recipe was published, but the redirection failed.';
      }

    } catch {
      this.errorMessage =
        'Your recipe was published, but the redirection failed.';

    }

  }

}
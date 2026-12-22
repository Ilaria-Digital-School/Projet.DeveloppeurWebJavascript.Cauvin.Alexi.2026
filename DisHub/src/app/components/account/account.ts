import { Component, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { UserService } from '../../services/user-service';
import { UserProfile, UpdateProfileData, UpdatePasswordData } from '../../models/user.model';
import { RecipeDetailsData } from '../../models/recipe.model';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth-service';
import { Router, RouterLink } from '@angular/router';
import { RecipeCard } from '../recipe-card/recipe-card';
import { RecipeService } from '../../services/recipe-service';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, RecipeCard],
  templateUrl: './account.html',
  styleUrl: './account.css',
})

export class Account {

  // Injection des services
  private userService = inject(UserService);
  private recipeService = inject(RecipeService);
  private destroyRef = inject(DestroyRef);
  private authService = inject(AuthService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);

  // Informations personnelles
  user = signal<UserProfile | null>(null);
  isProfileLoading = signal(true);
  profileError = signal('');

  // États de modification du profil
  isProfileSubmitting = signal(false);
  profileUpdateError = signal('');
  profileUpdateSuccess = signal('');

  // Formulaire de modification du profil
  profileForm = this.formBuilder.nonNullable.group({
    userName: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]
    ]
  });

  // États de modification du mot de passe
  isPasswordSubmitting = signal(false);
  passwordUpdateError = signal('');
  passwordUpdateSuccess = signal('');

  // Formulaire de modification du mot de passe
  passwordForm = this.formBuilder.nonNullable.group({

    oldPwd: [
      '',
      [
        Validators.required,
        this.passwordByteLengthValidator
      ]
    ],

    newPwd: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        this.passwordByteLengthValidator
      ]
    ],

    confirmPwd: [
      '',
      [
        Validators.required,
        this.passwordByteLengthValidator
      ]
    ]

  }, {
    validators: this.passwordChangeValidator
  });

  // Recettes personnelles
  myRecipes = signal<RecipeDetailsData[]>([]);
  isRecipesLoading = signal(true);
  recipesError = signal('');

  // États de suppression des recettes
  deletingRecipeId = signal<string | null>(null);
  recipeDeleteError = signal('');
  recipeDeleteSuccess = signal('');

  // Image de profil par défaut
  readonly defaultProfileImage = '/assets/img/profil/profil.png';

  // Initialisation du composant
  ngOnInit(): void {

    this.loadProfile();
    this.loadMyRecipes();

  }

  // Récupération des informations personnelles
  private loadProfile(): void {

    this.isProfileLoading.set(true);
    this.profileError.set('');

    this.userService.getMyProfil().pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isProfileLoading.set(false);
      })

    ).subscribe({
      next: (user) => {
        this.user.set(user);

        // Préremplissage du formulaire
        this.profileForm.reset({
          userName: user.userName
        });
      },

      error: (err) => {

        if (err.status === 0) {
          this.profileError.set(
            'Unable to reach the server. Please check your connection.'
          );
        } else if (err.status === 401) {
          this.profileError.set(
            'Your session has expired. Please sign in again.'
          );
        } else if (err.status === 404) {
          this.profileError.set(
            'User profile not found.'
          );
        } else {
          this.profileError.set(
            'Unable to load your profile. Please try again later.'
          );
        }

      }

    });

  }

  // Récupération des recettes personnelles
  private loadMyRecipes(): void {

    this.isRecipesLoading.set(true);
    this.recipesError.set('');

    this.userService.getMyRecipes().pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isRecipesLoading.set(false);
      })

    ).subscribe({

      next: (recipes) => {
        this.myRecipes.set(recipes);
      },

      error: (err) => {

        if (err.status === 0) {
          this.recipesError.set(
            'Unable to reach the server. Please check your connection.'
          );
        } else if (err.status === 401) {
          this.recipesError.set(
            'Your session has expired. Please sign in again.'
          );
        } else {
          this.recipesError.set(
            'Unable to load your recipes. Please try again later.'
          );
        }

      }

    });

  }

  // Vérification de la taille UTF-8 du mot de passe
  private passwordByteLengthValidator(
    control: AbstractControl
  ): ValidationErrors | null {

    const password = control.value;

    if (typeof password !== 'string') {
      return { invalidPassword: true };
    }

    const passwordBytes =
      new TextEncoder().encode(password).length;

    return passwordBytes > 72
      ? { passwordTooLong: true }
      : null;

  }

  // Validation des différents mots de passe
  private passwordChangeValidator(
    control: AbstractControl
  ): ValidationErrors | null {

    const oldPwd = control.get('oldPwd')?.value;
    const newPwd = control.get('newPwd')?.value;
    const confirmPwd = control.get('confirmPwd')?.value;

    const errors: ValidationErrors = {};

    // Vérification de la confirmation
    if (newPwd && confirmPwd && newPwd !== confirmPwd) {
      errors['passwordMismatch'] = true;
    }

    // Vérification de la différence avec l'ancien mot de passe
    if (oldPwd && newPwd && oldPwd === newPwd) {
      errors['samePassword'] = true;
    }

    return Object.keys(errors).length > 0
      ? errors
      : null;

  }

  // Modification des informations personnelles
  updateProfile(): void {

    // Protection contre les doubles soumissions
    if (this.isProfileSubmitting() || this.isPasswordSubmitting() || this.passwordUpdateSuccess()) {
      return;
    }

    this.profileUpdateError.set('');
    this.profileUpdateSuccess.set('');

    const currentUser = this.user();
    const currentToken = this.authService.getToken();

    // Vérification de la disponibilité du profil
    if (!currentUser || !currentToken) {
      this.profileUpdateError.set(
        'Your profile is unavailable. Please sign in again.'
      );
      return;
    }

    // Nettoyage du nom utilisateur
    const userName = this.profileForm.controls.userName.value.trim();

    // Actualisation de la valeur du formulaire
    this.profileForm.controls.userName.setValue(userName);

    // Validation du formulaire
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.profileUpdateError.set(
        'The username must contain between 2 and 50 characters.'
      );
      return;
    }

    // Vérification de la présence d'une modification
    if (userName === currentUser.userName) {
      this.profileUpdateError.set(
        'No changes to save.'
      );
      return;
    }

    // Construction des données envoyées au backend
    const profileData: UpdateProfileData = {
      userName: userName
    };

    this.isProfileSubmitting.set(true);

    // Envoi de la requête de modification
    this.userService.updateUser(profileData).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isProfileSubmitting.set(false);
      })

    ).subscribe({
      next: (res) => {

        // Vérification de la session actuelle
        if (this.authService.getToken() !== currentToken) {
          return;
        }

        // Actualisation du profil
        this.user.set(res.user);

        // Actualisation de l'utilisateur connecté
        this.authService.updateConnectedUser(res.user);

        // Actualisation de l'auteur des recettes personnelles
        this.myRecipes.update(recipes =>
          recipes.map(recipe => ({
            ...recipe,
            userId: recipe.userId
              ? {
                  ...recipe.userId,
                  userName: res.user.userName
                }
              : null
          }))
        );

        // Réinitialisation du formulaire
        this.profileForm.reset({
          userName: res.user.userName
        });

        this.profileUpdateSuccess.set(
          'Profile updated successfully!'
        );

      },
      error: (err) => {
        // Ignorer les erreurs d'une ancienne session
        if (this.authService.getToken() !== currentToken) {
          return;
        }
        if (err.status === 0) {
          this.profileUpdateError.set(
            'Unable to reach the server. Please check your connection.'
          );
        } else if (err.status === 401) {
          this.profileUpdateError.set(
            'Your session has expired. Please sign in again.'
          );
        } else if (err.status === 400) {
          this.profileUpdateError.set(
            'Invalid username. Please check your information.'
          );
        } else if (err.status === 404) {
          this.profileUpdateError.set(
            'User profile not found.'
          );
        } else {
          this.profileUpdateError.set(
            'Unable to update your profile. Please try again later.'
          );
        }
      }
    });
  }


  // Modification du mot de passe
  updatePassword(): void {

    // Empêcher les soumissions simultanées
    if (this.isPasswordSubmitting() ||
        this.isProfileSubmitting() ||
        this.passwordUpdateSuccess()) {
      return;
    }

    this.passwordUpdateError.set('');

    const currentToken = this.authService.getToken();

    // Vérification de la session
    if (!this.user() || !currentToken) {
      this.passwordUpdateError.set(
        'Your session is unavailable. Please sign in again.'
      );
      return;
    }

    // Validation du formulaire
    if (this.passwordForm.invalid) {

      this.passwordForm.markAllAsTouched();
      this.passwordUpdateError.set(
        'Please check your password information.'
      );

      return;
    }

    // Récupération des données du formulaire
    const passwordData: UpdatePasswordData =
      this.passwordForm.getRawValue();

    this.isPasswordSubmitting.set(true);

    // Envoi de la requête
    this.userService.updatePassword(passwordData).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isPasswordSubmitting.set(false);
      })

    ).subscribe({
      next: () => {

        // Vérification de la session actuelle
        if (this.authService.getToken() !== currentToken) {
          return;
        }

        // Suppression des mots de passe du formulaire
        this.passwordForm.reset();

        this.passwordUpdateSuccess.set(
          'Password updated successfully! Please sign in again.'
        );

        // Déconnexion après invalidation du JWT
        this.authService.logout();

        // Redirection vers Signin
        this.goToSignIn();

      },

      error: (err) => {
        // Ignorer les erreurs d'une ancienne session
        if (this.authService.getToken() !== currentToken) {
          return;
        }

        if (err.status === 0) {
          this.passwordUpdateError.set(
            'Unable to reach the server. Please check your connection.'
          );
        } else if (err.status === 403) {
          this.passwordUpdateError.set(
            'Your current password is incorrect.'
          );
          this.passwordForm.controls.oldPwd.reset();

        } else if (err.status === 400) {
          this.passwordUpdateError.set(
            err.error?.message ||
            'Invalid password information.'
          );
        } else if (err.status === 404) {
          this.passwordUpdateError.set(
            'User profile not found.'
          );
        } else {
          this.passwordUpdateError.set(
            'Unable to update your password. Please try again later.'
          );
        }
      }
    });
  }

  // Redirection après modification du mot de passe
  async goToSignIn(): Promise<void> {
    try {
      const navigationSuccess = await this.router.navigate(
        ['/Authentificiation'],
        {
          queryParams: { mode: 'signin' },
          replaceUrl: true
        }
      );
      if (!navigationSuccess) {
        this.passwordUpdateError.set(
          'Unable to redirect. Please use the Sign In button.'
        );
      }
    } catch {
      this.passwordUpdateError.set(
        'Unable to redirect. Please use the Sign In button.'
      );
    }
  }


  // Suppression d'une recette personnelle
  deleteRecipe(recipe: RecipeDetailsData): void {

    // Empêcher les opérations simultanées
    if (this.deletingRecipeId() !== null || this.isProfileSubmitting() || this.isPasswordSubmitting() || this.passwordUpdateSuccess()) {
      return;
    }

    // Réinitialisation des messages
    this.recipeDeleteError.set('');
    this.recipeDeleteSuccess.set('');

    const currentToken = this.authService.getToken();

    // Vérification de la session
    if (!this.user() || !currentToken) {
      this.recipeDeleteError.set(
        'Your session is unavailable. Please sign in again.'
      );
      return;
    }

    // Vérification de la présence de la recette
    const isPersonalRecipe = this.myRecipes().some(
      item => item._id === recipe._id
    );

    if (!isPersonalRecipe) {
      this.recipeDeleteError.set(
        'Recipe not found in your personal recipes.'
      );
      return;
    }

    // Confirmation obligatoire
    const confirmed = window.confirm(
      `Are you sure you want to delete "${recipe.nom_recette}"?\n\n` +
      'This action cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    // Activation de l'état de suppression
    this.deletingRecipeId.set(recipe._id);

    // Envoi de la requête DELETE
    this.recipeService.deleteRecipeByID(recipe._id).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.deletingRecipeId.set(null);
      })

    ).subscribe({
      next: () => {

        // Vérification de la session actuelle
        if (this.authService.getToken() !== currentToken) {
          return;
        }

        // Actualisation des recettes personnelles
        this.myRecipes.update(recipes =>
          recipes.filter(item => item._id !== recipe._id)
        );

        this.recipeDeleteSuccess.set(
          'Recipe deleted successfully!'
        );

      },

      error: (err) => {

        // Ignorer les erreurs d'une ancienne session
        if (this.authService.getToken() !== currentToken) {
          return;
        }

        if (err.status === 0) {
          this.recipeDeleteError.set(
            'Unable to reach the server. Please refresh your recipes before trying again.'
          );
        } else if (err.status === 403) {
          this.recipeDeleteError.set(
            'You are not allowed to delete this recipe.'
          );
        } else if (err.status === 404) {
          this.recipeDeleteError.set(
            'This recipe no longer exists. Please refresh the page.'
          );
        } else {
          this.recipeDeleteError.set(
            'Unable to confirm the deletion. Please refresh your recipes before trying again.'
          );
        }
      }
    });
  }


  // Gestion d'une image de profil indisponible
  handleProfileImageError(event: Event): void {

    const image = event.target as HTMLImageElement;

    if (image.getAttribute('src') !== this.defaultProfileImage) {
      image.src = this.defaultProfileImage;
    }

  }

}

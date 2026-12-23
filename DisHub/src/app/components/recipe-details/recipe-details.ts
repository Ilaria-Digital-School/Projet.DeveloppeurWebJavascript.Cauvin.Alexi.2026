import { Component, inject, signal, computed, DestroyRef, effect, untracked } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, catchError, EMPTY, Subject, startWith, distinctUntilChanged, map, finalize } from 'rxjs';
import { RecipeService } from '../../services/recipe-service';
import { CommentService } from '../../services/comment-service';
import { AuthService } from '../../services/auth-service';
import { CommentData, CommentWithReplies, CreateCommentData, UpdateCommentData } from '../../models/comment.model';
import { RecipeCard } from '../recipe-card/recipe-card';
import { resolveRecipeImageUrl, handleRecipeImageError } from '../../utils/recipe-image.utils';


@Component({
  selector: 'app-recipe-details',
  imports: [CarouselModule, RecipeCard, DatePipe, ReactiveFormsModule, RouterLink, NgTemplateOutlet],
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
  private commentService = inject(CommentService);
  private authService = inject(AuthService);
  private formBuilder = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  recipeID = signal<string | null>(null);
  recipe = signal<any>(null);
  recipes = signal<any[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  moreRecipesError = signal('');

  // Gestion des commentaires
  comments = signal<CommentWithReplies[]>([]);
  isCommentsLoading = signal(true);
  commentsError = signal('');

  // Publication d'un commentaire
  isCommentSubmitting = signal(false);
  commentSubmitError = signal('');
  commentSubmitSuccess = signal('');

  // Gestion des réponses aux commentaires
  replyingToCommentId = signal<string | null>(null);
  isReplySubmitting = signal(false);
  replySubmitError = signal('');

  // Gestion de la modification des commentaires
  editingCommentId = signal<string | null>(null);
  isCommentUpdating = signal(false);
  editCommentError = signal('');
  originalCommentContent = signal('');

  // Gestion de la suppression d'un commentaire
  deletingCommentId = signal<string | null>(null);

  // Verrou commun aux opérations de publication
  isCommentActionPending = computed(() => {
     return this.isCommentSubmitting() || this.isReplySubmitting() || this.isCommentUpdating() || this.deletingCommentId() !== null;
  });

  // Vérification de la disponibilité des écritures
  isCommentWriteBlocked = computed(() => {
    return this.isCommentActionPending() || this.isCommentsLoading() || !!this.commentsError() || this.commentsRefreshRequired();
  });

  // Version du contexte de publication
  private commentFormVersion = 0;

  // Suivi de la session associée aux formulaires
  private lastCommentSessionVersion = this.authService.sessionVersionSignal();

  // Actualisation nécessaire après une opération incertaine
  commentsRefreshRequired = signal(false);

  // Informations de l'utilisateur connecté
  connectedUser = computed(() => {
    return this.authService.getConnectedUser();
  });

  isAuthReady = this.authService.isAuthReadySignal;

  // Formulaire de publication
  commentForm = this.formBuilder.nonNullable.group({
    content: [
      '',
      [
        Validators.required,
        Validators.maxLength(500),
        this.commentContentValidator
      ]
    ]
  });

  // Formulaire de réponse à un commentaire
  replyForm = this.formBuilder.nonNullable.group({
    content: [
      '',
      [
        Validators.required,
        Validators.maxLength(500),
        this.commentContentValidator
      ]
    ]
  });

  // Formulaire de modification d'un commentaire
  editCommentForm = this.formBuilder.nonNullable.group({
    content: [
      '',
      [
        Validators.required,
        Validators.maxLength(500),
        this.commentContentValidator
      ]
    ]
  });

  private commentsRefresh$ = new Subject<void>();

  readonly defaultProfileImage = '/assets/img/profil/profil.png';

  // Nombre de commentaires et de réponses non supprimés
  totalComments = computed(() => {
    return this.comments().reduce((total, comment) => {
      const mainComment = comment.isDeleted ? 0 : 1;

      const replies = comment.replies.filter(
        reply => !reply.isDeleted
      ).length;

      return total + mainComment + replies;
    }, 0);
  });


  // Exclusion de la recette actuellement consultée
  otherRecipes = computed(() => {

    return this.recipes().filter(
      recipeItem => recipeItem._id !== this.recipeID()
    );

  });

  constructor() {

    // Surveillance des changements de session
    effect(() => {
      this.authService.sessionVersionSignal();
      untracked(() => {
        this.synchronizeCommentSession();
      });
    });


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

    // Récupération des commentaires de la recette consultée
    this.activatedRoute.paramMap.pipe(
      map(params => params.get('id')),

      distinctUntilChanged(),

      switchMap(id => {

        // Réinitialisation du formulaire lors du changement de recette
        this.resetCommentForms();
        this.commentsRefreshRequired.set(false);

        this.comments.set([]);
        this.commentsError.set('');
        this.isCommentsLoading.set(true);

        if (!id) {
          this.isCommentsLoading.set(false);
          return EMPTY;
        }
        return this.commentsRefresh$.pipe(
          startWith(undefined),

          switchMap(() => {

            this.commentsError.set('');
            this.isCommentsLoading.set(true);

            return this.commentService.getCommentsByRecipe(id).pipe(

              catchError(err => {
                if (err.status === 0) {
                  this.commentsError.set(
                    'Unable to reach the server. Please check your connection.'
                  );
                } else if (err.status === 404) {
                  this.commentsError.set(
                    'Recipe not found.'
                  );
                } else if (err.status === 400) {
                  this.commentsError.set(
                    'Invalid recipe ID.'
                  );
                } else {
                  this.commentsError.set(
                    'Unable to load comments. Please try again later.'
                  );
                }

                this.isCommentsLoading.set(false);

                return EMPTY;

              })
            );
          })
        );
      }),
      takeUntilDestroyed()).subscribe({next: (res) => {
        this.comments.set(res);
        this.isCommentsLoading.set(false);

        // Les commentaires sont de nouveau synchronisés
        this.commentsRefreshRequired.set(false);

        const parentId = this.replyingToCommentId();

        if (parentId !== null) {
          const parentAvailable = res.some(comment =>
            comment._id === parentId &&
            !comment.isDeleted
          );

          if (!parentAvailable) {
            this.replyingToCommentId.set(null);
            this.replyForm.reset();
            this.replySubmitError.set('');

            this.commentSubmitError.set(
              'The parent comment is no longer available.'
            );
          }
        }
        
        // Vérification du commentaire en cours de modification
        const editingId = this.editingCommentId();

        if (editingId !== null) {

          const editedComment = this.findCommentById(editingId);

          if (!editedComment || editedComment.isDeleted || !this.isCommentOwner(editedComment)) {

            this.editingCommentId.set(null);
            this.editCommentForm.reset();
            this.originalCommentContent.set('');
            this.editCommentError.set('');

            this.commentSubmitError.set(
              'This comment is no longer available for editing.'
            );
          } else {
            // Synchronisation avec le contenu réel du serveur
            this.originalCommentContent.set(
              editedComment.content
            );
          }
        }
      }
    });

    // Récupération des autres recettes
    this.recipeService.getAllRecipe().pipe(takeUntilDestroyed()).subscribe({next: (res) => {
        this.recipes.set(res);
      },
      error: () => {
        this.moreRecipesError.set(
          'Unable to load other recipes.'
        );
      }
    });
  }

  // Réinitialisation du contexte des formulaires
  private resetCommentForms(): void {

    // Invalidation des anciennes réponses HTTP
    this.commentFormVersion++;

    // Formulaire principal
    this.commentForm.reset();
    this.commentSubmitError.set('');
    this.commentSubmitSuccess.set('');

    // Formulaire de réponse
    this.replyingToCommentId.set(null);
    this.replyForm.reset();
    this.replySubmitError.set('');

    // Formulaire de modification
    this.editingCommentId.set(null);
    this.editCommentForm.reset();
    this.editCommentError.set('');
    this.originalCommentContent.set('');

  }

  // Synchronisation des formulaires avec la session
  private synchronizeCommentSession(): void {

    const currentSessionVersion =
      this.authService.sessionVersionSignal();

    if (currentSessionVersion === this.lastCommentSessionVersion) {
      return;
    }

    this.lastCommentSessionVersion = currentSessionVersion;
    this.resetCommentForms();
  }

  // Validation du contenu d'un commentaire
  private commentContentValidator(control: AbstractControl): ValidationErrors | null {
    const content = control.value;

    if (typeof content !== 'string' || !content.trim()) {
      return { emptyComment: true };
    }
    return null;
  }

  // Harmonisation des erreurs liées aux commentaires
  private getCommentActionError(status: number, action: 'create' | 'reply' | 'update' | 'delete'): string {
    if (status === 0) {
      return 'Unable to confirm the operation. ' +
            'Please check your connection and refresh ' +
            'the comments before trying again.';
    }

    if (status === 400) {
      if (action === 'delete') {
        return 'Invalid comment ID.';
      }
      if (action === 'reply') {
        return 'Invalid reply or parent comment. ' +
              'Your reply must contain between ' +
              '1 and 500 characters.';
      }
      return 'Your comment must contain between ' +
            '1 and 500 characters.';
    }

    if (status === 401) {
      return 'Your session has expired. ' +
            'Please sign in again.';
    }

    if (status === 403) {
      if (action === 'update') {
        return 'You can only edit your own comments.';
      }

      if (action === 'delete') {
        return 'You can only delete your own comments.';
      }
      return 'You are not allowed to perform this action.';
    }
    if (status === 404) {
      if (action === 'create') {
        return 'This recipe no longer exists.';
      }
      if (action === 'reply') {
        return 'This recipe or parent comment ' +
              'is no longer available. ' +
              'Please refresh the comments.';
      }
      return 'This comment is no longer available. ' + 'Please refresh the comments.';
    }
    return 'Unable to confirm the operation. ' + 'Please refresh the comments before trying again.';
  }

  // Traitement des erreurs des opérations d'écriture
  private handleCommentActionError(status: number, action: 'create' | 'reply' | 'update' | 'delete'): void {

    // Une actualisation est nécessaire si le résultat de l'opération ou l'état des données est incertain.
    if (status !== 400 && status !== 401 && status !== 403) {
      this.commentsRefreshRequired.set(true);
    }

    const message = this.getCommentActionError(status, action);

    if (action === 'reply') {
      this.replySubmitError.set(message);
    } else if (action === 'update') {
      this.editCommentError.set(message);
    } else {
      this.commentSubmitError.set(message);
    }
  }

  // Vérification du contexte d'une opération HTTP
  private isCurrentCommentContext(formVersion: number, sessionVersion: number, token: string): boolean {
    return (formVersion === this.commentFormVersion && sessionVersion === this.authService.sessionVersionSignal() && token === this.authService.getToken());
  }

  // Réconciliation après une ancienne opération HTTP
  private reconcilePreviousCommentAction(recipeId: string): void {
    if (this.recipeID() !== recipeId) {
      return;
    }

    // Un nouveau GET est nécessaire avant toute écriture
    this.commentsRefreshRequired.set(true);

    // Relancer la récupération même si un GET
    // était déjà en cours.
    this.commentsRefresh$.next();
  }

  // Publication d'un commentaire principal
  addComment(): void {

    // Empêcher les publications simultanées
    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked()) {
      return;
    }

    this.commentSubmitError.set('');
    this.commentSubmitSuccess.set('');

    const recipeId = this.recipeID();
    const currentToken = this.authService.getToken();
    const currentFormVersion = this.commentFormVersion;
    const currentSessionVersion = this.authService.sessionVersionSignal();

    // Vérification de la session
    if (!this.isAuthReady() || !this.connectedUser() || !currentToken) {
      this.commentSubmitError.set(
        'Please sign in to leave a comment.'
      );
      return;
    }

    // Vérification de la recette consultée
    if ( !recipeId || !this.recipe() || this.recipe()._id !== recipeId || this.isLoading() || this.errorMessage()) {
      this.commentSubmitError.set(
        'This recipe is currently unavailable.'
      );
      return;
    }

    // Validation du formulaire
    if (this.commentForm.invalid) {

      this.commentForm.markAllAsTouched();

      this.commentSubmitError.set(
        'Your comment must contain between 1 and 500 characters.'
      );
      return;
    }

    // Préparation des données
    const commentData: CreateCommentData = {

      content: this.commentForm.controls.content.value.trim()

    };

    this.isCommentSubmitting.set(true);

    // Publication du commentaire
    this.commentService.addComment(recipeId, commentData).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isCommentSubmitting.set(false);

      })

    ).subscribe({
      next: () => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        // Réinitialisation après publication
        this.commentForm.reset();

        this.commentSubmitSuccess.set(
          'Comment posted successfully!'
        );

        // Actualisation des commentaires
        this.refreshComments();
      },

      error: (err) => {

        // Ne pas modifier le formulaire d'une autre recette ou d'une autre session
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        this.handleCommentActionError(
          err.status,
          'create'
        );
      }
    });
  }

  // Ouverture du formulaire de réponse
  openReplyForm(comment: CommentWithReplies): void {

    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked() || !this.isAuthReady() || !this.connectedUser() || !this.authService.getToken()) {
      return;
    }

    // Vérification du commentaire parent
    if (comment.isDeleted || comment.parentId !== null || comment.recetteId !== this.recipeID() || !this.comments().some(item => item._id === comment._id)) {
      return;
    }

    // Ne pas réinitialiser un formulaire déjà ouvert
    if (this.replyingToCommentId() === comment._id) {
      return;
    }

    // Fermer le formulaire de modification
    this.cancelEditComment();

    this.replyForm.reset();
    this.replySubmitError.set('');
    this.commentSubmitSuccess.set('');

    this.replyingToCommentId.set(comment._id);
  }

  // Annulation d'une réponse
  cancelReply(): void {
    if (this.isCommentActionPending()) {
      return;
    }

    this.replyingToCommentId.set(null);
    this.replyForm.reset();
    this.replySubmitError.set('');
  }

  // Publication d'une réponse
  addReply(): void {

    // Empêcher les publications simultanées
    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked()) {
      return;
    }

    this.replySubmitError.set('');
    this.commentSubmitSuccess.set('');
    this.commentSubmitError.set('');

    const recipeId = this.recipeID();
    const parentId = this.replyingToCommentId();
    const currentToken = this.authService.getToken();
    const currentFormVersion = this.commentFormVersion;
    const currentSessionVersion = this.authService.sessionVersionSignal();

    // Vérification de la session
    if (!this.isAuthReady() || !this.connectedUser() || !currentToken) {
      this.replySubmitError.set(
        'Please sign in to reply to a comment.'
      );
      return;
    }

    // Vérification de la recette consultée
    if (!recipeId || !this.recipe() || this.recipe()._id !== recipeId || this.isLoading() || this.errorMessage()) {
      this.replySubmitError.set(
        'This recipe is currently unavailable.'
      );
      return;
    }

    // Récupération du commentaire parent
    const parentComment = this.comments().find(comment => comment._id === parentId);

    // Vérification du commentaire parent
    if (!parentId || !parentComment || parentComment.isDeleted || parentComment.parentId !== null || parentComment.recetteId !== recipeId) {
      this.replySubmitError.set(
        'This comment is no longer available.'
      );
      return;
    }

    // Validation du formulaire
    if (this.replyForm.invalid) {
      this.replyForm.markAllAsTouched();
      this.replySubmitError.set(
        'Your reply must contain between 1 and 500 characters.'
      );
      return;
    }

    // Préparation des données
    const replyData: CreateCommentData = {
      content: this.replyForm.controls.content.value.trim(),
      parentId: parentId
    };

    this.isReplySubmitting.set(true);

    // Publication de la réponse
    this.commentService.addComment(recipeId, replyData).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isReplySubmitting.set(false);
      })

    ).subscribe({

      next: () => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        // Réinitialisation du formulaire
        this.replyForm.reset();
        this.replyingToCommentId.set(null);

        this.commentSubmitSuccess.set(
          'Reply posted successfully!'
        );

        // Actualisation des commentaires
        this.refreshComments();
      },

      error: (err) => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        this.handleCommentActionError(
          err.status,
          'reply'
        );

      }
    });
  }

  // Vérification de la propriété d'un commentaire
  isCommentOwner(comment: {userId: { _id: string } | null; isDeleted: boolean;}): boolean {
    const currentUser = this.connectedUser();

    return (this.isAuthReady() && !!currentUser && !comment.isDeleted && comment.userId !== null && comment.userId._id === currentUser._id);
  }

  // Recherche d'un commentaire principal ou d'une réponse
  private findCommentById(commentId: string): CommentData | null {
    for (const comment of this.comments()) {
      if (comment._id === commentId) {
        return comment;
      }

      const reply = comment.replies.find(
        reply => reply._id === commentId
      );

      if (reply) {
        return reply;
      }
    }
    return null;
  }

  // Ouverture du formulaire de modification
  openEditComment(commentId: string): void {

    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked() || !this.isAuthReady() || !this.authService.getToken()) {
      return;
    }

    const comment = this.findCommentById(commentId);

    // Vérification du commentaire et de son propriétaire
    if (!comment || !this.isCommentOwner(comment) || comment.recetteId !== this.recipeID()) {
      return;
    }

    // Ne pas réinitialiser un formulaire déjà ouvert
    if (this.editingCommentId() === commentId) {
      return;
    }

    // Fermer le formulaire de réponse
    this.cancelReply();

    // Réinitialisation des messages
    this.editCommentError.set('');
    this.commentSubmitError.set('');
    this.commentSubmitSuccess.set('');

    // Conservation du contenu original
    this.originalCommentContent.set(comment.content);

    // Préremplissage du formulaire
    this.editCommentForm.reset({
      content: comment.content
    });

    // Ouverture du formulaire
    this.editingCommentId.set(commentId);
  }

  // Annulation de la modification
  cancelEditComment(): void {
    if (this.isCommentActionPending()) {
      return;
    }
    this.editingCommentId.set(null);
    this.editCommentForm.reset();
    this.editCommentError.set('');
    this.originalCommentContent.set('');
  }

  // Vérification de la modification du contenu
  hasCommentChanged(): boolean {
    return (
      this.editCommentForm.controls.content.value.trim() !==
      this.originalCommentContent().trim()
    );
  }

  // Modification d'un commentaire ou d'une réponse
  updateComment(): void {

    // Empêcher les opérations simultanées
    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked()) {
      return;
    }

    this.editCommentError.set('');
    this.commentSubmitError.set('');
    this.commentSubmitSuccess.set('');

    const recipeId = this.recipeID();
    const commentId = this.editingCommentId();
    const currentToken = this.authService.getToken();
    const currentFormVersion = this.commentFormVersion;
    const currentSessionVersion = this.authService.sessionVersionSignal();

    // Vérification de la session
    if (!this.isAuthReady() || !this.connectedUser() || !currentToken) {
      this.editCommentError.set(
        'Please sign in to edit your comment.'
      );
      return;
    }

    // Vérification de la recette consultée
    if (!recipeId || !this.recipe() || this.recipe()._id !== recipeId || this.isLoading() || this.errorMessage()) {
      this.editCommentError.set(
        'This recipe is currently unavailable.'
      );
      return;
    }

    // Vérification de l'identifiant
    if (!commentId) {
      return;
    }

    // Recherche du commentaire
    const comment = this.findCommentById(commentId);

    // Vérification du commentaire
    if (!comment || comment.isDeleted || comment.recetteId !== recipeId) {
      this.editCommentError.set(
        'This comment is no longer available.'
      );
      return;
    }

    // Vérification du propriétaire
    if (!this.isCommentOwner(comment)) {
      this.editCommentError.set(
        'You can only edit your own comments.'
      );
      return;
    }

    // Validation du formulaire
    if (this.editCommentForm.invalid) {
      this.editCommentForm.markAllAsTouched();
      this.editCommentError.set(
        'Your comment must contain between 1 and 500 characters.'
      );
      return;
    }

    // Vérification de la modification
    if (!this.hasCommentChanged()) {
      return;
    }

    // Préparation des données
    const commentData: UpdateCommentData = {
      content: this.editCommentForm.controls.content.value.trim()
    };

    this.isCommentUpdating.set(true);

    // Modification du commentaire
    this.commentService.updateComment(commentId, commentData).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.isCommentUpdating.set(false);
      })
    ).subscribe({
      next: () => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        // Fermeture et réinitialisation du formulaire
        this.editingCommentId.set(null);
        this.editCommentForm.reset();
        this.originalCommentContent.set('');
        this.editCommentError.set('');

        this.commentSubmitSuccess.set(
          'Comment updated successfully!'
        );

        // Actualisation des commentaires
        this.refreshComments();
      },
      error: (err) => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        this.handleCommentActionError(
          err.status,
          'update'
        );

      }
    });
  }

  // Suppression d'un commentaire ou d'une réponse
  deleteComment(commentId: string): void {

    // Empêcher les opérations simultanées
    this.synchronizeCommentSession();

    if (this.isCommentWriteBlocked()) {
      return;
    }

    const recipeId = this.recipeID();
    const currentToken = this.authService.getToken();
    const currentFormVersion = this.commentFormVersion;
    const currentSessionVersion = this.authService.sessionVersionSignal();

    // Vérification de la session
    if (!this.isAuthReady() || !this.connectedUser() || !currentToken) {
      this.commentSubmitError.set(
        'Please sign in to delete your comment.'
      );
      return;
    }

    // Vérification de la recette consultée
    if (!recipeId || !this.recipe() || this.recipe()._id !== recipeId || this.isLoading() || this.errorMessage()) {
      this.commentSubmitError.set(
        'This recipe is currently unavailable.'
      );
      return;
    }

    // Recherche du commentaire ou de la réponse
    const comment = this.findCommentById(commentId);

    // Vérification du commentaire
    if (!comment || comment.isDeleted || comment.recetteId !== recipeId) {
      this.commentSubmitError.set(
        'This comment is no longer available.'
      );
      return;
    }

    // Vérification du propriétaire
    if (!this.isCommentOwner(comment)) {
      this.commentSubmitError.set(
        'You can only delete your own comments.'
      );
      return;
    }

    // Confirmation de la suppression
    const confirmed = window.confirm(
      'Are you sure you want to delete this comment?\n\n' +
      'This action cannot be undone. ' +
      'Existing replies will be preserved.'
    );

    if (!confirmed) {
      return;
    }

    // Réinitialisation des messages
    this.commentSubmitError.set('');
    this.commentSubmitSuccess.set('');

    // Fermeture des formulaires concernant le commentaire à supprimer
    if (this.editingCommentId() === commentId) {
      this.cancelEditComment();
    }

    if (this.replyingToCommentId() === commentId) {
      this.cancelReply();
    }

    // Activation du verrou de suppression
    this.deletingCommentId.set(commentId);

    // Suppression du commentaire
    this.commentService.deleteComment(commentId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.deletingCommentId.set(null);
      })
    ).subscribe({
      next: () => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        this.commentSubmitSuccess.set('Comment deleted successfully!');

        // Actualisation des commentaires
        this.refreshComments();
      },

      error: (err) => {

        // Vérification du contexte actuel
        if (!this.isCurrentCommentContext(currentFormVersion, currentSessionVersion, currentToken)) {
          this.reconcilePreviousCommentAction(recipeId);
          return;
        }

        this.handleCommentActionError(
          err.status,
          'delete'
        );

      }
    });
  }

  // Rechargement des commentaires | Actualisation des commentaires
  refreshComments(): void {
    if (this.isCommentsLoading()) {
      return;
    }
    this.commentsRefresh$.next();
  }

  // Gestion des images de profil indisponibles
  handleProfileImageError(event: Event): void {

    const image = event.target as HTMLImageElement;

    if (image.getAttribute('src') !== this.defaultProfileImage) {
      image.src = this.defaultProfileImage;
    }
  }
}
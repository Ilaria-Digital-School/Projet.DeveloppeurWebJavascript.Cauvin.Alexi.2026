import { Component, inject, signal, DestroyRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, switchMap, catchError, EMPTY } from 'rxjs';
import { RecipeCard } from '../recipe-card/recipe-card';
import { RecipeService } from '../../services/recipe-service';
import { RecipeDetailsData, RecipeSearchParams, RecipePagination } from '../../models/recipe.model';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';

@Component({
  selector: 'app-all-recipes',
  imports: [RecipeCard, RouterLink, FormsModule, CarouselModule],
  templateUrl: './all-recipes.html',
  styleUrl: './all-recipes.css',
})

export class AllRecipes {

  tagCarouselOptions: OwlOptions = {
  loop: false,
  autoWidth: true,
  margin: 25,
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
  
  // Injection des services
  private recipeService = inject(RecipeService);
  private destroyRef = inject(DestroyRef);

  // États de la recherche
  recipes = signal<RecipeDetailsData[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  filterError = signal('');

  // Informations de pagination
  pagination = signal<RecipePagination>({
    currentPage: 1,
    limit: 12,
    totalRecettes: 0,
    totalPages: 0
  });

  // Critères saisis dans le formulaire
  search = '';
  selectedTags: string[] = [];
  sortBy: 'date' | 'rating' = 'date';
  order: 'asc' | 'desc' = 'desc';

  // Liste des tags disponibles pour la recherche
  availableTags: string[] = [
    'Pizzas',
    'Burger',
    'Pâtes',
    'Légumes',
    'Viandes'
  ];

  // Affichage des filtres
  filtersVisible = signal(false);

  // Nombre de recettes par page
  private readonly pageSize = 12;

  // Critères réellement appliqués
  private appliedFilters: RecipeSearchParams = {
    sortBy: 'date',
    order: 'desc'
  };

  // Déclenchement des requêtes de recherche
  private searchRequests$ = new Subject<RecipeSearchParams>();

  // Initialisation du moteur de recherche
  ngOnInit(): void {

    this.searchRequests$.pipe(

      // Exécution de la dernière recherche demandée
      switchMap(params => {

        this.isLoading.set(true);
        this.errorMessage.set('');
        this.recipes.set([]);

        return this.recipeService.searchRecipes(params).pipe(
          // Gestion des erreurs de recherche
          catchError(err => {
            if (err.status === 0) {
              this.errorMessage.set(
                'Unable to reach the server. Please check your connection.'
              );
            } else if (err.status === 400) {
              this.errorMessage.set(
                'Invalid search filters. Please check your search criteria.'
              );
            } else if (err.status === 503) {
              this.errorMessage.set(
                'The search took too long. Please try again.'
              );
            } else {
              this.errorMessage.set(
                'Unable to load recipes. Please try again later.'
              );
            }
            this.isLoading.set(false);
            return EMPTY;
          })
        );
      }),

      // Nettoyage lors de la destruction du composant
      takeUntilDestroyed(this.destroyRef)).subscribe(res => {

        // Récupération des recettes
        this.recipes.set(res.recettes);

        // Récupération de la pagination
        this.pagination.set(res.pagination);

        // Fin du chargement
        this.isLoading.set(false);
    });

    // Chargement initial des recettes
    this.loadRecipes(1);
  }

  // Chargement des recettes selon les filtres appliqués
  private loadRecipes(page: number): void {

    const params: RecipeSearchParams = {
      ...this.appliedFilters,
      page: page,
      limit: this.pageSize
    };

    this.searchRequests$.next(params);
  }

  // Affichage ou masquage du panneau de filtres
  toggleFilters(): void {
    this.filtersVisible.update(visible => !visible);
  }

  // Navigation vers la page précédente
  previousPage(): void {

    const currentPage = this.pagination().currentPage;

    if (this.isLoading() || currentPage <= 1) {
      return;
    }

    this.loadRecipes(currentPage - 1);

  }

  // Navigation vers la page suivante
  nextPage(): void {

    const { currentPage, totalPages } = this.pagination();

    if (this.isLoading() || currentPage >= totalPages) {
      return;
    }

    this.loadRecipes(currentPage + 1);

  }

  // Application des critères de recherche
  applyFilters(): void {

    this.filterError.set('');

    // Nettoyage du texte recherché
    const search = this.search.trim();

    // Vérification de la longueur de la recherche
    if (search.length > 100) {
      this.filterError.set(
        'The search must not exceed 100 characters.'
      );
      return;
    }

    // Vérification des tags sélectionnés
    if (this.selectedTags.length > 10 || this.selectedTags.join(',').length > 500 || this.selectedTags.some(tag => tag.length > 50)) {
      this.filterError.set(
        'Invalid tag selection.'
      );
      return;
    }

    // Enregistrement des filtres validés
    this.appliedFilters = {
      search: search,
      tags: [...this.selectedTags],
      sortBy: this.sortBy,
      order: this.order
    };

    // Nouvelle recherche depuis la première page
    this.loadRecipes(1);

  }

  
  // Sélection ou désélection d'un tag
  toggleTag(tag: string): void {

    this.filterError.set('');

    // Désélection d'un tag déjà sélectionné
    if (this.selectedTags.includes(tag)) {
      this.selectedTags = this.selectedTags.filter(
        selectedTag => selectedTag !== tag
      );
    } else {

      // Vérification du nombre maximal de tags
      if (this.selectedTags.length >= 10) {
        this.filterError.set(
          'You can select up to 10 tags.'
        );
        return;
      }

      // Ajout du tag à la sélection
      this.selectedTags = [
        ...this.selectedTags,
        tag
      ];
    }

    // Actualisation des résultats
    this.applyFilters();
  }

}
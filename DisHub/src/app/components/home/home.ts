import { Component, inject, signal } from '@angular/core';
import { RecipeCard } from '../recipe-card/recipe-card';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { RecipeService } from '../../services/recipe-service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RecipeCard, CarouselModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {

    carouselOptions: OwlOptions = {
      loop: false,
      margin: 20,
      dots: true,
      mouseDrag: true,
      touchDrag: true,
      pullDrag: true,

      responsive: {
        0: {
          items: 1
        },
        600: {
          items: 2
        },
        1000: {
          items: 4
        }
      }
    };

    private recipeService = inject(RecipeService);

    recipes = signal<any[]>([]);
    errorMessage = signal<string>('');

    ngOnInit() {
      this.recipeService.getAllRecipe().subscribe({
        next: (res) => {
          this.recipes.set(res);
        },
        error: (err) => {
          console.error(err);
          this.errorMessage.set(
            "Erreur lors de la récupération des recettes"
          );
        }
      });

  }
}

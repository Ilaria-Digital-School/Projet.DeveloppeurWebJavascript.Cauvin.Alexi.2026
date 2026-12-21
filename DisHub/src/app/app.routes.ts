import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { Contact } from './components/contact/contact';
import { Authentification } from './components/authentification/authentification';
import { AllRecipes } from './components/all-recipes/all-recipes';
import { Account } from './components/account/account';
import { RecipeDetails } from './components/recipe-details/recipe-details';
import { CreateRecipe } from './components/create-recipe/create-recipe';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [

  { path: '', component: Home },
  { path: 'Authentificiation', component: Authentification, data: { hideLayout: true } },
  { path: 'Allrecipes', component: AllRecipes },
  { path: 'Account', component: Account, canActivate: [authGuard] },
  { path: 'RecipeDetails/:id', component: RecipeDetails },
  { path: 'createRecipe', component: CreateRecipe, canActivate: [authGuard] },
  { path: 'editRecipe/:id', component: CreateRecipe, canActivate: [authGuard] },
  { path: 'contact', component: Contact },

];
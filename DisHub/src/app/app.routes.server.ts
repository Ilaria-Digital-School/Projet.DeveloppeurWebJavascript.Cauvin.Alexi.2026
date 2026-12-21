import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [

  { path: 'Account', renderMode: RenderMode.Client },
  { path: 'createRecipe', renderMode: RenderMode.Client },
  { path: 'editRecipe/:id', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server }

];
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth-service';
import { environment } from '../../environnements/environnement';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  // Vérification de la destination de la requête
  const isApiRequest =
    req.url === environment.apiUrl ||
    req.url.startsWith(environment.apiUrl + '/');

  if (!isApiRequest) {
    return next(req);
  }

  // Exclusion des routes d'inscription et de connexion
  if (
    req.url === environment.apiUrl + '/auth/login' ||
    req.url === environment.apiUrl + '/auth/signup'
  ) {
    return next(req);
  }

  const authService = inject(AuthService);

  // Récupération du JWT
  const token = authService.getToken();

  // Si aucun utilisateur n'est connecté
  if (!token) {
    return next(req);
  }

  // Ajout du JWT dans le header HTTP
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  // Transmission et gestion des erreurs
  return next(authReq).pipe(

    catchError((err: HttpErrorResponse) => {

      // JWT invalide ou expiré
      if ( err.status === 401 && authService.getToken() === token ) {
        authService.handleInvalidSession();
      }
      
      // Transmission de l'erreur au composant
      return throwError(() => err);

    })

  );

};
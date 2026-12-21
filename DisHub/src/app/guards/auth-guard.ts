import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';

import { AuthService } from '../services/auth-service';

export const authGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  // Redirection vers la connexion
  const signinUrl = router.createUrlTree(
    ['/Authentificiation'],
    {
      queryParams: { mode: 'signin' }
    }
  );

  // Protection contre une exécution côté serveur
  if (!isPlatformBrowser(platformId)) {
    return signinUrl;
  }

  // Initialisation de la session si nécessaire
  authService.initializeSession();

  // Si la session est déjà initialisée
  if (authService.isAuthReady()) {

    return authService.isConnected()
      ? true
      : signinUrl;

  }

  // Attendre la fin de l'initialisation
  return toObservable(authService.isAuthReadySignal).pipe(filter(ready => ready), take(1), map(() => {
      return authService.isConnected() ? true : signinUrl;
    })
  );

};
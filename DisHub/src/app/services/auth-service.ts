import { Router } from '@angular/router';
import { Injectable, inject, signal, afterNextRender, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from './user-service';
import { UserProfile } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

  private platformId = inject(PLATFORM_ID);
  private userService = inject(UserService);
  private router = inject(Router);
  private connectedUser = signal<any>(null);
  private authReady = signal(false);

  // Version de la session utilisateur
  private sessionVersion = signal(0);
  readonly sessionVersionSignal = this.sessionVersion.asReadonly();

  private authInitializing = false;
  readonly isAuthReadySignal = this.authReady.asReadonly();

  constructor() {

    afterNextRender(() => {
      this.initializeSession();
    });

  }

  // Enregistrement de la connexion
  setConnectedUser(user: any, token: string) {

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('token', token);
      this.connectedUser.set(user);
      this.authReady.set(true);
      this.sessionVersion.update(version => version + 1);
    }

  }

  // Récupération du JWT
  getToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      return sessionStorage.getItem('token');
    }
    return null;
  }

  // Récupération de l'utilisateur connecté
  getConnectedUser() {
    return this.connectedUser();
  }

  // Actualisation des informations de l'utilisateur connecté
  updateConnectedUser(user: UserProfile): void {

    const currentUser = this.connectedUser();

    // Vérification de l'utilisateur actuellement connecté
    if (!currentUser || currentUser._id !== user._id) {
      return;
    }

    // Actualisation des informations utilisateur
    this.connectedUser.set({
      ...currentUser,
      ...user
    });
  }

  // Vérification du rôle
  isAdmin(): boolean {
    return this.getConnectedUser()?.userRole === 'admin';
  }

  // Vérification de l'état de connexion
  isConnected(): boolean {
    return this.getConnectedUser() !== null;
  }

  // Vérification de la fin de l'initialisation
  isAuthReady(): boolean {
    return this.authReady();
  }

  // Initialisation unique de la session
  initializeSession(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.authReady() || this.authInitializing) {
      return;
    }

    this.authInitializing = true;
    this.restoreSession();
  }


  // Restauration de la session après actualisation
  private restoreSession(): void {

    const token = this.getToken();

    if (!token) {
      this.authInitializing = false;
      this.authReady.set(true);
      return;
    }

    this.userService.getMyProfil().subscribe({
      next: (user) => {
        this.authInitializing = false;

        // Vérification de la session actuelle
        if (this.getToken() !== token) {
          return;
        }

        this.connectedUser.set(user);
        this.authReady.set(true);
        this.sessionVersion.update(version => version + 1);
      },

      error: (err) => {
        this.authInitializing = false;

        // Ignorer les erreurs d'une ancienne session
        if (this.getToken() !== token) {
          return;
        }
        if (err.status === 401) {
          this.logout();
          return;
        }

        // Conserver le JWT en cas d'erreur réseau
        this.connectedUser.set(null);
        this.authReady.set(true);
      }
    });
  }

  // Gestion d'une session invalide ou expirée
  handleInvalidSession(): void {
    this.logout();

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Récupération de la route actuelle
    const currentPath = this.router.url.split(/[?#]/)[0];

    // Routes réservées aux utilisateurs connectés
    const privateRoutes = [
      '/Account',
      '/createRecipe',
      '/editRecipe'
    ];

    const isPrivateRoute = privateRoutes.some(route =>
      currentPath === route ||
      currentPath.startsWith(route + '/')
    );

    // Redirection uniquement depuis une page privée
    if (isPrivateRoute) {

      this.router.navigate(['/Authentificiation'], {
        queryParams: { mode: 'signin' }
      });
    }
  }

  // Déconnexion
  logout() {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem('token');
    }

    this.connectedUser.set(null);
    this.authReady.set(true);
    this.sessionVersion.update(version => version + 1);
  }

}
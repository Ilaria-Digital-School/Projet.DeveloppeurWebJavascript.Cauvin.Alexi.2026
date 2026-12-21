import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environnements/environnement';

@Injectable({
  providedIn: 'root',
})
export class UserService {

  // Adresses de notre API REST
  userURL: string = environment.apiUrl + '/users';
  authURL: string = environment.apiUrl + '/auth';
  adminURL: string = environment.apiUrl + '/admin';

  // Injection de HttpClient
  private httpClient = inject(HttpClient);

  // Récupération des utilisateurs (administrateur)
  getAllUsers() {
    return this.httpClient.get(this.adminURL + '/users');
  }

  // Inscription
  addUser(userObj: any) {
    return this.httpClient.post(
      this.authURL + '/signup',
      userObj
    );
  }

  // Connexion
  login(loginData: { email: string, pwd: string }): Observable<any> {
    return this.httpClient.post(
      this.authURL + '/login',
      loginData
    );
  }

  // Récupération de mon profil
  getMyProfil() {
    return this.httpClient.get(this.userURL + '/me');
  }

  // Modification de mon profil
  updateUser(userObj: any) {
    return this.httpClient.put(
      this.userURL + '/me',
      userObj
    );
  }

  // Modification de mon mot de passe
  updatePassword(passwordData: any) {
    return this.httpClient.put(
      this.userURL + '/me/pwd',
      passwordData
    );
  }

  // Récupération d'un profil public
  getUserProfile(id: string) {
    return this.httpClient.get(this.userURL + '/' + id);
  }

  // Récupération de mes recettes
  getMyRecipes() {
    return this.httpClient.get(this.userURL + '/me/recipes');
  }

}
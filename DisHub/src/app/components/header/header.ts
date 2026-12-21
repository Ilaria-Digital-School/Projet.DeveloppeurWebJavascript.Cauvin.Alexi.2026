import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {

  menuOuvert = false;

  private authService = inject(AuthService);
  private router = inject(Router);

  toggleMenu(): void {
    this.menuOuvert = !this.menuOuvert;
  }

  fermerMenu(): void {
    this.menuOuvert = false;
  }

  getConnectedUser() {
    return this.authService.getConnectedUser();
  }

  logoutUser() {
    this.authService.logout();
    this.fermerMenu();
    this.router.navigate(['/']);
  }

}
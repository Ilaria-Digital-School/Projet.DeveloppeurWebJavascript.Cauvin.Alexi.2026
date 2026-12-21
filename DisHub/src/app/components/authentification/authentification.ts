import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Signup } from '../signup/signup';
import { Signin } from '../signin/signin';

@Component({
  selector: 'app-authentification',
  imports: [Signup, Signin],
  templateUrl: './authentification.html',
  styleUrl: './authentification.css',
})
export class Authentification {

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  inscriptionActive = signal(false);

  ngOnInit(): void {

    this.route.queryParamMap.subscribe((params) => {

      this.inscriptionActive.set(
        params.get('mode') === 'signup'
      );

    });

  }

  afficherInscription(): void {

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: 'signup' }
    });

  }

  afficherConnexion(): void {

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: 'signin' }
    });

  }

}
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../services/user-service';
import { AuthService } from '../../services/auth-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-signin',
  imports: [ReactiveFormsModule],
  templateUrl: './signin.html',
  styleUrl: './signin.css',
})
export class Signin {

  signinForm!: FormGroup;

  errorMessage = signal('');
  isSubmitting = signal(false);

  private formBuilder = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);

  ngOnInit(): void {

    this.signinForm = this.formBuilder.group({

      email: ['', [
        Validators.required,
        Validators.email
      ]],

      pwd: ['', [
        Validators.required
      ]]

    });

  }

  // Connexion utilisateur
  signin(): void {

    if (this.isSubmitting()) {
      return;
    }

    this.errorMessage.set('');

    // Vérification du formulaire
    if (this.signinForm.invalid) {
      this.signinForm.markAllAsTouched();
      return;
    }

    const formValue = this.signinForm.value;

    // Identifiants attendus par notre API
    const loginData = {
      email: formValue.email.trim().toLowerCase(),
      pwd: formValue.pwd
    };

    this.isSubmitting.set(true);

    this.userService.login(loginData).subscribe({

      next: (res) => {

        // Informations de l'utilisateur connecté
        const user = {
          _id: res.userId,
          userName: res.userName,
          email: res.email,
          userRole: res.userRole
        };

        // Enregistrement de la connexion
        this.authService.setConnectedUser(
          user,
          res.token
        );

        this.isSubmitting.set(false);
        this.signinForm.reset();

        // Redirection vers l'accueil
        this.router.navigate(['/']);

      },

      error: (err) => {

        this.isSubmitting.set(false);

        this.errorMessage.set(
          err.error?.message ||
          "Erreur lors de la connexion."
        );

      }

    });

  }

}
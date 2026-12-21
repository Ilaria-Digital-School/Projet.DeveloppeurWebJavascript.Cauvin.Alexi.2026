import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { UserService } from '../../services/user-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {

  signupForm!: FormGroup;

  errorMessage = signal('');
  successMessage = signal('');
  isSubmitting = signal(false);

  private formBuilder = inject(FormBuilder);
  private userService = inject(UserService);
  private router = inject(Router);

  ngOnInit(): void {

    this.signupForm = this.formBuilder.group({

      userName: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]],

      email: ['', [
        Validators.required,
        Validators.email,
        Validators.maxLength(254)
      ]],

      pwd: ['', [
        Validators.required,
        Validators.minLength(8)
      ]],

      confirmMdp: ['', [
        Validators.required
      ]],

    }, {
      validators: this.passwordMatchValidator
    });

  }

  // Vérification de la confirmation du mot de passe
  passwordMatchValidator(control: AbstractControl) {

    const pwd = control.get('pwd')?.value;
    const confirmMdp = control.get('confirmMdp')?.value;

    if (pwd !== confirmMdp) {
      return { passwordMissmatch: true };
    }

    return null;

  }

  // Inscription
  signup(): void {

    this.errorMessage.set('');
    this.successMessage.set('');

    // Vérification du formulaire
    if (this.signupForm.invalid || this.isSubmitting()) {
      this.signupForm.markAllAsTouched();
      return;
    }

    const formValue = this.signupForm.value;

    // Données attendues par notre API
    const userFinal = {
      userName: formValue.userName.trim(),
      email: formValue.email.trim().toLowerCase(),
      pwd: formValue.pwd
    };

    // Début de la requête
    this.isSubmitting.set(true);

    this.userService.addUser(userFinal).subscribe({

      next: () => {

        this.isSubmitting.set(false);
        this.signupForm.reset();

        this.successMessage.set(
          'Compte créé avec succès !'
        );

      },

      error: (err) => {

        this.isSubmitting.set(false);

        this.errorMessage.set(
          err.error?.message ||
          "Erreur lors de la création du compte."
        );

      }

    });

  }

  // Navigation vers le formulaire de connexion
  afficherConnexion(): void {

    this.successMessage.set('');

    this.router.navigate(['/Authentificiation'], {
      queryParams: { mode: 'signin' }
    });

  }

}
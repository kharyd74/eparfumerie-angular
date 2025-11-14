import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class Login {
  email = '';
  password = '';
  passwordConfirmation = '';
  name = '';
  loading = false;
  error = '';
  isRegister = false;
  registerSuccess = false;

  constructor(private api: ApiService, private router: Router) {}

  login() {
    this.loading = true;
    this.error = '';
    
    this.api.login({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        console.log('Login response:', res);
        
        // ✅ LIGNE MODIFIÉE - Ajout du rôle admin
        this.api.setAuthState(res.token, { 
          ...res.user, 
          role: 'admin' 
        });
        
        this.loading = false;
        this.router.navigate(['/admin/accueil']);
      },
      error: (err) => {
        this.error = err.message || 'Identifiants invalides';
        this.loading = false;
      }
    });
  }

  register() {
    if (this.password !== this.passwordConfirmation) {
      this.error = 'Les mots de passe ne correspondent pas';
      return;
    }

    this.loading = true;
    this.error = '';

    this.api.register({ 
      name: this.name, 
      email: this.email, 
      password: this.password,
      password_confirmation: this.passwordConfirmation 
    }).subscribe({
      next: () => {
        this.loading = false;
        this.registerSuccess = true;
        setTimeout(() => {
          this.isRegister = false;
          this.registerSuccess = false;
          this.resetForm();
        }, 2000);
      },
      error: (err) => {
        this.error = err.message || "Erreur lors de l'inscription";
        this.loading = false;
      }
    });
  }

  switchMode() {
    this.isRegister = !this.isRegister;
    this.error = '';
    this.registerSuccess = false;
    this.resetForm();
  }

  private resetForm() {
    this.name = '';
    this.email = '';
    this.password = '';
    this.passwordConfirmation = '';
  }
}
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profil.html',
  styleUrls: ['./profil.scss']
})
export class Profil implements OnInit {
  user: any = null;
  editing = false;
  loading = false;
  success = '';
  error = '';
  token: string | null = null;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.token = localStorage.getItem('token');
    if (this.token) {
      this.loadProfile();
    }
  }

  loadProfile(): void {
    this.api.getProfile().subscribe({
      next: (res) => {
        this.user = res;
      },
      error: () => {
        this.error = "Impossible de charger le profil utilisateur.";
      }
    });
  }

  toggleEdit(): void {
    this.editing = !this.editing;
    this.success = '';
    this.error = '';
  }

  save(): void {
    if (!this.token || !this.user) return;

    this.loading = true;
    this.api.updateUser(this.user.id, this.user, this.token).subscribe({
      next: () => {
        this.success = "Profil mis à jour avec succès.";
        this.loading = false;
        this.editing = false;
      },
      error: (err: HttpErrorResponse) => {
        this.error = err.error?.message || "Une erreur est survenue.";
        this.loading = false;
      }
    });
  }
}

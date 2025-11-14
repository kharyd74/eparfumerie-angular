import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-gestion-utilisateurs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-utilisateurs.html',
  styleUrls: ['./gestion-utilisateurs.scss']
})
export class GestionUtilisateurs implements OnInit {
  utilisateurs: any[] = [];
  selectedUser: any = null;
  token: string | null = '';
  loading = false;
  error = '';
  success = '';

  filters = {
    nom: '',
    email: '',
    role: ''
  };

  newUser = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    role: ''
  };

  adding = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.token = localStorage.getItem('token');
    this.fetchUsers();
  }

  fetchUsers(): void {
    if (!this.token) return;
    this.loading = true;
    this.api.getUsers(this.token).subscribe({
      next: (res: any[]) => {
        this.utilisateurs = res;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Erreur lors du chargement';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.utilisateurs = this.utilisateurs.filter(user => {
      const matchNom = !this.filters.nom || user.name?.toLowerCase().includes(this.filters.nom.toLowerCase());
      const matchEmail = !this.filters.email || user.email?.toLowerCase().includes(this.filters.email.toLowerCase());
      const matchRole = !this.filters.role || user.role === this.filters.role;
      return matchNom && matchEmail && matchRole;
    });
  }

  selectUser(user: any): void {
    this.selectedUser = { ...user };
    this.success = '';
    this.error = '';
  }

  updateUser(): void {
    if (!this.token || !this.selectedUser) return;
    this.loading = true;
    this.api.updateUser(this.selectedUser.id, this.selectedUser, this.token).subscribe({
      next: () => {
        this.success = 'Utilisateur mis à jour avec succès.';
        this.selectedUser = null;
        this.loading = false;
        this.fetchUsers();
      },
      error: (err) => {
        this.error = err.error?.message || 'Erreur lors de la mise à jour';
        this.loading = false;
      }
    });
  }

  deleteUser(id: number): void {
    if (!this.token || !confirm('Confirmer la suppression ?')) return;
    this.loading = true;
    this.api.deleteUser(id, this.token).subscribe({
      next: () => {
        this.success = 'Utilisateur supprimé.';
        this.loading = false;
        this.fetchUsers();
      },
      error: (err) => {
        this.error = err.error?.message || 'Erreur lors de la suppression';
        this.loading = false;
      }
    });
  }

  cancel(): void {
    this.selectedUser = null;
  }

  addUser(): void {
    this.error = '';
    this.success = '';
    if (!this.token) return;

    // Validation minimale
    if (!this.newUser.name || !this.newUser.email || !this.newUser.password || !this.newUser.password_confirmation) {
      this.error = 'Veuillez remplir tous les champs du formulaire.';
      return;
    }
    if (this.newUser.password !== this.newUser.password_confirmation) {
      this.error = 'Les mots de passe ne correspondent pas.';
      return;
    }

    this.adding = true;
    this.api.register({
      name: this.newUser.name,
      email: this.newUser.email,
      password: this.newUser.password,
      password_confirmation: this.newUser.password_confirmation
      // role: this.newUser.role  // ajouter si géré par l'API
    }).subscribe({
      next: () => {
        this.success = 'Utilisateur ajouté avec succès.';
        this.newUser = { name: '', email: '', password: '', password_confirmation: '', role: '' };
        this.adding = false;
        this.fetchUsers();
      },
      error: (err) => {
        this.error = err.error?.message || 'Erreur lors de l\'ajout';
        this.adding = false;
      }
    });
  }
}

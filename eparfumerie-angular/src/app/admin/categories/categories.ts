import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.scss'
})
export class Categories {
  categories: any[] = [];
  newCategory = '';
  editCategoryId: number|null = null;
  editCategoryLibelle = '';
  // À remplacer par le vrai token après l'authentification
  token = '';
  loading = false;
  error = '';

  constructor(private api: ApiService) {
    this.loadCategories();
  }

  loadCategories() {
    this.loading = true;
    this.api.getCategories().subscribe({
      next: (data) => { this.categories = data; this.loading = false; },
      error: (err) => { this.error = 'Erreur de chargement'; this.loading = false; }
    });
  }

  addCategory() {
    if (!this.newCategory.trim()) return;
    this.api.createCategory({ libelle: this.newCategory }, this.token).subscribe({
      next: () => { this.newCategory = ''; this.loadCategories(); },
      error: () => { this.error = 'Erreur lors de l\'ajout'; }
    });
  }

  startEdit(cat: any) {
    this.editCategoryId = cat.id;
    this.editCategoryLibelle = cat.libelle;
  }

  updateCategory() {
    if (!this.editCategoryLibelle.trim() || this.editCategoryId === null) return;
    this.api.updateCategory(this.editCategoryId, { libelle: this.editCategoryLibelle }, this.token).subscribe({
      next: () => { this.editCategoryId = null; this.editCategoryLibelle = ''; this.loadCategories(); },
      error: () => { this.error = 'Erreur lors de la modification'; }
    });
  }

  deleteCategory(id: number) {
    if (!confirm('Supprimer cette catégorie ?')) return;
    this.api.deleteCategory(id, this.token).subscribe({
      next: () => this.loadCategories(),
      error: () => { this.error = 'Erreur lors de la suppression'; }
    });
  }

  cancelEdit() {
    this.editCategoryId = null;
    this.editCategoryLibelle = '';
  }
}

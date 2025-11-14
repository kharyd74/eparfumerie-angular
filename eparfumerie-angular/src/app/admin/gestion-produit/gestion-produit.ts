import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-gestion-produit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-produit.html',
  styleUrls: ['./gestion-produit.scss']
})
export class GestionProduit {
  produits: any[] = [];
  filteredProduits: any[] = [];
  categories: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  selectedCategory = '';
  newProduit: any = {
    nom: '',
    description: '',
    prix: '',
    quantite_stock: '',
    image: null,
    categorie_id: ''
  };
  editId: number | null = null;
  editProduit: any = {};
  token = '';

  constructor(private api: ApiService) {
    this.loadProduits();
    this.loadCategories();
  }

  loadProduits() {
    this.loading = true;
    this.api.getProducts().subscribe({
      next: (data) => {
        this.produits = data;
        this.filteredProduits = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erreur de chargement des produits';
        this.loading = false;
      }
    });
  }

  loadCategories() {
    this.api.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: () => {
        this.error = 'Erreur de chargement des catégories';
      }
    });
  }

  filterProduits() {
    this.filteredProduits = this.produits.filter(produit => {
      const matchesSearch = produit.nom.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesCategory = this.selectedCategory ? produit.category?.id === +this.selectedCategory : true;
      return matchesSearch && matchesCategory;
    });
  }

  onFileChange(event: any) {
    const file = event.target.files[0];
    if (file) this.newProduit.image = file;
  }

  addProduit() {
    if (!this.newProduit.nom || !this.newProduit.prix || !this.newProduit.categorie_id) {
      this.error = 'Veuillez remplir tous les champs obligatoires';
      return;
    }
    const formData = new FormData();
    Object.keys(this.newProduit).forEach(key => {
      if (this.newProduit[key]) formData.append(key, this.newProduit[key]);
    });
    this.api.createProduct(formData, this.token).subscribe({
      next: () => {
        this.resetNewProduit();
        this.loadProduits();
        this.error = '';
      },
      error: () => {
        this.error = 'Erreur lors de l\'ajout du produit';
      }
    });
  }

  resetNewProduit() {
    this.newProduit = { nom: '', description: '', prix: '', quantite_stock: '', image: null, categorie_id: '' };
  }

  startEdit(prod: any) {
    this.editId = prod.id;
    this.editProduit = { ...prod, categorie_id: prod.category?.id };
  }

  onEditFileChange(event: any) {
    const file = event.target.files[0];
    if (file) this.editProduit.image = file;
  }

  updateProduit() {
    if (!this.editProduit.nom || !this.editProduit.prix || !this.editProduit.categorie_id) {
      this.error = 'Veuillez remplir tous les champs obligatoires';
      return;
    }
    const formData = new FormData();
    Object.keys(this.editProduit).forEach(key => {
      if (this.editProduit[key]) formData.append(key, this.editProduit[key]);
    });
    this.api.updateProduct(this.editId!, formData, this.token).subscribe({
      next: () => {
        this.editId = null;
        this.editProduit = {};
        this.loadProduits();
        this.error = '';
      },
      error: () => {
        this.error = 'Erreur lors de la modification du produit';
      }
    });
  }

  cancelEdit() {
    this.editId = null;
    this.editProduit = {};
    this.error = '';
  }

  deleteProduit(id: number) {
    if (!confirm('Voulez-vous vraiment supprimer ce produit ?')) return;
    this.api.deleteProduct(id, this.token).subscribe({
      next: () => {
        this.loadProduits();
        this.error = '';
      },
      error: () => {
        this.error = 'Erreur lors de la suppression du produit';
      }
    });
  }

  getImageUrl(image: string): string {
    if (!image) return 'https://via.placeholder.com/60x60';
    return `http://localhost:8000/storage/${image}`;
  }

  exportToExcel() {
    const worksheet = XLSX.utils.json_to_sheet(this.filteredProduits.map(p => ({
      Nom: p.nom,
      Catégorie: p.category?.libelle || '-',
      Prix: `${p.prix} XOF`,
      Stock: p.quantite_stock
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Produits');
    XLSX.writeFile(workbook, 'produits.xlsx');
  }

  exportToPDF() {
    const doc = new jsPDF();
    doc.text('Liste des Produits', 20, 10);
    autoTable(doc, {
      head: [['Nom', 'Catégorie', 'Prix', 'Stock']],
      body: this.filteredProduits.map(p => [
        p.nom,
        p.category?.libelle || '-',
        `${p.prix} XOF`,
        p.quantite_stock
      ]),
      startY: 20,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
    doc.save('produits.pdf');
  }
}
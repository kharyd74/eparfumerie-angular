import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-gestion-factures',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-factures.html',
  styleUrls: ['./gestion-factures.scss']
})
export class GestionFactures implements OnInit {
  factures: any[] = [];
  filteredFactures: any[] = [];
  selectedFacture: any = null;
  newFacture: any = {
    commande_id: '',
    date: '',
    montant: '',
    statut: 'en_attente'
  };

  token: string | null = '';
  loading = false;
  error = '';
  success = '';
  adding = false;

  mode: 'list' | 'create' | 'edit' = 'list';

  filters = {
    commandeId: '',
    statut: ''
  };

  @ViewChild('tableFactures') tableFactures!: ElementRef;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.token = localStorage.getItem('token');
    if (!this.token) {
      this.error = 'Vous devez être connecté pour accéder aux factures.';
      return;
    }

    this.fetchFactures();
  }

  fetchFactures(): void {
    if (!this.token) return;

    this.loading = true;
    this.api.getFacturesWithDetails(this.token).subscribe({
      next: (data: any[]) => {
        this.factures = data;
        this.applyFilters();
        this.loading = false;
      },
      error: err => {
        this.error = err.error?.message || 'Erreur lors du chargement des factures.';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredFactures = this.factures.filter(f => {
      const matchCommande = !this.filters.commandeId || f.commande_id.toString().includes(this.filters.commandeId);
      const matchStatut = !this.filters.statut || f.statut === this.filters.statut;
      return matchCommande && matchStatut;
    });
  }

  startCreate(): void {
    this.mode = 'create';
    this.newFacture = {
      commande_id: '',
      date: '',
      montant: '',
      statut: 'en_attente'
    };
    this.error = '';
    this.success = '';
  }

  selectFacture(facture: any): void {
    this.selectedFacture = { ...facture };
    this.mode = 'edit';
    this.error = '';
    this.success = '';
  }

  cancel(): void {
    this.mode = 'list';
    this.selectedFacture = null;
    this.error = '';
    this.success = '';
  }

  createFacture(): void {
    if (!this.token) return;

    this.adding = true;
    this.api.createFacture(this.newFacture, this.token).subscribe({
      next: () => {
        this.success = 'Facture créée avec succès.';
        this.cancel();
        this.fetchFactures();
      },
      error: err => {
        this.error = err.error?.message || 'Erreur lors de la création.';
        this.adding = false;
      }
    });
  }

  updateFacture(): void {
    if (!this.token || !this.selectedFacture) return;

    this.loading = true;
    this.api.updateFacture(this.selectedFacture.id, this.selectedFacture, this.token).subscribe({
      next: () => {
        this.success = 'Facture mise à jour avec succès.';
        this.cancel();
        this.fetchFactures();
      },
      error: err => {
        this.error = err.error?.message || 'Erreur lors de la mise à jour.';
        this.loading = false;
      }
    });
  }

  deleteFacture(id: number): void {
    if (!this.token) return;

    if (!confirm('Supprimer cette facture ?')) return;

    this.loading = true;
    this.api.deleteFacture(id, this.token).subscribe({
      next: () => {
        this.success = 'Facture supprimée.';
        this.fetchFactures();
      },
      error: err => {
        this.error = err.error?.message || 'Erreur lors de la suppression.';
        this.loading = false;
      }
    });
  }

  printFacture(f: any): void {
    const content = this.generateFactureHtml(f);
    const popup = window.open('', '_blank', 'width=800,height=600');
    if (popup) {
      popup.document.write(content);
      popup.document.close();
      popup.print();
    }
  }

  generateFactureHtml(f: any): string {
    const lignes = f.commande?.ligne_commandes?.map((l: any) => `
      <tr>
        <td>${l.product.nom}</td>
        <td>${l.quantite}</td>
        <td>${l.prix_unitaire} €</td>
        <td>${(l.quantite * +l.prix_unitaire).toFixed(2)} €</td>
      </tr>`).join('') || '';

    return `
      <html>
        <head>
          <title>Facture #${f.id}</title>
          <style>
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #000; padding: 8px; }
          </style>
        </head>
        <body>
          <h2>Facture #${f.id}</h2>
          <p>Date : ${new Date(f.date || f.created_at).toLocaleDateString()}</p>
          <p>Commande ID : ${f.commande_id}</p>
          <table>
            <thead>
              <tr><th>Produit</th><th>Quantité</th><th>Prix unitaire</th><th>Total</th></tr>
            </thead>
            <tbody>${lignes}</tbody>
          </table>
          <h3>Total : ${f.montant} €</h3>
        </body>
      </html>`;
  }

  exportToPDF(): void {
    const el = this.tableFactures?.nativeElement;
    if (!el) return;

    html2canvas(el).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = (canvas.height * width) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, width, height);
      pdf.save('factures.pdf');
    });
  }

  exportToExcel(): void {
    const data = this.filteredFactures.map(f => ({
      ID: f.id,
      Commande: f.commande_id,
      Date: f.date || f.created_at,
      Montant: f.montant,
      Statut: f.statut
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Factures');

    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([buffer], { type: 'application/octet-stream' });

    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'factures.xlsx';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(url);
  }
}

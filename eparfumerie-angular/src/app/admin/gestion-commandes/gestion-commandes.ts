import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ApiService } from '../../services/api';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

@Component({
  selector: 'app-gestion-commandes',
  templateUrl: './gestion-commandes.html',
  styleUrls: ['./gestion-commandes.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe]
})
export class GestionCommandes implements OnInit {
  commandes: any[] = [];
  filteredCommandes: any[] = [];
  users: any[] = [];

  newCommande: any = {};
  selectedCommande: any = null;
  expandedCommandeId: number | null = null;

  token: string | null = null;

  loading: boolean = false;
  error: string = '';
  success: string = '';

  validationErrors: string[] = [];

  mode: 'list' | 'create' | 'edit' = 'list';

  filters = {
    client: '',
    date: '',
    statut: ''
  };

  constructor(private api: ApiService) { }

  ngOnInit(): void {
    this.token = localStorage.getItem('token');
    if (this.token) {
      this.loadCommandes();
    }
  }

  loadCommandes(): void {
    if (!this.token) return;

    this.loading = true;

    this.api.getCommandes(this.token).subscribe({
      next: (res: any[]) => {
        this.commandes = res;
        this.filteredCommandes = res;
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.error = `Impossible de charger les commandes : ${this.extractErrorMessage(err)}`;
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredCommandes = this.commandes.filter(cmd => {
      const matchClient = !this.filters.client || (cmd.user?.name || cmd.client || '').toLowerCase().includes(this.filters.client.toLowerCase());
      const matchDate = !this.filters.date || (cmd.date_commande || cmd.created_at || '').startsWith(this.filters.date);
      const matchStatut = !this.filters.statut || cmd.statut === this.filters.statut;

      return matchClient && matchDate && matchStatut;
    });
  }

  resetFilters(): void {
    this.filters = {
      client: '',
      date: '',
      statut: ''
    };
    this.applyFilters();
  }

  startCreate(): void {
    this.newCommande = {};
    this.mode = 'create';
    this.success = '';
    this.error = '';
  }

  createCommande(): void {
    if (!this.token) return;

    this.loading = true;
    this.api.createCommande(this.newCommande, this.token!).subscribe({
      next: () => {
        this.success = 'Commande créée avec succès.';
        this.mode = 'list';
        this.loading = false;
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.validationErrors = this.extractErrors(err);
      }
    });
  }

  selectCommande(cmd: any): void {
    this.selectedCommande = { ...cmd };
    this.mode = 'edit';
    this.validationErrors = [];
  }

  updateCommande(): void {
    if (!this.token || !this.selectedCommande) return;

    this.loading = true;
    this.api.updateCommande(this.selectedCommande.id, this.selectedCommande, this.token!).subscribe({
      next: () => {
        this.success = 'Commande mise à jour avec succès.';
        this.mode = 'list';
        this.loading = false;
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.validationErrors = this.extractErrors(err);
      }
    });
  }

  deleteCommande(id: number): void {
    if (!this.token) return;

    if (!confirm('Supprimer cette commande ?')) return;

    this.loading = true;
    this.api.deleteCommande(id, this.token!).subscribe({
      next: () => {
        this.success = 'Commande supprimée avec succès.';
        this.loading = false;
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.validationErrors = this.extractErrors(err);
      }
    });
  }

  validateCommande(cmd: any): void {
    if (!this.token) return;

    if (cmd.statut !== 'en attente') {
      if (cmd.statut === 'livrée') {
        this.success = `Commande #${cmd.id} est déjà validée.`;
      } else {
        this.error = `La commande #${cmd.id} ne peut pas être validée car son statut est "${cmd.statut}".`;
      }
      return;
    }

    const produits = cmd.ligne_commandes?.map((ligne: any) => ({
      product_id: ligne.product_id,
      quantite: ligne.quantite,
      prix_unitaire: ligne.prix_unitaire
    })) || [];

    const updated = {
      user_id: cmd.user_id,
      total: cmd.total,
      statut: 'livrée',
      paiement_statut: cmd.paiement_statut,
      mode_paiement: cmd.mode_paiement,
      adresse_livraison: cmd.adresse_livraison,
      produits: produits
    };

    this.loading = true;
    this.api.updateCommande(cmd.id, updated, this.token!).subscribe({
      next: (response) => {
        this.updateProductStock(cmd.ligne_commandes);
        this.success = `Commande #${cmd.id} validée avec succès.`;
        this.loading = false;
        cmd.statut = 'livrée';
        this.loadCommandes(); // Refresh the list to reflect updated stock
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const errorMessage = this.extractErrorMessage(err);
        this.error = `Échec de validation de la commande #${cmd.id} : ${errorMessage}`;
      }
    });
  }

  private updateProductStock(ligneCommandes: any[]): void {
    if (!this.token) return;

    ligneCommandes.forEach(ligne => {
      const productId = ligne.product_id;
      const quantite = ligne.quantite;

      this.api.getProductById(productId.toString()).subscribe({
        next: (product: any) => {
          const newStock = product.quantite_stock - quantite;
          if (newStock >= 0) {
            // Create a full product object with updated stock
            const updatedProduct = {
              id: product.id,
              nom: product.nom,
              description: product.description,
              prix: product.prix,
              quantite_stock: newStock,
              categorie_id: product.categorie_id

            };
            this.api.updateProduct(productId, updatedProduct, this.token!).subscribe({
              next: (response) => {
                this.success = `Stock mis à jour pour le produit ${productId}: ${newStock}`;
                console.log(`Stock mis à jour pour le produit ${productId}: ${newStock}`);
              },
              error: (err: HttpErrorResponse) => {
                console.error(`Échec de mise à jour du stock pour le produit ${productId} :`, err);
                this.error = `Échec de mise à jour du stock pour le produit ${productId} : ${this.extractErrorMessage(err)}`;
              }
            });
          } else {
            console.error(`Stock insuffisant pour le produit ${productId}. Stock actuel : ${product.quantite_stock}, demandé : ${quantite}`);
            this.error = `Stock insuffisant pour le produit ${productId}. Stock actuel : ${product.quantite_stock}, demandé : ${quantite}`;
          }
        },
        error: (err: HttpErrorResponse) => {
          console.error(`Échec de récupération du produit ${productId} :`, err);
          this.error = `Échec de récupération du produit ${productId} : ${this.extractErrorMessage(err)}`;
        }
      });
    });
  }

  toggleLineItems(cmdId: number): void {
    this.expandedCommandeId = this.expandedCommandeId === cmdId ? null : cmdId;
  }

  printCommande(cmd: any): void {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Impossible d\'ouvrir la fenêtre d\'impression. Veuillez vérifier les paramètres de votre navigateur.');
      return;
    }

    const content = `
      <html>
        <head>
          <title>Commande #${cmd.id}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .info { margin-bottom: 20px; }
            .info p { margin: 5px 0; }
          </style>
        </head>
        <body>
          <h1>Commande #${cmd.id}</h1>
          <div class="info">
            <p><strong>Client:</strong> ${cmd.user?.name || cmd.client || '-'}</p>
            <p><strong>Date:</strong> ${new Date(cmd.date_commande).toLocaleDateString()}</p>
            <p><strong>Statut:</strong> ${cmd.statut}</p>
            <p><strong>Paiement:</strong> ${cmd.paiement_statut}</p>
            <p><strong>Adresse de livraison:</strong> ${cmd.adresse_livraison}</p>
            <p><strong>Total:</strong> ${parseFloat(cmd.total).toFixed(2)} XOF</p>
          </div>
          <h2>Ligne de commande</h2>
          <table>
            <thead>
              <tr>
                <th>Produit</th>
                <th>Quantité</th>
                <th>Prix unitaire</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${cmd.ligne_commandes?.length > 0 ?
        cmd.ligne_commandes.map((ligne: any) => `
                  <tr>
                    <td>${ligne.product?.nom || 'Produit inconnu'}</td>
                    <td>${ligne.quantite}</td>
                    <td>${parseFloat(ligne.prix_unitaire).toFixed(2)} XOF</td>
                    <td>${(ligne.quantite * ligne.prix_unitaire).toFixed(2)} XOF</td>
                  </tr>
                `).join('') :
        '<tr><td colspan="4">Aucune ligne de commande</td></tr>'
      }
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }

  cancel(): void {
    this.mode = 'list';
    this.selectedCommande = null;
    this.newCommande = {};
    this.validationErrors = [];
    this.expandedCommandeId = null;
  }

  exportToExcel(): void {
    const XLSX = (window as any).XLSX;
    if (!XLSX) {
      this.error = 'La bibliothèque Excel n\'est pas chargée. Veuillez vérifier la connexion ou les scripts inclus dans index.html.';
      return;
    }

    const data = this.commandes.map(cmd => ({
      ID: cmd.id,
      Client: cmd.user?.name || cmd.client || '-',
      Date: new Date(cmd.date_commande).toLocaleDateString(),
      Montant: `${parseFloat(cmd.total).toFixed(2)} XOF`,
      Statut: cmd.statut,
      Paiement: cmd.paiement_statut,
      Livraison: cmd.adresse_livraison
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Commandes');
    XLSX.writeFile(wb, `commandes_${new Date().toISOString().slice(0, 10)}.xlsx`);
    this.success = 'Export Excel terminé avec succès.';
  }

  exportToPDF(): void {
    const doc = new jsPDF();
    const date = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    doc.text('Liste des Commandes - Exporté le ' + date, 10, 10);

    (doc as any).autoTable({
      head: [['ID', 'Client', 'Date', 'Montant', 'Statut', 'Paiement', 'Livraison']],
      body: this.commandes.map(cmd => [
        cmd.id,
        cmd.user?.name || cmd.client || '-',
        new Date(cmd.date_commande).toLocaleDateString(),
        `${parseFloat(cmd.total).toFixed(2)} XOF`,
        cmd.statut,
        cmd.paiement_statut,
        cmd.adresse_livraison
      ]),
      startY: 20,
      styles: { overflow: 'linebreak', cellWidth: 'wrap' },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 30 },
        2: { cellWidth: 20 },
        3: { cellWidth: 20 },
        4: { cellWidth: 20 },
        5: { cellWidth: 20 },
        6: { cellWidth: 40 }
      }
    });

    doc.save(`commandes_${new Date().toISOString().slice(0, 10)}.pdf`);
    this.success = 'Export PDF terminé avec succès.';
  }

  private extractErrors(err: HttpErrorResponse): string[] {
    return Object.values(err.error?.errors ?? {}).flatMap(value =>
      Array.isArray(value) ? value : [String(value)]
    ) as string[];
  }

  private extractErrorMessage(err: HttpErrorResponse): string {
    if (err.error?.errors) {
      return this.extractErrors(err).join(', ');
    }
    if (err.error?.message) {
      return err.error.message;
    }
    if (err.statusText) {
      return `${err.status} - ${err.statusText}`;
    }
    return 'Erreur inconnue. Veuillez vérifier votre connexion ou réessayer.';
  }
}
import {
  Component,
  OnInit,
  OnDestroy,
  Inject,
  PLATFORM_ID
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../services/api';
import { InvoicePreviewDialog } from '../invoice-preview-dialog/invoice-preview-dialog';
import { WavePaymentPopup } from '../wave-payment-popup/wave-payment-popup';
import { ResultPopup } from '../result-popup/result-popup';
import { Subscription } from 'rxjs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Product {
  id: number;
  nom: string;
  categorie: string;
  prix: number;
  quantite: number;
  image: string;
}

interface OrderProduct {
  nom?: string;
  product_name?: string;
  quantite?: number;
  quantity?: number;
  prix_unitaire?: number;
}

interface Commande {
  id: number;
  total: number;
  statut: string;
  date: string;
  user_id: number; // Added to filter orders by user
  produits: OrderProduct[];
  adresse_livraison?: string;
  paiement_statut?: string;
}

@Component({
  selector: 'app-panier',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CurrencyPipe,
    RouterLink,
    MatDialogModule,
    MatButtonModule,
    InvoicePreviewDialog,
    WavePaymentPopup,
    ResultPopup
  ],
  templateUrl: './panier.html',
  styleUrls: ['./panier.scss']
})
export class Panier implements OnInit, OnDestroy {
  produits: Product[] = [];
  commandes: Commande[] = [];
  fraisLivraison = 1500;
  modePaiement: string = '';
  adresseLivraison: string = '';
  isLoggedIn = false;
  userId: number | null = null;
  activeTab: string = 'panier';
  isLoadingCart = false;
  isLoadingOrders = false;
  errorMessage: string | null = null;
  private authSubscription: Subscription | null = null;

  constructor(
    private api: ApiService,
    private router: Router,
    private dialog: MatDialog,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    this.loadCart();
    this.authSubscription = this.api.getAuthState().subscribe(state => {
      this.isLoggedIn = state.isLoggedIn;
      this.userId = state.userId;
      if (this.isLoggedIn && this.userId) {
        this.loadOrders();
      } else {
        this.commandes = [];
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('storage', () => this.loadCart());
    }
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('storage', () => this.loadCart());
    }
  }

  loadCart() {
    if (isPlatformBrowser(this.platformId)) {
      this.isLoadingCart = true;
      this.errorMessage = null;
      try {
        const cartRaw = localStorage.getItem('cart');
        this.produits = cartRaw
          ? JSON.parse(cartRaw).map((item: any) => ({
              id: item.id,
              nom: item.name,
              categorie: item.category,
              prix: item.price,
              quantite: item.quantity || 1,
              image:
                item.image ||
                'https://images.bfmtv.com/qOuKfjtRBi6NEvDT49GqIzKTw6M=/0x0:1600x900/1600x0/biz_dev/1685095672594_2605_pc_gamer_vibox_vi_28_e_leclerc_ok_jpg.jpg'
            }))
          : [];
      } catch (err) {
        this.errorMessage = 'Erreur lors du chargement du panier.';
        console.error('Erreur chargement panier:', err);
      } finally {
        this.isLoadingCart = false;
      }
    }
  }

  loadOrders() {
    if (!this.isLoggedIn || !this.userId) {
      this.commandes = [];
      this.errorMessage = 'Veuillez vous connecter pour voir vos commandes.';
      console.warn('loadOrders: User not logged in or userId missing');
      return;
    }
    this.isLoadingOrders = true;
    this.errorMessage = null;
    console.log('Fetching all orders for userId:', this.userId);
    this.api.getAllOrders().subscribe({
      next: (data) => {
        console.log('All orders received:', data);
        this.commandes = Array.isArray(data)
          ? data
              .filter((cmd: any) => cmd.user_id === this.userId)
              .map((cmd: any) => this.formatCommande(cmd))
          : [];
        if (this.commandes.length === 0) {
          this.errorMessage = 'Aucune commande trouvée pour cet utilisateur.';
        }
      },
      error: (err) => {
        this.errorMessage =
          err.status === 404
            ? 'Aucune commande trouvée pour cet utilisateur.'
            : 'Erreur lors du chargement des commandes.';
        console.error('Erreur chargement commandes:', err);
        this.commandes = [];
      },
      complete: () => {
        this.isLoadingOrders = false;
      }
    });
  }

  private formatCommande(cmd: any): Commande {
    const total = cmd.ligne_commandes?.reduce((sum: number, p: any) => sum + (Number(p.prix_unitaire || 0) * Number(p.quantite || 0)), 0) || cmd.total || 0;
    return {
      id: cmd.id,
      total: total,
      statut: cmd.statut,
      date: cmd.date_commande || new Date().toISOString().split('T')[0],
      user_id: cmd.user_id, // Added to support filtering
      produits: cmd.ligne_commandes?.map((p: any) => ({
        nom: p.nom || p.product_name || 'N/A',
        quantite: Number(p.quantite),
        prix_unitaire: Number(p.prix_unitaire)
      })) || [],
      adresse_livraison: cmd.adresse_livraison,
      paiement_statut: cmd.paiement_statut
    };
  }

  changerQuantite(produit: Product, delta: number) {
    if (!isPlatformBrowser(this.platformId)) return;
    this.isLoadingCart = true;
    const cartRaw = localStorage.getItem('cart');
    if (!cartRaw) {
      this.isLoadingCart = false;
      return;
    }

    const cart = JSON.parse(cartRaw);
    const item = cart.find((i: any) => i.id === produit.id);
    if (!item) {
      this.isLoadingCart = false;
      return;
    }

    const newQty = (item.quantity || 1) + delta;
    if (newQty < 1) {
      const idx = cart.indexOf(item);
      if (idx > -1) cart.splice(idx, 1);
    } else {
      item.quantity = newQty;
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    this.updateCartCount();
    this.loadCart();
    window.dispatchEvent(new Event('storage'));
  }

  removeFromCart(produit: Product) {
    if (!isPlatformBrowser(this.platformId)) return;
    this.isLoadingCart = true;
    const cartRaw = localStorage.getItem('cart');
    if (!cartRaw) {
      this.isLoadingCart = false;
      return;
    }

    const cart = JSON.parse(cartRaw);
    const filtered = cart.filter((i: any) => i.id !== produit.id);
    localStorage.setItem('cart', JSON.stringify(filtered));
    this.updateCartCount();
    this.loadCart();
    window.dispatchEvent(new Event('storage'));
  }

  sousTotal() {
    return this.produits.reduce((acc, p) => acc + p.prix * p.quantite, 0);
  }

  total() {
    return this.sousTotal() + this.fraisLivraison;
  }

  validerCommande() {
    if (!this.isLoggedIn || !this.userId) {
      this.router.navigate(['/login']);
      return;
    }

    if (!this.modePaiement) {
      this.errorMessage = 'Veuillez sélectionner un mode de paiement.';
      return;
    }

    if (this.produits.length === 0) {
      this.errorMessage = 'Votre panier est vide.';
      return;
    }

    if (!this.adresseLivraison) {
      this.errorMessage = 'Veuillez saisir une adresse de livraison.';
      return;
    }

    const order = {
      user_id: this.userId,
      total: this.total(),
      statut: 'en attente',
      paiement_statut: this.modePaiement === 'wave' ? 'payé' : 'non payé',
      mode_paiement: this.modePaiement === 'wave' ? 'avant livraison' : 'après livraison',
      adresse_livraison: this.adresseLivraison,
      produits: this.produits.map(p => ({
        product_id: p.id,
        quantite: p.quantite,
        prix_unitaire: p.prix
      }))
    };

    if (this.modePaiement === 'wave') {
      this.openWavePaymentPopup(order);
    } else {
      this.createOrder(order);
    }
  }

  private openWavePaymentPopup(order: any) {
    if (!isPlatformBrowser(this.platformId)) return;

    const dialogRef = this.dialog.open(WavePaymentPopup, {
      width: '400px',
      data: { total: this.total() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.api.simulateWavePayment(order).subscribe({
          next: (paymentResponse) => {
            order.paiement_statut = 'payé';
            this.previewInvoice(order, paymentResponse.transaction_id);
          },
          error: (err) => {
            this.showResultPopup(false, 'Erreur lors du paiement Wave : ' + (err.message || 'Veuillez réessayer'));
          }
        });
      }
    });
  }

  private createOrder(order: any) {
    this.api.createOrder(order).subscribe({
      next: (orderResponse) => {
        this.createOrderLines(orderResponse.id, order.produits).then(() => {
          this.showResultPopup(true, 'Commande validée avec succès !');
          if (isPlatformBrowser(this.platformId)) {
            localStorage.removeItem('cart');
            localStorage.removeItem('cartItemCount');
            window.dispatchEvent(new Event('storage'));
          }
          this.loadCart();
          this.loadOrders();
          this.router.navigate(['/produits']);
        });
      },
      error: (err) => {
        this.showResultPopup(false, 'Erreur lors de la création de la commande : ' + (err.message || 'Veuillez réessayer'));
      }
    });
  }

  private createOrderAndInvoice(order: any, transactionId: string) {
    this.api.createOrder(order).subscribe({
      next: (orderResponse) => {
        const orderId = orderResponse.id;
        this.createOrderLines(orderId, order.produits).then(() => {
          const invoice = {
            commande_id: orderId,
            url_pdf: `factures/commande_${orderId}_${new Date().toISOString().split('T')[0]}.pdf`,
            date_generation: new Date().toISOString().split('T')[0]
          };
          this.api.createInvoice(invoice).subscribe({
            next: () => {
              this.showResultPopup(true, 'Commande et facture créées avec succès !');
              if (isPlatformBrowser(this.platformId)) {
                localStorage.removeItem('cart');
                localStorage.removeItem('cartItemCount');
                window.dispatchEvent(new Event('storage'));
              }
              this.loadCart();
              this.loadOrders();
              this.router.navigate(['/produits']);
            },
            error: (err) => {
              this.showResultPopup(false, 'Erreur lors de la création de la facture : ' + (err.message || 'Veuillez réessayer'));
            }
          });
        });
      },
      error: (err) => {
        this.showResultPopup(false, 'Erreur lors de la création de la commande : ' + (err.message || 'Veuillez réessayer'));
      }
    });
  }

  private createOrderLines(orderId: number, produits: any[]): Promise<void> {
    const requests = produits.map(p =>
      this.api.createOrderLine({
        commande_id: orderId,
        product_id: p.product_id,
        quantite: p.quantite,
        prix_unitaire: p.prix_unitaire
      }).toPromise()
    );

    return Promise.all(requests).then(() => {}).catch(err => {
      this.showResultPopup(false, 'Erreur lors de la création des lignes de commande : ' + (err.message || 'Veuillez réessayer'));
      throw err;
    });
  }

  private previewInvoice(order: any, transactionId: string) {
    if (!isPlatformBrowser(this.platformId)) return;

    const pdfData = this.generateInvoicePdf(order, transactionId, false);
    if (!pdfData) {
      this.showResultPopup(false, 'Erreur lors de la génération de la facture.');
      return;
    }

    const dialogRef = this.dialog.open(InvoicePreviewDialog, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'invoice-preview-dialog',
      data: { pdfBase64: pdfData }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.generateInvoicePdf(order, transactionId, true);
        this.createOrderAndInvoice(order, transactionId);
      }
    });
  }

  private generateInvoicePdf(order: any, transactionId: string, save = true): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;

    const doc = new jsPDF();
    const date = new Date().toISOString().split('T')[0];
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    doc.setFontSize(18);
    doc.setTextColor('#ff6b6b');
    doc.text('Facture', 14, 22);

    doc.setFontSize(11);
    doc.setTextColor('#000');
    doc.text('E-Shop', 14, 32);
    doc.text('123 Rue Exemple, Dakar, Sénégal', 14, 38);
    doc.text('Tél: +221 78 607 27 48', 14, 44);
    doc.text('Email: contact@eshop.sn', 14, 50);
    doc.text('Numéro de TVA: SN2025-123456', 14, 56);

    doc.setFontSize(12);
    doc.text(`Numéro de facture: ${order.id || 'N/A'}`, 140, 32);
    doc.text(`Date et heure: ${date} à ${time}`, 140, 38);
    doc.text(`Client: Utilisateur ID ${order.user_id || 'N/A'}`, 140, 44);
    doc.text(`Adresse de livraison: ${order.adresse_livraison || 'N/A'}`, 140, 50);
    doc.text(`Transaction Wave: ${transactionId}`, 140, 56);

    const columns = ['Produit', 'Quantité', 'Prix Unitaire (XOF)', 'Total (XOF)'];
    const rows = order.produits.map((p: OrderProduct) => {
      const quantite = Number(p.quantite || p.quantity || 0);
      const prixUnitaire = Number(p.prix_unitaire || 0);
      const total = quantite * prixUnitaire;
      return [
        p.nom || p.product_name || 'N/A',
        quantite,
        isFinite(prixUnitaire) ? prixUnitaire.toFixed(2) : '0.00',
        isFinite(total) ? total.toFixed(2) : '0.00'
      ];
    });

    autoTable(doc, {
      startY: 70,
      head: [columns],
      body: rows,
      styles: { fontSize: 10 },
      headStyles: { fillColor: '#ff6b6b', textColor: 255 },
      alternateRowStyles: { fillColor: '#f2f2f2' },
      margin: { left: 14, right: 14 }
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 70;

    doc.setFontSize(12);
    doc.text(`Sous-total: ${(isFinite(order.total - this.fraisLivraison) ? order.total - this.fraisLivraison : 0).toFixed(2)} XOF`, 150, finalY + 15);
    doc.text(`Frais de livraison: ${(isFinite(this.fraisLivraison) ? this.fraisLivraison : 0).toFixed(2)} XOF`, 150, finalY + 25);
    doc.setFontSize(14);
    doc.setTextColor('#ff6b6b');
    doc.text(`Total: ${(isFinite(order.total) ? order.total : 0).toFixed(2)} XOF`, 150, finalY + 40);

    doc.setFontSize(10);
    doc.setTextColor('#000');
    doc.text(
      `Conditions de paiement: ${order.paiement_statut === 'payé' ? 'Paiement effectué via Wave' : 'Paiement à la livraison'} le ${date} à ${time}.`,
      14,
      finalY + 60
    );
    doc.text(`Merci de conserver ce document comme preuve de transaction.`, 14, finalY + 66);
    doc.text(`Tout litige doit être signalé dans les 7 jours suivant la réception.`, 14, finalY + 72);
    doc.setFontSize(9);
    doc.setTextColor('#555');
    doc.text('E-Shop - Votre partenaire de confiance depuis 2020', 14, 290);

    if (save) {
      doc.save(`facture_${order.id || 'unknown'}_${date}.pdf`);
      return null;
    } else {
      return doc.output('datauristring');
    }
  }

  private updateCartCount() {
    if (!isPlatformBrowser(this.platformId)) return;

    const cartRaw = localStorage.getItem('cart');
    if (!cartRaw) {
      localStorage.setItem('cartItemCount', '0');
      return;
    }
    const cart = JSON.parse(cartRaw);
    const count = cart.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
    localStorage.setItem('cartItemCount', count.toString());
  }

  getAnimationClass(index: number): string {
    return `animate__fadeInUp animate__delay-${Math.min(index, 2)}s`;
  }

  printInvoice(commande: Commande) {
    if (!isPlatformBrowser(this.platformId)) return;

    const order = {
      id: commande.id,
      user_id: this.userId,
      total: commande.total,
      statut: commande.statut,
      paiement_statut: commande.paiement_statut || 'payé',
      mode_paiement: 'avant livraison',
      adresse_livraison: commande.adresse_livraison || '123 Rue Fass, Dakar',
      produits: commande.produits.map((p: OrderProduct) => ({
        nom: p.nom || p.product_name || 'Produit inconnu',
        quantite: Number(p.quantite || p.quantity || 0),
        prix_unitaire: Number(p.prix_unitaire || 0)
      }))
    };

    this.generateInvoicePdf(order, 'N/A', true);
  }

  getImageUrl(image: string): string {
    if (!image) return 'https://via.placeholder.com/60x60';
    return `http://localhost:8000/storage/${image}`;
  }

  private showResultPopup(success: boolean, message: string) {
    if (!isPlatformBrowser(this.platformId)) return;

    this.dialog.open(ResultPopup, {
      width: '300px',
      data: { success, message }
    });
  }
}
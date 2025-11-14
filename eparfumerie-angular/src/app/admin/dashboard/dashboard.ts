import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { ApiService } from '../services/api';
import { forkJoin } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { Chart } from 'chart.js/auto';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DecimalPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class Dashboard implements OnInit {
  totalRevenue: number = 0;
  recentOrders: any[] = [];
  topSellingProducts: { name: string; totalSold: number }[] = [];
 today: Date = new Date();
  salesChart: Chart | undefined;
  ordersChart: Chart | undefined;

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    }
  }

  loadData() {
    const token = localStorage.getItem('token') || '';

    forkJoin({
      commandes: this.apiService.getCommandes(token),
      produits: this.apiService.getProducts()
    }).subscribe({
      next: ({ commandes, produits }) => {
        this.calculateRevenue(commandes);
        this.loadRecentOrders(commandes);
        this.calculateTopProducts(commandes, produits);
        this.initCharts(commandes);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Erreur chargement données', error);
      }
    });
  }

calculateRevenue(commandes: any[]) {
  console.log('Commandes reçues:', commandes); // Log pour vérifier les données
  this.totalRevenue = commandes
    .filter(cmd => {
      const statutMatch = cmd.statut && ['Livré', 'livrée', 'Livrée'].includes(cmd.statut); // Accepte plusieurs variantes
      console.log(`Commande ${cmd.id || 'inconnu'}: statut = ${cmd.statut}, total = ${cmd.total}, match = ${statutMatch}`);
      return statutMatch;
    })
    .reduce((acc, cmd) => {
      const total = parseFloat(cmd.total) || 0;
      console.log(`Ajout de ${total} à l'accumulateur ${acc}`);
      return acc + total;
    }, 0);
  console.log('Chiffre d\'affaires calculé:', this.totalRevenue);
}

  loadRecentOrders(commandes: any[]) {
    this.recentOrders = commandes
      .sort((a, b) => new Date(b.date_commande).getTime() - new Date(a.date_commande).getTime())
      .slice(0, 5)
      .map(cmd => ({
        id: cmd.id,
        client: cmd.user?.name || 'Inconnu',
        date: cmd.date_commande,
        amount: cmd.total || 0,
        status: cmd.statut
      }));
  }

  calculateTopProducts(commandes: any[], produits: any[]) {
    const ventesMap: Record<number, number> = {};

    commandes.forEach(cmd => {
      if (cmd.ligne_commandes && Array.isArray(cmd.ligne_commandes)) {
        cmd.ligne_commandes.forEach((line: any) => {
          ventesMap[line.product_id] = (ventesMap[line.product_id] || 0) + line.quantite;
        });
      }
    });

    this.topSellingProducts = Object.entries(ventesMap)
      .map(([prodId, totalSold]) => {
        const produit = produits.find(p => p.id === +prodId);
        return {
          name: produit ? produit.nom : 'Produit inconnu',
          totalSold
        };
      })
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, 5);
  }

  initCharts(commandes: any[]) {
    if (!isPlatformBrowser(this.platformId) || !document.getElementById('salesChart') || !document.getElementById('ordersChart')) return;

    // Ventes mensuelles (7 derniers mois)
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil'];
    const salesByMonth: number[] = new Array(7).fill(0);
    const now = new Date();

    commandes.forEach(cmd => {
      const cmdDate = new Date(cmd.date_commande);
      const monthDiff = (now.getFullYear() - cmdDate.getFullYear()) * 12 + (now.getMonth() - cmdDate.getMonth());
      if (monthDiff >= 0 && monthDiff < 7 && cmd.statut === 'Livré') {
        salesByMonth[6 - monthDiff] += cmd.total || 0;
      }
    });

    if (this.salesChart) this.salesChart.destroy();
    this.salesChart = new Chart('salesChart', {
      type: 'bar',
      data: {
        labels: months,
        datasets: [{
          label: 'Ventes (XOF)',
          data: salesByMonth,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        }]
      },
      options: {
        scales: { y: { beginAtZero: true, title: { display: true, text: 'Montant (XOF)' } } },
        plugins: { legend: { labels: { color: '#333' } } }
      }
    });

    // Commandes par statut
    const statusCount: Record<string, number> = {};
    commandes.forEach(cmd => {
      statusCount[cmd.statut] = (statusCount[cmd.statut] || 0) + 1;
    });

    if (this.ordersChart) this.ordersChart.destroy();
    this.ordersChart = new Chart('ordersChart', {
      type: 'doughnut',
      data: {
        labels: Object.keys(statusCount),
        datasets: [{
          data: Object.values(statusCount),
          backgroundColor: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD'],
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top', labels: { color: '#333' } } }
      }
    });
  }

  ngOnDestroy() {
    if (this.salesChart) this.salesChart.destroy();
    if (this.ordersChart) this.ordersChart.destroy();
  }
}
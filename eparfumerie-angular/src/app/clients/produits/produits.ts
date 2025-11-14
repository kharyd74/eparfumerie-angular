import { Component, OnInit, ChangeDetectorRef, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-produits',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './produits.html',
  styleUrls: ['./produits.scss']
})
export class Produits implements OnInit {
  products: any[] = [];
  filteredProducts: any[] = [];
  paginatedProducts: any[] = [];
  featuredProducts: any[] = [];
  categories: string[] = ['Tous'];
  selectedCategory = 'Tous';
  searchTerm = '';

  loading = false;
  error: string | null = null;

  // Pagination
  currentPage = 1;
  itemsPerPage = 8;
  totalPages = 1;

  constructor(
    private api: ApiService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    this.loading = true;
    this.loadCategoriesAndProducts();
  }

  // Nouvelle méthode pour charger les catégories et les produits
  loadCategoriesAndProducts() {
    // Charger les catégories d'abord
    this.api.getCategories().subscribe({
      next: (categories: any[]) => {
        // Stocker les libellés des catégories pour le filtre
        this.categories = ['Tous', ...categories.map((c: any) => c.libelle)];

        // Charger les produits ensuite
        this.api.getProducts().subscribe({
          next: (products: any[]) => {
            // Associer chaque produit à son libellé de catégorie et inclure le stock
            this.products = products.map((p: any) => {
              const category = categories.find((c: any) => c.id === p.categorie_id);
              return {
                id: p.id ?? '',
                name: typeof p.nom === 'string' ? p.nom.trim() : 'Produit sans nom',
                category: category ? category.libelle : 'Non catégorisé',
                price: parseFloat(p.prix) || 0,
                quantite_stock: parseInt(p.quantite_stock) || 0, // Ajout du stock
                image: p.image ?? 'https://kazlenta.kz/uploads/posts/2024-06/1200/1719759851_unnamed-1.jpg',
                description: typeof p.description === 'string' ? p.description.trim() : 'Aucune description',
                isFeatured: !!p.isFeatured
              };
            });

            // Mettre à jour les produits en vedette
            this.featuredProducts = this.products.filter(p => p.isFeatured).slice(0, 3);

            // Appliquer les filtres
            this.applyFilters();
            this.loading = false;
            this.cdr.detectChanges();
          },
          error: (err) => {
            this.error = err.message || 'Erreur lors du chargement des produits';
            this.loading = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        this.error = err.message || 'Erreur lors du chargement des catégories';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  applyFilters() {
    this.filteredProducts = this.products.filter(p => {
      const matchCategory =
        this.selectedCategory === 'Tous' ||
        p.category.toLowerCase() === this.selectedCategory.toLowerCase();

      const matchSearch =
        this.searchTerm.trim() === '' ||
        p.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(this.searchTerm.toLowerCase());

      return matchCategory && matchSearch;
    });

    this.totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);
    this.goToPage(1);
  }

  filterByCategory(category: string) {
    this.selectedCategory = category;
    this.currentPage = 1;
    this.applyFilters();
  }

  onSearch() {
    this.currentPage = 1;
    this.applyFilters();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;

    const start = (page - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedProducts = this.filteredProducts.slice(start, end);

    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => this.animateProductCards(), 50);
    }

    this.cdr.detectChanges();
  }

  goToProductDetails(id: string) {
    this.router.navigate(['/produits', id]);
  }

  onKeyDown(event: KeyboardEvent, id: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      this.goToProductDetails(id);
      event.preventDefault();
    }
  }

  addToCart(product: any) {
    try {
      let cart = [];
      if (isPlatformBrowser(this.platformId)) {
        cart = JSON.parse(localStorage.getItem('cart') || '[]');
      }

      const existing = cart.find((item: any) => item.id === product.id);
      if (existing) {
        if (existing.quantity < product.quantite_stock) { // Vérifie le stock
          existing.quantity = (existing.quantity || 1) + 1;
        } else {
          this.error = `Stock insuffisant pour ${product.name}. Quantité disponible : ${product.quantite_stock}`;
          return;
        }
      } else {
        if (product.quantite_stock > 0) {
          cart.push({ ...product, quantity: 1 });
        } else {
          this.error = `Stock épuisé pour ${product.name}`;
          return;
        }
      }

      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('cart', JSON.stringify(cart));
        this.updateCartCount();
        this.showAddToCartNotification(product.name);
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { product, action: 'add' } }));
      }
    } catch (e) {
      console.error('Erreur panier:', e);
      this.error = 'Erreur lors de l\'ajout au panier.';
    }
  }

  private updateCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const count = cart.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
      localStorage.setItem('cartItemCount', count.toString());
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count } }));
    } catch (e) {
      console.error('Erreur compteur panier:', e);
    }
  }

  getImageUrl(image: string): string {
    if (!image) return 'https://via.placeholder.com/60x60';
    return `http://localhost:8000/storage/${image}`;
  }

  private showAddToCartNotification(productName: string) {
    if (!isPlatformBrowser(this.platformId)) return;

    const notif = document.createElement('div');
    notif.setAttribute('role', 'alert');
    notif.className = 'cart-notification';
    notif.innerHTML = `<div class="notification-content">✅ ${productName} ajouté au panier</div>`;
    document.body.appendChild(notif);

    if ((window as any).gsap) {
      (window as any).gsap.fromTo(
        notif,
        { x: '100%', opacity: 0 },
        { x: '0%', opacity: 1, duration: 0.5, ease: 'power2.out' }
      );

      setTimeout(() => {
        (window as any).gsap.to(notif, {
          x: '100%',
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => notif.remove()
        });
      }, 3000);
    }
  }

  private animateProductCards() {
    if (!isPlatformBrowser(this.platformId)) return;
    const cards = document.querySelectorAll('.product-card');
    if (cards.length && (window as any).gsap) {
      (window as any).gsap.from(cards, {
        opacity: 0,
        y: 50,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power2.out'
      });
    }
  }

  retry() {
    this.error = null;
    this.loading = true;
    this.loadCategoriesAndProducts();
  }

  trackByProductId(index: number, product: any) {
    return product.id;
  }
}
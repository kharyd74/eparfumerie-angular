import { Component, OnInit, PLATFORM_ID, Inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-produit-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './produit-details.html',
  styleUrls: ['./produit-details.scss'],
  animations: [
    trigger('fadeIn', [
      state('void', style({ opacity: 0, transform: 'translateY(20px)' })),
      transition(':enter', [
        animate('0.5s ease-in', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('0.3s ease-out', style({ opacity: 0, transform: 'translateY(20px)' }))
      ])
    ]),
    trigger('zoomImage', [
      state('normal', style({ transform: 'scale(1)' })),
      state('zoomed', style({ transform: 'scale(1.2)' })),
      transition('normal <=> zoomed', animate('0.3s ease'))
    ])
  ]
})
export class ProduitDetails implements OnInit {
  product: any | null = null;
  similarProducts: any[] = [];
  error: string | null = null;
  loading = false;
  isZoomed = false;

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      this.loading = true;
      this.loadProductDetails(productId);
    } else {
      this.error = 'Aucun produit sélectionné.';
      this.loading = false;
    }
  }

  loadProductDetails(id: string) {
    this.api.getProductById(id).subscribe({
      next: (product) => {
        this.product = {
          id: product.id ?? '',
          name: (typeof product.nom === 'string' ? product.nom.trim() : product.nom) ?? 'Unnamed Product',
          category: (typeof product.category?.libelle === 'string' ? product.category.libelle.trim() : product.category?.libelle) ?? 'Uncategorized',
          price: parseFloat(product.prix) || 0,
          image: product.image ?? 'https://images.bfmtv.com/qOuKfjtRBi6NEvDT49GqIzKTw6M=/0x0:1600x900/1600x0/biz_dev/1685095672594_2605_pc_gamer_vibox_vi_28_e_leclerc_ok_jpg.jpg',
          description: (typeof product.description === 'string' ? product.description.trim() : product.description) ?? 'No description available'
        };
        this.loadSimilarProducts(this.product.category);
        this.loading = false;
        console.log('Product loaded:', this.product);
      },
      error: (err) => {
        this.error = err.message || 'Erreur lors du chargement des détails du produit';
        this.loading = false;
        console.error('Product load error:', err);
      }
    });
  }

  loadSimilarProducts(category: string) {
    this.api.getProducts().subscribe({
      next: (products) => {
        this.similarProducts = products
          .filter((p: any) => {
            const productCategory = typeof p.category?.libelle === 'string' ? p.category.libelle.trim().toLowerCase() : '';
            return productCategory === category.toLowerCase() && p.id !== this.product.id;
          })
          .map((p: any) => ({
            id: p.id ?? '',
            name: (typeof p.nom === 'string' ? p.nom.trim() : p.nom) ?? 'Unnamed Product',
            category: (typeof p.category?.libelle === 'string' ? p.category.libelle.trim() : p.category?.libelle) ?? 'Uncategorized',
            price: parseFloat(p.prix) || 0,
            image: p.image ?? 'https://images.bfmtv.com/qOuKfjtRBi6NEvDT49GqIzKTw6M=/0x0:1600x900/1600x0/biz_dev/1685095672594_2605_pc_gamer_vibox_vi_28_e_leclerc_ok_jpg.jpg'
          }))
          .slice(0, 4); // Limit to 4 similar products
        console.log('Similar products loaded:', this.similarProducts);
        if (isPlatformBrowser(this.platformId)) {
          setTimeout(() => this.animateSimilarProducts(), 50);
        }
      },
      error: (err) => {
        console.error('Error loading similar products:', err);
      }
    });
  }

  animateSimilarProducts() {
    if (!isPlatformBrowser(this.platformId)) return;
    const cards = document.querySelectorAll('.similar-product-card');
    if (cards.length > 0 && (window as any).gsap) {
      (window as any).gsap.from(cards, {
        opacity: 0,
        y: 50,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power2.out'
      });
    } else {
      console.warn('GSAP is not available or no similar product cards found');
    }
  }

  addToCart(product: any) {
    if (!product) return;

    try {
      let cart = [];
      if (isPlatformBrowser(this.platformId)) {
        cart = JSON.parse(localStorage.getItem('cart') || '[]');
      }
      const existingItem = cart.find((item: any) => item.id === product.id);
      if (existingItem) {
        existingItem.quantity = (existingItem.quantity || 1) + 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }

      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('cart', JSON.stringify(cart));
        this.updateCartCount();
        this.showAddToCartNotification(product.name);
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { product, action: 'add' } }));
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout au panier:', error);
      this.error = 'Erreur lors de l\'ajout au panier. Veuillez réessayer.';
    }
  }

  private updateCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const count = cart.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('cartItemCount', count.toString());
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count } }));
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour du compteur:', error);
    }
  }

  private showAddToCartNotification(productName: string) {
    if (!isPlatformBrowser(this.platformId)) return;

    const notification = document.createElement('div');
    notification.setAttribute('role', 'alert');
    notification.setAttribute('aria-live', 'polite');
    notification.className = 'cart-notification';
    notification.innerHTML = `
      <div class="notification-content">
        ✅ ${productName} ajouté au panier
      </div>
    `;
    document.body.appendChild(notification);

    if ((window as any).gsap) {
      (window as any).gsap.fromTo(
        notification,
        { x: '100%', opacity: 0 },
        { x: '0%', opacity: 1, duration: 0.5, ease: 'power2.out' }
      );

      setTimeout(() => {
        (window as any).gsap.to(notification, {
          x: '100%',
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            if (notification.parentNode) {
              notification.parentNode.removeChild(notification);
            }
          }
        });
      }, 3000);
    } else {
      // Fallback if GSAP is not available
      notification.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      notification.style.transform = 'translateX(0)';
      notification.style.opacity = '1';
      setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        notification.style.opacity = '0';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
          }
        }, 500);
      }, 3000);
    }
  }

  toggleZoom() {
    this.isZoomed = !this.isZoomed;
  }

  toggleZoomKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      this.toggleZoom();
      event.preventDefault();
    }
  }

  goBack() {
    this.router.navigate(['/produits']);
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      this.goBack();
      event.preventDefault();
    }
  }

  goToProductDetails(id: string) {
    this.router.navigate(['/produits', id]);
  }

  onProductKeyDown(event: KeyboardEvent, id: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      this.goToProductDetails(id);
      event.preventDefault();
    }
  }

    getImageUrl(image: string): string {
    if (!image) return 'https://via.placeholder.com/60x60';
    return `http://localhost:8000/storage/${image}`;
  }

  trackByProductId(index: number, product: any): string {
    return product.id;
  }
}
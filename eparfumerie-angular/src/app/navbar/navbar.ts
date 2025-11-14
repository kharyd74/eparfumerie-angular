import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.scss']
})
export class Navbar implements OnInit, OnDestroy {
  cartItemCount = 0;
  isLoggedIn = false;
  isAdmin = false;
  userEmail: string | null = null;
  isMenuOpen = false;
  screenWidth = 0; 

  private authSubscription: Subscription | null = null;

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit() {
    this.screenWidth = window.innerWidth; 

    this.authSubscription = this.api.getAuthState().subscribe(state => {
      this.isLoggedIn = state.isLoggedIn;
      this.userEmail = state.userEmail;
      this.isAdmin = state.isAdmin;
    });

    this.updateCartCount();

    window.addEventListener('storage', () => this.updateCartCount());

   
    window.addEventListener('resize', this.onResize.bind(this));
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
    window.removeEventListener('storage', () => this.updateCartCount());
    window.removeEventListener('resize', this.onResize.bind(this));
  }

  onResize() {
    this.screenWidth = window.innerWidth;
  }

  logout() {
    this.api.logout().subscribe({
      next: () => {
        this.api.clearAuthState();
        this.router.navigate(['/login']);
      },
      error: (err) => {
        console.error('Logout error:', err);
        this.api.clearAuthState();
        this.router.navigate(['/login']);
      }
    });
  }

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;
  }

  private updateCartCount() {
    const count = localStorage.getItem('cartItemCount');
    this.cartItemCount = count ? parseInt(count, 10) : 0;
  }
}

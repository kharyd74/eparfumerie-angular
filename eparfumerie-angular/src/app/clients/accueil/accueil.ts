import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { CarouselComponent } from '../carousel/carousel';
import { Produits } from '../produits/produits';
import { TrustedPartnersComponent } from "../trusted-partners/trusted-partners";

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [CommonModule, RouterLink, CarouselComponent, Produits, TrustedPartnersComponent],
  templateUrl: './accueil.html',
  styleUrls: ['./accueil.scss']
})
export class Accueil implements AfterViewInit {
  banner = {
    image: 'https://avatars.mds.yandex.net/i?id=1405cf3adfc351b4dd96cf56a54dc140_l-7011986-images-thumbs&ref=rim&n=13&w=1500&h=650',
    alt: 'Bannière Publicitaire',
    title: 'Grande Vente d\'Automne !',
    description: 'Jusqu\'à 50% de réduction sur une sélection de produits.',
    ctaText: 'Acheter Maintenant',
    ctaLink: '/produits'
  };

  constructor(private router: Router) {}

  ngAfterViewInit() {
    // Animate hero section elements
    if ((window as any).gsap) {
      (window as any).gsap.from('.hero-title', {
        opacity: 0,
        y: 20,
        duration: 1,
        ease: 'power2.out'
      });
      (window as any).gsap.from('.hero-description', {
        opacity: 0,
        y: 20,
        duration: 1,
        delay: 0.2,
        ease: 'power2.out'
      });
      (window as any).gsap.from('.hero-cta', {
        opacity: 0,
        y: 20,
        duration: 1,
        delay: 0.4,
        ease: 'power2.out'
      });
    }
  }

  onCtaKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      this.router.navigate([this.banner.ctaLink]);
      event.preventDefault();
    }
  }
}
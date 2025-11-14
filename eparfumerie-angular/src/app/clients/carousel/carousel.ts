import { Component, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-carousel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './carousel.html',
  styleUrls: ['./carousel.scss']
})
export class CarouselComponent implements AfterViewInit {
  @ViewChild('ecommerceCarousel') carouselElement!: ElementRef;

  slides = [
    {
      image: 'https://media.veepee.com/v1/media/0ecef90e-16be-4245-822b-1c21fedb4e77',
      alt: 'Promotion 1',
      caption: 'Découvrez nos nouvelles collections !',
      description: 'Profitez de -20% sur tous les articles cette semaine.'
    },
    {
      image: 'https://media.materiel.net/cms/shop/matnet-bordeaux-02.jpg',
      alt: 'Promotion 2',
      caption: 'Livraison gratuite',
      description: 'Commandez maintenant et recevez vos produits en 48h.'
    },
    {
      image: 'https://media.materiel.net/cms/shop/Aix.jpg',
      alt: 'Promotion 3',
      caption: 'Offres exclusives',
      description: 'Inscrivez-vous pour des réductions réservées aux membres.'
    }
  ];

  ngAfterViewInit(): void {
    // Access Bootstrap Carousel from global window.bootstrap
    const carousel = this.carouselElement.nativeElement;
    const progressBar = carousel.querySelector('#progressBar');
    const carouselInstance = new (window as any).bootstrap.Carousel(carousel, {
      interval: 5000,
      pause: 'hover'
    });

    // Progress bar animation with GSAP
    const resetProgressBar = () => {
      progressBar.style.width = '0%';
      (window as any).gsap.to(progressBar, {
        width: '100%',
        duration: 5,
        ease: 'linear',
        onComplete: resetProgressBar
      });
    };

    // Animate captions on slide change
    carousel.addEventListener('slide.bs.carousel', () => {
      const nextCaption = carousel.querySelector('.carousel-item.active .carousel-caption');
      (window as any).gsap.fromTo(
        nextCaption,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
      );
    });

    // Pause progress bar on hover
    carousel.addEventListener('mouseenter', () => {
      (window as any).gsap.killTweensOf(progressBar);
      carouselInstance.pause();
    });

    carousel.addEventListener('mouseleave', () => {
      resetProgressBar();
      carouselInstance.cycle();
    });

    // Initial progress bar start
    resetProgressBar();
  }
}
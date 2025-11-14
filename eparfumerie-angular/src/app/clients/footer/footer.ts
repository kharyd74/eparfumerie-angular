import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './footer.html',
  styleUrls: ['./footer.scss']
})
export class Footer {
  socialLinks = [
    { name: 'Facebook', url: 'https://facebook.com', icon: 'bi bi-facebook' },
    { name: 'Twitter', url: 'https://twitter.com', icon: 'bi bi-twitter' },
    { name: 'Instagram', url: 'https://instagram.com', icon: 'bi bi-instagram' }
  ];
}
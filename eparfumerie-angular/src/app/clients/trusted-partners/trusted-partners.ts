import { Component, CUSTOM_ELEMENTS_SCHEMA, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import Swiper from 'swiper';

@Component({
  selector: 'app-trusted-partners',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trusted-partners.html',
  styleUrls: ['./trusted-partners.scss'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class TrustedPartnersComponent {
  partners = [
    {
      name: 'ISI',
      logo: 'https://www.groupeisi.com/wp-content/uploads/2018/11/LOGO-NEW-GROUP.jpg'
    },
    {
      name: 'ISM',
      logo: 'https://cdn.prod.website-files.com/64b8f0f0f4cd10cc3d5e387f/651ec72ab981486b2053a67e_ism-logo-p-1600.webp'
    },
    {
      name: 'UCAD',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/8/87/Logo_ucad_2.png'
    },
    {
      name: 'SupInfo',
      logo: 'https://wio.blob.core.windows.net/werecruit/b372eb11-7358-499b-9e33-c1184ab86850.jpg'
    },
    {
      name: 'ESMT',
      logo: 'https://academy.itu.int/sites/default/files/media/image/logoESMT.png'
    }
  ];

  isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      Swiper.use([Navigation, Pagination, Autoplay]);
    }
  }
}
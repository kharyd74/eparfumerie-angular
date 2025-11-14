import { Routes } from '@angular/router';
import { Accueil } from './clients/accueil/accueil';
import { Produits } from './clients/produits/produits';
import { Panier } from './clients/panier/panier';
import { DetailProduits } from './clients/detail-produits/detail-produits';
import { Commandes } from './clients/commandes/commandes';
import { Paiement } from './clients/paiement/paiement';
import { ProduitDetails } from './clients/produit-details/produit-details';
import { Profil } from './clients/profil/profil';


export const routes: Routes = [
  // --- Routes CLIENT ---
  { path: '', redirectTo: 'accueil', pathMatch: 'full' },
  { path: 'accueil', component: Accueil },
  { path: 'produits', component: Produits },
  { path: 'produits/:id', component: ProduitDetails },
  { path: 'detail-produits', component: DetailProduits },
  { path: 'commandes', component: Commandes },
  { path: 'panier', component: Panier },
  { path: 'paiement', component: Paiement },
  { path: 'profil', component: Profil },


  // --- Authentification ---
  { path: 'login', loadComponent: () => import('./login/login').then(m => m.Login) },

  // --- Routes ADMIN ---
  {
    path: 'admin',
    children: [
      { path: '', redirectTo: 'accueilA', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./admin/dashboard/dashboard').then(m => m.Dashboard) },
      { path: 'accueilA', loadComponent: () => import('./admin/accueil/accueil').then(m => m.Accueil) },
      { path: 'produits', loadComponent: () => import('./admin/gestion-produit/gestion-produit').then(m => m.GestionProduit) },
      { path: 'commandes', loadComponent: () => import('./admin/gestion-commandes/gestion-commandes').then(m => m.GestionCommandes) },
      { path: 'factures', loadComponent: () => import('./admin/gestion-factures/gestion-factures').then(m => m.GestionFactures) },
      { path: 'utilisateurs', loadComponent: () => import('./admin/gestion-utilisateurs/gestion-utilisateurs').then(m => m.GestionUtilisateurs) },
    ]
  },

  // --- Fallback ---
  { path: '**', redirectTo: 'accueil' }
];

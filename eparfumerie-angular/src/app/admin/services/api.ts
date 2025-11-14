import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private baseUrl = 'http://localhost:8000/api'; // Adapter si besoin

  constructor(private http: HttpClient) {}

  // --- CATEGORIES ---
  getCategories(): Observable<any> {
    return this.http.get(`${this.baseUrl}/categories`);
  }
  getCategory(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/categories/${id}`);
  }
  createCategory(data: any, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/categories`, data, this.authHeaders(token));
  }
  updateCategory(id: number, data: any, token: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/categories/${id}`, data, this.authHeaders(token));
  }
  deleteCategory(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/categories/${id}`, this.authHeaders(token));
  }

  // --- PRODUITS ---
  getProducts(): Observable<any> {
    return this.http.get(`${this.baseUrl}/products`);
  }
  getProduct(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/products/${id}`);
  }
  createProduct(data: any, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/products`, data, this.authHeaders(token));
  }
  updateProduct(id: number, data: any, token: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/products/${id}`, data, this.authHeaders(token));
  }
  deleteProduct(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/products/${id}`, this.authHeaders(token));
  }

  // --- AUTH ---
  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, credentials);
  }
  logout(token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/logout`, {}, this.authHeaders(token));
  }

  // --- REGISTER ---
  register(data: { name: string; email: string; password: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/register`, data);
  }

  // --- PROFILE ---
  getProfile(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/profile`, this.authHeaders(token));
  }

  // --- COMMANDES ---
  getCommandes(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/commandes`, this.authHeaders(token));
  }
  getCommande(id: number, token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/commandes/${id}`, this.authHeaders(token));
  }
  createCommande(data: any, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/commandes`, data, this.authHeaders(token));
  }
  updateCommande(id: number, data: any, token: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/commandes/${id}`, data, this.authHeaders(token));
  }
  deleteCommande(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/commandes/${id}`, this.authHeaders(token));
  }

  // --- LIGNE COMMANDES ---
  getLigneCommandes(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/ligne-commandes`, this.authHeaders(token));
  }
  getLigneCommande(id: number, token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/ligne-commandes/${id}`, this.authHeaders(token));
  }
  createLigneCommande(data: any, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/ligne-commandes`, data, this.authHeaders(token));
  }
  updateLigneCommande(id: number, data: any, token: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/ligne-commandes/${id}`, data, this.authHeaders(token));
  }
  deleteLigneCommande(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/ligne-commandes/${id}`, this.authHeaders(token));
  }

  // --- FACTURES ---
  getFactures(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/factures`, this.authHeaders(token));
  }
  getFacture(id: number, token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/factures/${id}`, this.authHeaders(token));
  }
  createFacture(data: any, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/factures`, data, this.authHeaders(token));
  }
  updateFacture(id: number, data: any, token: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/factures/${id}`, data, this.authHeaders(token));
  }
  deleteFacture(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/factures/${id}`, this.authHeaders(token));
  }

  // --- Auth headers helper ---
  private authHeaders(token?: string) {
    const authToken = token || localStorage.getItem('token') || '';
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${authToken}`
      })
    };
  }
} 
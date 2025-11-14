import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError } from 'rxjs/operators';

interface AuthState {
  isLoggedIn: boolean;
  userEmail: string | null;
  userId: number | null;
  isAdmin: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://127.0.0.1:8000/api';

  private authState = new BehaviorSubject<AuthState>({
    isLoggedIn: false,
    userEmail: null,
    userId: null,
    isAdmin: false
  });

  constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object) {
    this.checkInitialAuthState();
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('token');
  }

  getProfile(): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.get(`${this.apiUrl}/profile`, { headers });
  }

  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials).pipe(
      catchError(this.handleError)
    );
  }

  register(data: { name: string; email: string; password: string; password_confirmation: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data).pipe(
      catchError(this.handleError)
    );
  }

  logout(): Observable<any> {
    let headers = new HttpHeaders();
    const token = this.getAuthToken();
    if (isPlatformBrowser(this.platformId) && token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.post(`${this.apiUrl}/logout`, {}, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  updateUser(id: number, data: any, token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.put(`${this.apiUrl}/users/${id}`, data, { headers });
  }

  deleteUser(id: number, token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.delete(`${this.apiUrl}/users/${id}`, { headers });
  }

  getCategories(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/categories`).pipe(
      catchError(this.handleError)
    );
  }

  getProducts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/products`).pipe(
      catchError(this.handleError)
    );
  }

  getProductById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/products/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  updateProduct(id: number, data: any, token: string): Observable<any> {
    if (!token) {
      throw new Error('Token d\'authentification manquant');
    }
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`)
                                   .set('Content-Type', 'application/json');
    console.log(`PUT Request: ${this.apiUrl}/products/${id}`, { headers: headers, body: data });
    return this.http.put(`${this.apiUrl}/products/${id}`, data, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getCurrentUser(): Observable<any> {
    let headers = new HttpHeaders();
    const token = this.getAuthToken();
    if (isPlatformBrowser(this.platformId) && token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.get(`${this.apiUrl}/user`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createOrder(order: any): Observable<any> {
    const headers = this.buildAuthHeaders();
    return this.http.post(`${this.apiUrl}/commandes`, order, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  getAllOrders(): Observable<any> {
    const headers = this.buildAuthHeaders();
    return this.http.get<any>(`${this.apiUrl}/commandes`, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createOrderLine(orderLine: any): Observable<any> {
    const headers = this.buildAuthHeaders();
    return this.http.post(`${this.apiUrl}/ligne-commandes`, orderLine, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  createInvoice(invoice: any): Observable<any> {
    const headers = this.buildAuthHeaders();
    return this.http.post(`${this.apiUrl}/factures`, invoice, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  simulateWavePayment(order: any): Observable<any> {
    return new Observable(observer => {
      setTimeout(() => {
        observer.next({ status: 'success', transaction_id: `wave_tx_${Date.now()}` });
        observer.complete();
      }, 1000);
    });
  }

  setAuthState(token: string, user: any) {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    }

    const isAdmin = user?.role === 'admin';
    this.authState.next({
      isLoggedIn: true,
      userEmail: user.email || null,
      userId: user.id || null,
      isAdmin
    });
  }

  clearAuthState() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    this.authState.next({
      isLoggedIn: false,
      userEmail: null,
      userId: null,
      isAdmin: false
    });
  }

  getAuthState(): Observable<AuthState> {
    return this.authState.asObservable();
  }

  private checkInitialAuthState() {
    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');

      if (token && user) {
        try {
          const userData = JSON.parse(user);
          const isAdmin = userData?.role === 'admin';

          this.authState.next({
            isLoggedIn: true,
            userEmail: userData.email || null,
            userId: userData.id || null,
            isAdmin
          });
        } catch (e) {
          this.authState.next({
            isLoggedIn: false,
            userEmail: null,
            userId: null,
            isAdmin: false
          });
        }
      }
    }
  }

  private buildAuthHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    const token = this.getAuthToken();
    if (isPlatformBrowser(this.platformId) && token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Une erreur est survenue';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Erreur client: ${error.error.message}`;
    } else {
      errorMessage = `Erreur serveur ${error.status}: ${error.error?.message || JSON.stringify(error.error) || error.statusText || 'Erreur inconnue'}`;
    }
    console.error('API Error Details:', {
      status: error.status,
      statusText: error.statusText,
      url: error.url,
      error: error.error
    });
    return throwError(() => new Error(errorMessage));
  }

  getCommandes(token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.get(`${this.apiUrl}/commandes`, { headers });
  }

  createCommande(commande: any, token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.post(`${this.apiUrl}/commandes`, commande, { headers });
  }

  updateCommande(id: number, commande: any, token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.put(`${this.apiUrl}/commandes/${id}`, commande, { headers });
  }

  deleteCommande(id: number, token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.delete(`${this.apiUrl}/commandes/${id}`, { headers });
  }

  getUsers(token: string): Observable<any> {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.get(`${this.apiUrl}/users`, { headers });
  }

  private getAuthHeaders(token: string): HttpHeaders {
    return new HttpHeaders().set('Authorization', `Bearer ${token}`);
  }

  getFacturesWithDetails(token: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/factures`, { headers: this.getAuthHeaders(token) });
  }

  updateFacture(id: number, facture: any, token: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/factures/${id}`, facture, { headers: this.getAuthHeaders(token) });
  }

  deleteFacture(id: number, token: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/factures/${id}`, { headers: this.getAuthHeaders(token) });
  }

  createFacture(facture: any, token: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/factures`, facture, { headers: this.getAuthHeaders(token) });
  }
}
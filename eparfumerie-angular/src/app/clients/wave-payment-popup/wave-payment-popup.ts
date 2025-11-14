import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-wave-payment-popup',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  template: `
    <div class="p-6 text-center">
      <h2 class="text-xl font-bold mb-4 mt-5">Paiement avec Wave</h2>
      <p class="mb-4">Scannez le QR Code avec votre application Wave :</p>
      <div class="relative w-48 h-48 mx-auto mb-4">
        <img [src]="qrCodeUrl" alt="QR Code Wave" class="w-full h-full border rounded" />
        <img src="https://play-lh.googleusercontent.com/NgAdQMq9Mu2NTJredx6COxScVB3tp153h_bVKQTXUt9Aou0Lz1PfffaQt5jFN9jlBfo" width="25" height="25"
             class="absolute top-1/2 left-1/2 w-12 h-12 transform -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1 shadow" />
      </div>
      <p class="mb-4">Une fois le paiement effectué, cliquez sur "Valider".</p>
      <div class="flex justify-center gap-4 mb-5">
        <button mat-raised-button color="primary" (click)="validate()" class="btn btn-success me-2">Valider</button>
        <button mat-raised-button color="warn" (click)="cancel()" class="btn btn-danger">Annuler</button>
      </div>
    </div>
  `,
  styles: [`
    .relative { position: relative; }
    .absolute { position: absolute; }
  `]
})
export class WavePaymentPopup {
  qrCodeUrl: string;

  constructor(
    public dialogRef: MatDialogRef<WavePaymentPopup>,
    @Inject(MAT_DIALOG_DATA) public data: { total: number }
  ) {
    // Exemple de contenu QR : ici, on encode juste le montant comme texte
    const content = `Paiement Wave - Montant: ${data.total} FCFA`;

    // API gratuite de génération QR Code (peut être changée si besoin)
    this.qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(content)}`;
  }

  validate() {
    this.dialogRef.close(true);
  }

  cancel() {
    this.dialogRef.close(false);
  }
}

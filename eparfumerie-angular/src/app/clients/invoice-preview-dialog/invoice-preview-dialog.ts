import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-invoice-preview-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule],
  templateUrl: './invoice-preview-dialog.html',
  styleUrls: ['./invoice-preview-dialog.scss']
})
export class InvoicePreviewDialog {
  pdfUrl: SafeResourceUrl;

  constructor(
    public dialogRef: MatDialogRef<InvoicePreviewDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { pdfBase64: string },
    private sanitizer: DomSanitizer
  ) {
    this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(data.pdfBase64);
  }

  onPrint(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-result-popup',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  template: `
    <div class="p-6 w-full max-w-md mx-auto rounded-2xl shadow-lg bg-white dark:bg-gray-800 text-center">
      <div class="flex justify-center items-center mb-4">
        <div 
          class="w-12 h-12 flex items-center justify-center rounded-full"
          [ngClass]="data.success ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'"
        >
          <span class="text-2xl">
            {{ data.success ? '✔' : '✖' }}
          </span>
        </div>
      </div>
      <h2 class="text-2xl font-semibold mb-2" [ngClass]="data.success ? 'text-green-700' : 'text-red-700'">
        {{ data.success ? 'Succès' : 'Erreur' }}
      </h2>
      <p class="text-gray-600 dark:text-gray-300 mb-6">{{ data.message }}</p>
      <button 
        mat-raised-button 
        color="primary" 
        class="w-full py-2"
        (click)="close()"
      >
        Fermer
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 2rem;
    }
  `]
})
export class ResultPopup {
  constructor(
    public dialogRef: MatDialogRef<ResultPopup>,
    @Inject(MAT_DIALOG_DATA) public data: { success: boolean; message: string }
  ) {}

  close() {
    this.dialogRef.close();
  }
}

import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  notify(message: string, tone: 'info' | 'success' | 'error' = 'info'): void {
    this.snackBar.open(message, 'Dismiss', {
      duration: tone === 'error' ? 0 : 5000,
      politeness: tone === 'error' ? 'assertive' : 'polite',
    });
  }
}

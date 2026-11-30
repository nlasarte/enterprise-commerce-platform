import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { CatalogApi, CatalogProduct } from './catalog-api';

type CatalogState =
  | { status: 'loading' }
  | { status: 'loaded'; products: readonly CatalogProduct[] }
  | { status: 'error' };

@Component({
  selector: 'app-catalog-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCardModule],
  templateUrl: './catalog.page.html',
  styleUrl: './catalog.page.scss',
})
export class CatalogPage {
  private readonly api = inject(CatalogApi);
  private readonly reload = new Subject<void>();

  protected readonly state = toSignal(
    this.reload.pipe(
      startWith(undefined),
      switchMap(() =>
        this.api.listProducts().pipe(
          map((products): CatalogState => ({ status: 'loaded', products })),
          catchError(() => of<CatalogState>({ status: 'error' })),
          startWith<CatalogState>({ status: 'loading' }),
        ),
      ),
    ),
    { requireSync: true },
  );

  protected retry(): void {
    this.reload.next();
  }
}

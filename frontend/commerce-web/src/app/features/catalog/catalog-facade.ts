import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { NotificationService } from '../../shared/notification.service';
import { CatalogApi } from './catalog-api';
import { CatalogProduct } from './catalog.models';

type CatalogState =
  | { status: 'loading' }
  | { status: 'loaded'; products: readonly CatalogProduct[] }
  | { status: 'error'; description: string };

@Injectable()
export class CatalogFacade {
  private readonly api = inject(CatalogApi);
  private readonly notifications = inject(NotificationService);
  private readonly reload = new Subject<boolean>();

  readonly state = toSignal(
    this.reload.pipe(
      startWith(false),
      switchMap((isRetry) =>
        this.api.listProducts().pipe(
          map((products): CatalogState => ({ status: 'loaded', products })),
          tap(() => {
            if (isRetry) this.notifications.notify('Catalog reloaded.', 'success');
          }),
          catchError((error: unknown) =>
            of<CatalogState>({
              status: 'error',
              description:
                error instanceof ApiError ? error.message : 'Try loading the products again.',
            }),
          ),
          startWith<CatalogState>({ status: 'loading' }),
        ),
      ),
    ),
    { requireSync: true },
  );

  retry(): void {
    this.reload.next(true);
  }
}

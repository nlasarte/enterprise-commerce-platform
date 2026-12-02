import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Icon } from '../../shared/icon';
import { LoadingIndicator } from '../../shared/loading-indicator';
import { StatePanel } from '../../shared/state-panel';
import { CatalogFacade } from './catalog-facade';

@Component({
  selector: 'app-catalog-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, LoadingIndicator, StatePanel],
  providers: [CatalogFacade],
  templateUrl: './catalog.page.html',
  styleUrl: './catalog.page.scss',
})
export class CatalogPage {
  private readonly facade = inject(CatalogFacade);
  protected readonly state = this.facade.state;
  protected readonly inAdministration =
    inject(ActivatedRoute, { optional: true })?.snapshot.data['workspace'] === 'admin';

  protected retry(heading: HTMLElement): void {
    heading.focus();
    this.facade.retry();
  }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { Icon } from './icon';

interface Breadcrumb {
  readonly label: string;
  readonly commands: readonly string[];
}

function breadcrumbsFor(root: ActivatedRouteSnapshot): Breadcrumb[] {
  const crumbs: Breadcrumb[] = [];
  const segments: string[] = [];

  for (let route = root.firstChild; route; route = route.firstChild) {
    segments.push(...route.url.map((segment) => segment.path));
    // Read the configured label to avoid adding inherited labels a second time.
    const label = route.routeConfig?.data?.['breadcrumb'];
    if (typeof label === 'string') {
      crumbs.push({ label, commands: [...segments] });
    }
  }
  return crumbs;
}

@Component({
  selector: 'app-breadcrumbs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, RouterLink],
  template: `
    @if (crumbs().length) {
      <nav aria-label="Breadcrumb">
        <ol>
          @for (crumb of crumbs(); track $index; let first = $first, last = $last) {
            <li>
              @if (!first) {
                <app-icon name="chevron" />
              }
              @if (last) {
                <span aria-current="page">{{ crumb.label }}</span>
              } @else if (crumb.commands.length) {
                <a [routerLink]="['/', ...crumb.commands]">{{ crumb.label }}</a>
              } @else {
                <span>{{ crumb.label }}</span>
              }
            </li>
          }
        </ol>
      </nav>
    }
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      margin: 0 0 var(--space-5);
      padding: 0;
      color: var(--color-muted);
      font-size: var(--text-sm);
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    [aria-current='page'] {
      color: var(--color-ink);
      font-weight: 600;
    }
  `,
})
export class Breadcrumbs {
  private readonly router = inject(Router);
  protected readonly crumbs = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => breadcrumbsFor(this.router.routerState.snapshot.root)),
    ),
    { initialValue: breadcrumbsFor(this.router.routerState.snapshot.root) },
  );
}

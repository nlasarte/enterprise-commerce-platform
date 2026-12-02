import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { Breadcrumbs } from '../shared/breadcrumbs';
import { Icon } from '../shared/icon';

const adminNavigation = [
  { label: 'Overview', path: '/admin', icon: 'overview' },
  { label: 'Products', path: '/admin/products', icon: 'box' },
] as const;
const storefrontNavigation = [{ label: 'Catalog', path: '/catalog', icon: 'box' }] as const;

const exactPath = {
  paths: 'exact',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
} as const;

@Component({
  selector: 'app-shell-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Breadcrumbs, Icon, RouterLink, RouterLinkActive],
  host: { '(keydown.escape)': 'closeNavigation(toggleButton().nativeElement)' },
  templateUrl: './shell-frame.html',
  styleUrl: './shell-frame.scss',
})
export class ShellFrame {
  readonly mode = input.required<'admin' | 'storefront'>();

  protected readonly isAdmin = computed(() => this.mode() === 'admin');
  protected readonly links = computed(() =>
    this.isAdmin() ? adminNavigation : storefrontNavigation,
  );
  protected readonly mobileOpen = signal(false);
  protected readonly exactPath = exactPath;
  protected readonly toggleButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.mobileOpen.set(false));
  }

  protected closeNavigation(toggle: HTMLButtonElement, event?: Event): void {
    if (
      event instanceof MouseEvent &&
      (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey)
    ) {
      return;
    }
    if (this.mobileOpen()) {
      this.mobileOpen.set(false);
      toggle.focus();
    }
  }
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      <span class="spinner" aria-hidden="true"></span>
      {{ message() }}
    </div>
  `,
  styles: `
    div {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
      min-height: 9rem;
      padding: var(--space-6);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      color: var(--color-muted);
    }

    .spinner {
      width: 1.25rem;
      height: 1.25rem;
      flex: none;
      border: 2px solid var(--color-accent-soft);
      border-block-start-color: var(--color-accent);
      border-radius: 50%;
      animation: spin 0.85s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(1turn);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .spinner {
        animation: none;
      }
    }

    @media (forced-colors: active) {
      .spinner {
        forced-color-adjust: none;
        border-color: GrayText;
        border-block-start-color: CanvasText;
      }
    }
  `,
})
export class LoadingIndicator {
  readonly message = input('Loading…');
}

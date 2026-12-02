import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-state-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @let hasError = kind() === 'error';
    <div class="panel" [class.error]="hasError">
      <div class="message" [attr.role]="hasError ? 'alert' : 'status'">
        <span class="mark"><app-icon [name]="hasError ? 'error' : 'box'" /></span>
        <p class="title">{{ headline() }}</p>
        @if (description()) {
          <p class="description">{{ description() }}</p>
        }
      </div>
      @if (actionLabel(); as label) {
        <button class="action-link" type="button" (click)="action.emit()">{{ label }}</button>
      }
    </div>
  `,
  styles: `
    .panel {
      display: grid;
      justify-items: center;
      gap: var(--space-4);
      padding: var(--space-8) var(--space-4);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      text-align: center;
    }

    .message {
      display: grid;
      justify-items: center;
      gap: var(--space-2);
    }

    .mark {
      display: grid;
      width: 3rem;
      height: 3rem;
      place-items: center;
      border-radius: 0.875rem;
      color: var(--color-accent-strong);
      background: var(--color-accent-soft);
      font-size: 1.25rem;
    }

    .error .mark {
      color: var(--color-error);
      background: var(--color-error-soft);
    }

    .title {
      font-weight: 700;
    }

    .description {
      color: var(--color-muted);
      font-size: var(--text-sm);
    }

    button {
      border: 0;
      cursor: pointer;
    }
  `,
})
export class StatePanel {
  readonly kind = input<'empty' | 'error'>('empty');
  readonly headline = input.required<string>();
  readonly description = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const paths = {
  'up-right': 'M7 17 17 7M7 7h10v10',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  box: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 18v-9m8-4.5L12 12 4 7.5m4-2.25L16 9.75',
  chevron: 'm9 6 6 6-6 6',
  close: 'm6 6 12 12M18 6 6 18',
  error: 'M12 8v4m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  layers: 'm12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  overview: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  store: 'M3 10h18l-2-5H5l-2 5Zm1 0v9h16v-9m-11 9v-6h6v6',
} as const;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: ':host { display: inline-flex; flex: none; width: 1.25em; height: 1.25em; }',
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
    >
      <path [attr.d]="paths[name()]" />
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<keyof typeof paths>();
  protected readonly paths = paths;
}

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="content" class="page" tabindex="-1">
      <h1>Administration</h1>
      <p>No administration tools are available yet.</p>
    </main>
  `,
})
export class AdminLayout {}

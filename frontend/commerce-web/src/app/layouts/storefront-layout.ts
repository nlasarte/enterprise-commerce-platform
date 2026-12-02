import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ShellFrame } from './shell-frame';

@Component({
  selector: 'app-storefront-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ShellFrame],
  template: '<app-shell-frame mode="storefront"><router-outlet /></app-shell-frame>',
})
export class StorefrontLayout {}

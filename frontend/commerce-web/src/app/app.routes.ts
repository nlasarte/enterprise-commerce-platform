import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'admin',
    data: { breadcrumb: 'Administration' },
    loadComponent: () => import('./layouts/admin-layout').then((layout) => layout.AdminLayout),
    loadChildren: () =>
      import('./features/admin/admin.routes').then((feature) => feature.adminRoutes),
  },
  {
    path: '',
    data: { breadcrumb: 'Storefront' },
    loadComponent: () =>
      import('./layouts/storefront-layout').then((layout) => layout.StorefrontLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'catalog' },
      {
        path: 'catalog',
        loadChildren: () =>
          import('./features/catalog/catalog.routes').then((feature) => feature.catalogRoutes),
      },
    ],
  },
  { path: '**', redirectTo: 'catalog' },
];

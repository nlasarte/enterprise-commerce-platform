import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'admin',
    title: 'Administration | Enterprise Commerce',
    loadComponent: () => import('./layouts/admin-layout').then((layout) => layout.AdminLayout),
  },
  {
    path: '',
    loadComponent: () =>
      import('./layouts/storefront-layout').then((layout) => layout.StorefrontLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'catalog' },
      {
        path: 'catalog',
        title: 'Product catalog | Enterprise Commerce',
        loadComponent: () =>
          import('./features/catalog/catalog.page').then((page) => page.CatalogPage),
      },
    ],
  },
  { path: '**', redirectTo: 'catalog' },
];

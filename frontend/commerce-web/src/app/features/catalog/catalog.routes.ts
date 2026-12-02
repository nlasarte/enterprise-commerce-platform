import { Routes } from '@angular/router';

export const catalogRoutes: Routes = [
  {
    path: '',
    title: 'Product catalog | Enterprise Commerce',
    data: { breadcrumb: 'Catalog' },
    loadComponent: () => import('./catalog.page').then((page) => page.CatalogPage),
  },
];

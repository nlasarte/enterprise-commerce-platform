import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Administration | Enterprise Commerce',
    loadComponent: () => import('./admin.page').then((page) => page.AdminPage),
  },
  {
    path: 'products',
    title: 'Products | Enterprise Commerce Administration',
    data: { breadcrumb: 'Products', workspace: 'admin' },
    loadComponent: () => import('../catalog/catalog.page').then((page) => page.CatalogPage),
  },
];

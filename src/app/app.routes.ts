import { Routes } from '@angular/router';

import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { LeadDetailComponent } from './pages/leads/lead-detail/lead-detail.component';
import { LeadListComponent } from './pages/leads/lead-list/lead-list.component';
import { NeighborhoodFormComponent } from './pages/neighborhoods/neighborhood-form/neighborhood-form.component';
import { NeighborhoodListComponent } from './pages/neighborhoods/neighborhood-list/neighborhood-list.component';
import { PropertyFormComponent } from './pages/properties/property-form/property-form.component';
import { PropertyListComponent } from './pages/properties/property-list/property-list.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent },
  { path: 'properties', component: PropertyListComponent },
  { path: 'properties/new', component: PropertyFormComponent },
  { path: 'properties/:id/edit', component: PropertyFormComponent },
  { path: 'neighborhoods', component: NeighborhoodListComponent },
  { path: 'neighborhoods/new', component: NeighborhoodFormComponent },
  { path: 'neighborhoods/:area/edit', component: NeighborhoodFormComponent },
  { path: 'leads', component: LeadListComponent },
  { path: 'leads/:phone', component: LeadDetailComponent },
  { path: '**', redirectTo: '' },
];

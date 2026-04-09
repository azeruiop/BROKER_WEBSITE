import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import {
  Bot,
  Building2,
  Bus,
  GraduationCap,
  LandPlot,
  LucideAngularModule,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-angular';

import { ApiService, Neighborhood } from '../../../services/api.service';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-neighborhood-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    LucideAngularModule,
  ],
  templateUrl: './neighborhood-list.component.html',
  styleUrl: './neighborhood-list.component.css',
})
export class NeighborhoodListComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  readonly icons = {
    add: Plus,
    search: Search,
    edit: Pencil,
    delete: Trash2,
    emptyNeighborhood: Building2,
    location: MapPin,
    lifestyle: Users,
    amenities: ShoppingBag,
    schools: GraduationCap,
    transport: Bus,
    price: TrendingUp,
    foreign: LandPlot,
    developer: Building2,
    ai: Bot,
    aiContext: Sparkles,
  };

  private readonly areaPalette = [
    '#3d5a80', '#4a7a6d', '#6b5272', '#4e6a58',
    '#5a5070', '#2e6b78', '#7a5a40', '#4a6a5a',
  ];

  getAreaInitial(area: string): string {
    return (area || '?').charAt(0).toUpperCase();
  }

  getAreaColor(area: string): string {
    const code = [...(area || 'X')].reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return this.areaPalette[code % this.areaPalette.length];
  }

  neighborhoods: Neighborhood[] = [];
  filteredNeighborhoods: Neighborhood[] = [];
  selectedNeighborhood: Neighborhood | null = null;
  searchTerm = '';

  constructor(
    private readonly api: ApiService,
    private readonly dialog: MatDialog,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.loadNeighborhoods(true);
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private startAutoRefresh(): void {
    this.refreshTimer = setInterval(() => {
      this.loadNeighborhoods(false);
    }, environment.refreshIntervalsMs.neighborhoodList);
  }

  private loadNeighborhoods(showErrorToast: boolean): void {
    const selectedArea = this.selectedNeighborhood?.area;
    console.log('[API][NeighborhoodList] GET /api/admin/neighborhoods - request');
    this.api.getNeighborhoods().subscribe({
      next: (data) => {
        console.log('[API][NeighborhoodList] GET /api/admin/neighborhoods - success', data);
        this.neighborhoods = data;
        this.applyFilters();
        this.selectedNeighborhood = selectedArea
          ? this.filteredNeighborhoods.find((item) => item.area === selectedArea) || this.filteredNeighborhoods[0] || null
          : this.filteredNeighborhoods[0] || null;
      },
      error: (error) => {
        console.error('[API][NeighborhoodList] GET /api/admin/neighborhoods - error', error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load neighborhoods', 'Close', { duration: 3000 });
          this.selectedNeighborhood = null;
        }
      },
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredNeighborhoods = this.neighborhoods.filter((neighborhood) => {
      return !term
        || neighborhood.area.toLowerCase().includes(term)
        || (neighborhood.city || '').toLowerCase().includes(term);
    });

    if (this.selectedNeighborhood && !this.filteredNeighborhoods.some((item) => item.area === this.selectedNeighborhood?.area)) {
      this.selectedNeighborhood = this.filteredNeighborhoods[0] || null;
    }
  }

  selectNeighborhood(neighborhood: Neighborhood): void {
    this.selectedNeighborhood = neighborhood;
  }

  onDelete(neighborhood: Neighborhood): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Delete neighborhood "${neighborhood.area}"?` },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      console.log('[API][NeighborhoodList] DELETE /api/admin/neighborhoods/:area - request', neighborhood.area);
      this.api.deleteNeighborhood(neighborhood.area).subscribe({
        next: () => {
          console.log('[API][NeighborhoodList] DELETE /api/admin/neighborhoods/:area - success', neighborhood.area);
          this.snackBar.open('Neighborhood deleted', 'Close', { duration: 2500 });
          this.loadNeighborhoods(true);
        },
        error: (error) => {
          console.error('[API][NeighborhoodList] DELETE /api/admin/neighborhoods/:area - error', neighborhood.area, error);
          this.snackBar.open('Failed to delete neighborhood', 'Close', { duration: 3000 });
        },
      });
    });
  }
}

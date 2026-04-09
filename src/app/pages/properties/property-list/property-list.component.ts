import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import {
  BadgeDollarSign,
  Building2,
  CircleDot,
  Grid3X3,
  Hash,
  LucideAngularModule,
  MapPin,
  Pencil,
  Plus,
  Settings,
  Table2,
  Tag,
  Trash2,
  Upload,
} from 'lucide-angular';

import { ApiService, Property } from '../../../services/api.service';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-property-list',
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
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    LucideAngularModule,
  ],
  templateUrl: './property-list.component.html',
  styleUrl: './property-list.component.css',
})
export class PropertyListComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  readonly icons = {
    upload: Upload,
    add: Plus,
    table: Table2,
    grid: Grid3X3,
    edit: Pencil,
    delete: Trash2,
    emptyProperty: Building2,
    colId: Hash,
    colProperty: Building2,
    colArea: MapPin,
    colType: Tag,
    colPrice: BadgeDollarSign,
    colStatus: CircleDot,
    colActions: Settings,
  };

  displayedColumns: string[] = ['id', 'title', 'area', 'purpose', 'price_omr', 'is_active', 'actions'];
  properties: Property[] = [];
  filteredProperties: Property[] = [];
  viewMode: 'table' | 'grid' = 'table';
  searchTerm = '';
  purposeFilter = 'all';
  activeFilter = 'all';

  constructor(
    private readonly api: ApiService,
    private readonly dialog: MatDialog,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.loadProperties(true);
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
      this.loadProperties(false);
    }, environment.refreshIntervalsMs.propertyList);
  }

  private loadProperties(showErrorToast: boolean): void {
    console.log('[API][PropertyList] GET /api/admin/properties - request');
    this.api.getProperties().subscribe({
      next: (data) => {
        console.log('[API][PropertyList] GET /api/admin/properties - success', data);
        this.properties = data;
        this.applyFilters();
      },
      error: (error) => {
        console.error('[API][PropertyList] GET /api/admin/properties - error', error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load properties', 'Close', { duration: 3000 });
        }
      },
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredProperties = this.properties.filter((property) => {
      const matchesSearch = !term
        || property.title.toLowerCase().includes(term)
        || property.area.toLowerCase().includes(term);
      const matchesPurpose = this.purposeFilter === 'all' || property.purpose === this.purposeFilter;
      const matchesActive = this.activeFilter === 'all'
        || (this.activeFilter === 'active' && property.is_active)
        || (this.activeFilter === 'inactive' && !property.is_active);

      return matchesSearch && matchesPurpose && matchesActive;
    });
  }

  onDelete(property: Property): void {
    if (!property.id) {
      return;
    }

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Delete property "${property.title}"?` },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      console.log('[API][PropertyList] DELETE /api/admin/properties/:id - request', property.id);
      this.api.deleteProperty(property.id as string).subscribe({
        next: () => {
          console.log('[API][PropertyList] DELETE /api/admin/properties/:id - success', property.id);
          this.snackBar.open('Property deleted', 'Close', { duration: 2500 });
          this.loadProperties(true);
        },
        error: (error) => {
          console.error('[API][PropertyList] DELETE /api/admin/properties/:id - error', property.id, error);
          this.snackBar.open('Failed to delete property', 'Close', { duration: 3000 });
        },
      });
    });
  }
}

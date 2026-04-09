import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService, Neighborhood } from '../../../services/api.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-neighborhood-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
  ],
  templateUrl: './neighborhood-form.component.html',
  styleUrl: './neighborhood-form.component.css',
})
export class NeighborhoodFormComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  isEditMode = false;
  private areaKey = '';

  form = this.fb.nonNullable.group({
    area: ['', [Validators.required, Validators.maxLength(120)]],
    city: ['', [Validators.required]],
    description: [''],
    lifestyle: [''],
    amenities: [''],
    schools: [''],
    transport: [''],
    price_range_omr: [''],
    foreign_zones: [''],
    developer_projects: [''],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const areaParam = this.route.snapshot.paramMap.get('area');
    if (!areaParam) {
      return;
    }

    this.isEditMode = true;
    this.areaKey = areaParam;
    this.loadNeighborhood(this.areaKey, true);
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private startAutoRefresh(): void {
    if (!this.areaKey) {
      return;
    }

    this.refreshTimer = setInterval(() => {
      if (this.form.dirty) {
        return;
      }
      this.loadNeighborhood(this.areaKey, false);
    }, environment.refreshIntervalsMs.neighborhoodForm);
  }

  private loadNeighborhood(areaKey: string, showErrorToast: boolean): void {
    console.log('[API][NeighborhoodForm] GET /api/admin/neighborhoods/:area - request', this.areaKey);
    this.api.getNeighborhood(areaKey).subscribe({
      next: (neighborhood) => {
        console.log('[API][NeighborhoodForm] GET /api/admin/neighborhoods/:area - success', neighborhood);
        this.form.patchValue({
          area: neighborhood.area,
          city: neighborhood.city || '',
          description: neighborhood.description || '',
          lifestyle: neighborhood.lifestyle || '',
          amenities: neighborhood.amenities || '',
          schools: neighborhood.schools || '',
          transport: neighborhood.transport || '',
          price_range_omr: neighborhood.price_range_omr || '',
          foreign_zones: neighborhood.foreign_zones || '',
          developer_projects: neighborhood.developer_projects || '',
        });
        this.form.markAsPristine();
      },
      error: (error) => {
        console.error('[API][NeighborhoodForm] GET /api/admin/neighborhoods/:area - error', this.areaKey, error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load neighborhood', 'Close', { duration: 3000 });
        }
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue() as Neighborhood;
    console.log(
      `[API][NeighborhoodForm] ${this.isEditMode ? 'PUT /api/admin/neighborhoods/:area' : 'POST /api/admin/neighborhoods'} - request`,
      payload,
    );
    const request$ = this.isEditMode
      ? this.api.updateNeighborhood(this.areaKey, payload)
      : this.api.createNeighborhood(payload);

    request$.subscribe({
      next: (response) => {
        console.log(
          `[API][NeighborhoodForm] ${this.isEditMode ? 'PUT /api/admin/neighborhoods/:area' : 'POST /api/admin/neighborhoods'} - success`,
          response,
        );
        this.form.markAsPristine();
        this.snackBar.open(`Neighborhood ${this.isEditMode ? 'updated' : 'created'} successfully`, 'Close', { duration: 2500 });
        this.router.navigate(['/neighborhoods']);
      },
      error: (error) => {
        console.error(
          `[API][NeighborhoodForm] ${this.isEditMode ? 'PUT /api/admin/neighborhoods/:area' : 'POST /api/admin/neighborhoods'} - error`,
          error,
        );
        this.snackBar.open('Failed to save neighborhood', 'Close', { duration: 3000 });
      },
    });
  }
}

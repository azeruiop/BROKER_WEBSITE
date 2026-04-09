import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService, Property } from '../../../services/api.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-property-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  templateUrl: './property-form.component.html',
  styleUrl: './property-form.component.css',
})
export class PropertyFormComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  isEditMode = false;
  private propertyId?: string;

  form = this.fb.nonNullable.group({
    id: ['', [Validators.required]],
    title: ['', [Validators.required, Validators.maxLength(150)]],
    city: ['', [Validators.required]],
    area: ['', [Validators.required]],
    purpose: ['buy', [Validators.required]],
    property_type: ['apartment', [Validators.required]],
    price_omr: [0, [Validators.required, Validators.min(0)]],
    bedrooms: [null as number | null],
    foreign_allowed: [true],
    project_type: ['Freehold'],
    description: [''],
    link: [''],
    image_url: [''],
    image_urls: [''],
    developer: [''],
    amenities: [''],
    is_active: [true],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      return;
    }

    this.isEditMode = true;
    this.propertyId = idParam;
    this.loadProperty(idParam, true);
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private startAutoRefresh(): void {
    if (!this.propertyId) {
      return;
    }

    this.refreshTimer = setInterval(() => {
      if (this.form.dirty) {
        return;
      }
      this.loadProperty(this.propertyId as string, false);
    }, environment.refreshIntervalsMs.propertyForm);
  }

  private loadProperty(idParam: string, showErrorToast: boolean): void {
    console.log('[API][PropertyForm] GET /api/admin/properties/:id - request', idParam);
    this.api.getProperty(idParam).subscribe({
      next: (property) => {
        console.log('[API][PropertyForm] GET /api/admin/properties/:id - success', property);
        this.form.patchValue({
          id: property.id || '',
          title: property.title,
          city: property.city || '',
          area: property.area,
          purpose: (property.purpose as 'buy' | 'rent') || 'buy',
          property_type: property.property_type || 'apartment',
          price_omr: property.price_omr,
          bedrooms: property.bedrooms ?? null,
          foreign_allowed: Boolean(property.foreign_allowed),
          project_type: property.project_type || 'Freehold',
          description: property.description || '',
          link: property.link || '',
          image_url: property.image_url || '',
          image_urls: (property.image_urls || []).join(', '),
          developer: property.developer || '',
          amenities: property.amenities || '',
          is_active: property.is_active,
        });
        this.form.markAsPristine();
      },
      error: (error) => {
        console.error('[API][PropertyForm] GET /api/admin/properties/:id - error', idParam, error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load property', 'Close', { duration: 3000 });
        }
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.buildPayload();
    console.log(
      `[API][PropertyForm] ${this.isEditMode ? 'PUT /api/admin/properties/:id' : 'POST /api/admin/properties'} - request`,
      payload,
    );
    const request$ = this.isEditMode && this.propertyId
      ? this.api.updateProperty(this.propertyId, payload)
      : this.api.createProperty(payload);

    request$.subscribe({
      next: (response) => {
        console.log(
          `[API][PropertyForm] ${this.isEditMode ? 'PUT /api/admin/properties/:id' : 'POST /api/admin/properties'} - success`,
          response,
        );
        this.form.markAsPristine();
        this.snackBar.open(`Property ${this.isEditMode ? 'updated' : 'created'} successfully`, 'Close', { duration: 2500 });
        this.router.navigate(['/properties']);
      },
      error: (error) => {
        console.error(
          `[API][PropertyForm] ${this.isEditMode ? 'PUT /api/admin/properties/:id' : 'POST /api/admin/properties'} - error`,
          error,
        );
        this.snackBar.open('Failed to save property', 'Close', { duration: 3000 });
      },
    });
  }

  private buildPayload(): Property {
    const value = this.form.getRawValue();
    const imageUrls = value.image_urls
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    return {
      id: value.id,
      title: value.title,
      city: value.city,
      area: value.area,
      purpose: value.purpose,
      property_type: value.property_type,
      price_omr: Number(value.price_omr),
      bedrooms: value.bedrooms,
      foreign_allowed: value.foreign_allowed,
      project_type: value.project_type,
      description: value.description,
      link: value.link,
      image_url: value.image_url,
      image_urls: imageUrls,
      developer: value.developer,
      amenities: value.amenities,
      is_active: value.is_active,
    };
  }
}

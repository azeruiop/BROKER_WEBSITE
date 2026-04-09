import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApiService } from '../../../services/api.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-lead-detail',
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
  templateUrl: './lead-detail.component.html',
  styleUrl: './lead-detail.component.css',
})
export class LeadDetailComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private phone = '';

  form = this.fb.nonNullable.group({
    phone: ['', [Validators.required]],
    name: ['', [Validators.required]],
    status: ['new', [Validators.required]],
    temperature: ['cold', [Validators.required]],
    budget: [null as number | null],
    area: [''],
    property_id: [null as number | null],
    message: [''],
    notes: [''],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.phone = this.route.snapshot.paramMap.get('phone') || '';
    if (!this.phone) {
      return;
    }

    this.loadLead(true);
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
      if (this.form.dirty) {
        return;
      }
      this.loadLead(false);
    }, environment.refreshIntervalsMs.leadDetail);
  }

  private loadLead(showErrorToast: boolean): void {
    console.log('[API][LeadDetail] GET /api/admin/leads/:phone - request', this.phone);
    this.api.getLead(this.phone).subscribe({
      next: (lead) => {
        console.log('[API][LeadDetail] GET /api/admin/leads/:phone - success', lead);
        this.form.patchValue({
          phone: lead.phone,
          name: lead.name,
          status: lead.status,
          temperature: lead.temperature,
          budget: lead.budget ?? null,
          area: lead.area || '',
          property_id: lead.property_id ?? null,
          message: lead.message || '',
          notes: lead.last_summary || lead.notes || '',
        });
        this.form.markAsPristine();
      },
      error: (error) => {
        console.error('[API][LeadDetail] GET /api/admin/leads/:phone - error', this.phone, error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load lead detail', 'Close', { duration: 3000 });
        }
      },
    });
  }

  onSubmit(): void {
    if (!this.phone || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();

    const requestPayload = {
      status: payload.status,
      temperature: payload.temperature,
      last_summary: payload.notes || payload.message || '',
    };
    console.log('[API][LeadDetail] PUT /api/admin/leads/:phone - request', this.phone, requestPayload);

    this.api.updateLead(this.phone, {
      ...requestPayload,
    }).subscribe({
      next: (response) => {
        console.log('[API][LeadDetail] PUT /api/admin/leads/:phone - success', this.phone, response);
        this.form.markAsPristine();
        this.snackBar.open('Lead updated successfully', 'Close', { duration: 2500 });
      },
      error: (error) => {
        console.error('[API][LeadDetail] PUT /api/admin/leads/:phone - error', this.phone, error);
        this.snackBar.open('Failed to update lead', 'Close', { duration: 3000 });
      },
    });
  }

  formatPhoneDisplay(phone: string): string {
    const digits = (phone || '').replace(/\D/g, '');
    if (!digits) {
      return phone;
    }

    let country = '';
    let local = digits;

    if (digits.length > 8) {
      const ccLength = digits.length - 8;
      country = digits.slice(0, ccLength);
      local = digits.slice(ccLength);
    }

    const localParts = local.match(/.{1,4}/g) || [local];
    const localFormatted = localParts.join(' ');

    return country ? `+${country} ${localFormatted}` : localFormatted;
  }
}

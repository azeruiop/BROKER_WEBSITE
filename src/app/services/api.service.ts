import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import { environment } from '../../environments/environment';

export interface DashboardCounts {
  properties: number;
  neighborhoods: number;
  leads: number;
}

export interface Property {
  id?: string;
  title: string;
  city?: string;
  area: string;
  purpose: 'buy' | 'rent' | string;
  property_type?: 'apartment' | 'villa' | 'studio' | 'townhouse' | 'office' | 'land' | 'unknown' | string;
  price_omr: number;
  bedrooms?: number | null;
  bathrooms?: number | null;
  size?: number | null;
  foreign_allowed?: boolean;
  project_type?: string;
  furnished?: boolean;
  description?: string;
  link?: string;
  image_url?: string;
  image_urls?: string[];
  developer?: string;
  amenities?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Neighborhood {
  area: string;
  city?: string;
  description?: string;
  lifestyle?: string;
  amenities?: string;
  schools?: string;
  transport?: string;
  price_range_omr?: string;
  foreign_zones?: string;
  developer_projects?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Lead {
  phone: string;
  name: string;
  status: 'new' | 'engaged' | 'hot' | 'handed_off' | 'closed' | string;
  temperature: 'cold' | 'warm' | 'hot' | string;
  purpose?: 'buy' | 'rent' | 'unknown' | string;
  property_type?: 'apartment' | 'villa' | 'studio' | 'townhouse' | 'office' | 'land' | 'unknown' | string;
  residency?: 'omani' | 'gcc' | 'expat' | 'unknown' | string;
  budget?: number | null;
  area?: string;
  property_id?: number | null;
  last_summary?: string;
  message?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ConversationSummary {
  phone: string;
  count: number;
}

export interface ConversationMessage {
  id: number;
  role: 'user' | 'assistant' | string;
  content: string;
  created_at: string;
}

export interface ConversationThread {
  phone: string;
  count: number;
  messages: ConversationMessage[];
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly baseUrl = this.buildBaseUrl(environment.apiUrl);
  private readonly adminBaseUrl = `${this.baseUrl}/api/admin`;

  constructor(private readonly http: HttpClient) {}

  getAdminToken(): string {
    return localStorage.getItem('adminToken') || environment.adminToken;
  }

  setAdminToken(token: string): void {
    localStorage.setItem('adminToken', token);
  }

  private get authHeaders(): HttpHeaders {
    return new HttpHeaders({
      'X-Admin-Token': this.getAdminToken(),
      'Content-Type': 'application/json',
    });
  }

  private buildBaseUrl(raw: string): string {
    if (!raw) {
      return '';
    }

    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }

  getDashboardCounts(): Observable<DashboardCounts> {
    return forkJoin({
      properties: this.getProperties(),
      neighborhoods: this.getNeighborhoods(),
      leads: this.getLeads(),
    }).pipe(
      map((res) => ({
        properties: res.properties.length,
        neighborhoods: res.neighborhoods.length,
        leads: res.leads.length,
      })),
    );
  }

  // Properties
  getProperties(): Observable<Property[]> {
    return this.http.get<unknown>(`${this.adminBaseUrl}/properties`, { headers: this.authHeaders })
      .pipe(map((rows) => this.toArray<Property>(rows).map((row) => this.normalizeProperty(row))));
  }

  getProperty(id: string): Observable<Property> {
    return this.http.get<Property>(`${this.adminBaseUrl}/properties/${encodeURIComponent(id)}`, { headers: this.authHeaders })
      .pipe(map((row) => this.normalizeProperty(row)));
  }

  createProperty(payload: Property): Observable<Property> {
    return this.http.post<Property>(`${this.adminBaseUrl}/properties`, payload, { headers: this.authHeaders });
  }

  updateProperty(id: string, payload: Partial<Property>): Observable<Property> {
    return this.http.put<Property>(`${this.adminBaseUrl}/properties/${encodeURIComponent(id)}`, payload, { headers: this.authHeaders });
  }

  deleteProperty(id: string): Observable<void> {
    return this.http.delete<void>(`${this.adminBaseUrl}/properties/${encodeURIComponent(id)}`, { headers: this.authHeaders });
  }

  // Neighborhoods
  getNeighborhoods(): Observable<Neighborhood[]> {
    return this.http.get<unknown>(`${this.adminBaseUrl}/neighborhoods`, { headers: this.authHeaders })
      .pipe(map((rows) => this.toArray<Neighborhood>(rows).map((row) => this.normalizeNeighborhood(row))));
  }

  getNeighborhood(area: string): Observable<Neighborhood> {
    return this.getNeighborhoods().pipe(
      map((rows) => {
        const found = rows.find((item) => item.area?.toLowerCase() === area.toLowerCase());
        if (!found) {
          throw new Error(`Neighborhood not found: ${area}`);
        }
        return found;
      }),
    );
  }

  createNeighborhood(payload: Neighborhood): Observable<Neighborhood> {
    return this.http.post<Neighborhood>(`${this.adminBaseUrl}/neighborhoods`, payload, { headers: this.authHeaders });
  }

  updateNeighborhood(area: string, payload: Partial<Neighborhood>): Observable<Neighborhood> {
    return this.http.put<Neighborhood>(`${this.adminBaseUrl}/neighborhoods/${encodeURIComponent(area)}`, payload, { headers: this.authHeaders });
  }

  deleteNeighborhood(area: string): Observable<void> {
    return this.http.delete<void>(`${this.adminBaseUrl}/neighborhoods/${encodeURIComponent(area)}`, { headers: this.authHeaders });
  }

  // Leads
  getLeads(): Observable<Lead[]> {
    return this.http.get<unknown>(`${this.adminBaseUrl}/leads`, { headers: this.authHeaders })
      .pipe(map((rows) => this.toArray<Lead>(rows).map((row) => this.normalizeLead(row))));
  }

  getLead(phone: string): Observable<Lead> {
    return this.http.get<Lead>(`${this.adminBaseUrl}/leads/${encodeURIComponent(phone)}`, { headers: this.authHeaders })
      .pipe(map((row) => this.normalizeLead(row)));
  }

  updateLead(phone: string, payload: Partial<Lead>): Observable<Lead> {
    return this.http.put<Lead>(`${this.adminBaseUrl}/leads/${encodeURIComponent(phone)}`, payload, { headers: this.authHeaders });
  }

  deleteLead(phone: string): Observable<void> {
    return this.http.delete<void>(`${this.adminBaseUrl}/leads/${encodeURIComponent(phone)}`, { headers: this.authHeaders });
  }

  // Conversations
  getConversations(): Observable<ConversationSummary[]> {
    return this.http.get<unknown>(`${this.adminBaseUrl}/conversations`, { headers: this.authHeaders })
      .pipe(map((rows) => this.toArray<ConversationSummary>(rows)));
  }

  getConversation(phone: string): Observable<ConversationThread> {
    return this.http.get<ConversationThread>(`${this.adminBaseUrl}/conversations/${encodeURIComponent(phone)}`, { headers: this.authHeaders });
  }

  deleteConversation(phone: string): Observable<void> {
    return this.http.delete<void>(`${this.adminBaseUrl}/conversations/${encodeURIComponent(phone)}`, { headers: this.authHeaders });
  }

  // System (no auth required)
  getServiceStatus(): Observable<unknown> {
    return this.http.get(this.baseUrl);
  }

  getHealth(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/health`);
  }

  private normalizeProperty(raw: Property): Property {
    const anyRow = raw as unknown as Record<string, unknown>;
    const priceOmr = Number(anyRow['price_omr'] ?? anyRow['price'] ?? 0);

    return {
      ...raw,
      id: String(anyRow['id'] ?? ''),
      purpose: String(anyRow['purpose'] ?? 'buy'),
      area: String(anyRow['area'] ?? ''),
      city: String(anyRow['city'] ?? ''),
      price_omr: Number.isNaN(priceOmr) ? 0 : priceOmr,
      is_active: Boolean(anyRow['is_active'] ?? true),
      furnished: Boolean(anyRow['furnished'] ?? false),
    };
  }

  private normalizeNeighborhood(raw: Neighborhood): Neighborhood {
    const anyRow = raw as unknown as Record<string, unknown>;
    return {
      ...raw,
      area: String(anyRow['area'] ?? anyRow['name'] ?? ''),
      city: String(anyRow['city'] ?? ''),
      description: String(anyRow['description'] ?? ''),
      is_active: Boolean(anyRow['is_active'] ?? true),
    };
  }

  private normalizeLead(raw: Lead): Lead {
    const anyRow = raw as unknown as Record<string, unknown>;
    const normalizedStatus = String(anyRow['status'] ?? 'new');
    const normalizedTemperature = String(anyRow['temperature'] ?? 'cold');

    return {
      ...raw,
      phone: String(anyRow['phone'] ?? ''),
      name: String(anyRow['name'] ?? anyRow['full_name'] ?? 'Unknown lead'),
      status: normalizedStatus,
      temperature: normalizedTemperature,
      budget: Number(anyRow['budget'] ?? anyRow['budget_omr'] ?? 0) || null,
      area: String(anyRow['area'] ?? ''),
      last_summary: String(anyRow['last_summary'] ?? ''),
    };
  }

  private toArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) {
      return value as T[];
    }

    if (!value || typeof value !== 'object') {
      return [];
    }

    const obj = value as Record<string, unknown>;
    const knownArrayKeys = ['items', 'data', 'results', 'rows', 'properties', 'leads', 'neighborhoods', 'conversations'];
    for (const key of knownArrayKeys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as T[];
      }
    }

    return Object.values(obj)
      .filter((item) => item && typeof item === 'object') as T[];
  }
}

import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import {
  Bot,
  Download,
  Ellipsis,
  FileText,
  LucideAngularModule,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  User,
  UserPlus,
} from 'lucide-angular';

import { ApiService, ConversationThread, Lead } from '../../../services/api.service';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-lead-list',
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
    MatMenuModule,
    MatSelectModule,
    MatSnackBarModule,
    LucideAngularModule,
  ],
  templateUrl: './lead-list.component.html',
  styleUrl: './lead-list.component.css',
})
export class LeadListComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  @ViewChild('conversationScroll') private conversationScroll?: ElementRef<HTMLDivElement>;

  readonly icons = {
    export: Download,
    addLead: UserPlus,
    search: Search,
    whatsapp: MessageCircle,
    conversation: MessageCircle,
    emptyLead: Phone,
    menu: Ellipsis,
    delete: Trash2,
    client: User,
    assistant: Bot,
    summary: FileText,
  };

  leads: Lead[] = [];
  filteredLeads: Lead[] = [];
  selectedLead: Lead | null = null;
  selectedConversation: ConversationThread | null = null;
  searchTerm = '';
  statusFilter = 'all';
  temperatureFilter = 'all';

  constructor(
    private readonly api: ApiService,
    private readonly dialog: MatDialog,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.loadLeads(true);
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
      this.loadLeads(false);
    }, environment.refreshIntervalsMs.leadList);
  }

  private loadLeads(showErrorToast: boolean): void {
    const selectedPhone = this.selectedLead?.phone;
    console.log('[API][LeadList] GET /api/admin/leads - request');
    this.api.getLeads().subscribe({
      next: (data) => {
        console.log('[API][LeadList] GET /api/admin/leads - success', data);
        this.leads = data;
        this.applyFilters();
        this.selectedLead = selectedPhone
          ? this.filteredLeads.find((lead) => lead.phone === selectedPhone) || this.filteredLeads[0] || null
          : this.filteredLeads[0] || null;
        this.loadSelectedConversation(showErrorToast);
      },
      error: (error) => {
        console.error('[API][LeadList] GET /api/admin/leads - error', error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load leads', 'Close', { duration: 3000 });
          this.selectedLead = null;
          this.selectedConversation = null;
        }
      },
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredLeads = this.leads.filter((lead) => {
      const matchesSearch = !term
        || lead.name.toLowerCase().includes(term)
        || lead.phone.toLowerCase().includes(term)
        || (lead.area || '').toLowerCase().includes(term);

      const matchesStatus = this.statusFilter === 'all' || lead.status === this.statusFilter;
      const matchesTemperature = this.temperatureFilter === 'all' || lead.temperature === this.temperatureFilter;

      return matchesSearch && matchesStatus && matchesTemperature;
    });

    if (this.selectedLead && !this.filteredLeads.some((lead) => lead.phone === this.selectedLead?.phone)) {
      this.selectedLead = this.filteredLeads[0] || null;
      this.loadSelectedConversation(true);
    }
  }

  selectLead(lead: Lead): void {
    this.selectedLead = lead;
    this.loadSelectedConversation(true);
  }

  private loadSelectedConversation(showErrorToast: boolean): void {
    if (!this.selectedLead?.phone) {
      this.selectedConversation = null;
      return;
    }

    console.log('[API][LeadList] GET /api/admin/conversations/:phone - request', this.selectedLead.phone);
    this.api.getConversation(this.selectedLead.phone).subscribe({
      next: (conversation) => {
        console.log('[API][LeadList] GET /api/admin/conversations/:phone - success', conversation);
        this.selectedConversation = conversation;
        this.scrollConversationToBottom();
      },
      error: (error) => {
        console.error('[API][LeadList] GET /api/admin/conversations/:phone - error', this.selectedLead?.phone, error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load conversation', 'Close', { duration: 2500 });
        }
        this.selectedConversation = null;
      },
    });
  }

  onDelete(lead: Lead): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Delete lead ${lead.phone}?` },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      console.log('[API][LeadList] DELETE /api/admin/leads/:phone - request', lead.phone);
      this.api.deleteLead(lead.phone).subscribe({
        next: () => {
          console.log('[API][LeadList] DELETE /api/admin/leads/:phone - success', lead.phone);
          this.snackBar.open('Lead deleted', 'Close', { duration: 2500 });
          this.loadLeads(true);
        },
        error: (error) => {
          console.error('[API][LeadList] DELETE /api/admin/leads/:phone - error', lead.phone, error);
          this.snackBar.open('Failed to delete lead', 'Close', { duration: 3000 });
        },
      });
    });
  }

  getLastSummaryRows(summary?: string): Array<{ label: string; value: string }> {
    if (!summary || !summary.trim()) {
      return [];
    }

    const cleaned = summary.replace(/^Lead\s+[^\|]+\|\s*/i, '').trim();
    if (!cleaned) {
      return [];
    }

    const rows = cleaned
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
      .map((part) => {
        const separator = part.indexOf(':');
        if (separator === -1) {
          return { label: 'Info', value: part };
        }

        return {
          label: part.slice(0, separator).trim(),
          value: part.slice(separator + 1).trim() || '-',
        };
      });

    return rows;
  }

  getLeadBusinessLine(lead: Lead): string {
    const purpose = this.toLabel(lead.purpose || 'unknown');
    const type = this.toLabel(lead.property_type || 'unknown');
    return `${purpose} · ${type}`;
  }

  getAreaText(lead: Lead): string {
    return lead.area?.trim() ? lead.area : 'Not specified';
  }

  getBudgetText(lead: Lead): string {
    return lead.budget ? `${lead.budget} OMR` : 'Not specified';
  }

  getAreaDisplayText(lead: Lead): string {
    return this.getAreaText(lead) === 'Not specified' ? 'Not specified yet' : this.getAreaText(lead);
  }

  getBudgetDisplayText(lead: Lead): string {
    return this.getBudgetText(lead) === 'Not specified' ? 'Not specified yet' : this.getBudgetText(lead);
  }

  getLastActivityText(iso?: string): string {
    if (!iso) {
      return 'Unknown activity';
    }

    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return iso;
    }

    const diffMs = Date.now() - date.getTime();
    const min = Math.floor(diffMs / 60000);
    if (min < 1) {
      return 'Just now';
    }
    if (min < 60) {
      return `${min} min ago`;
    }
    const hours = Math.floor(min / 60);
    if (hours < 24) {
      return `${hours} h ago`;
    }
    return date.toLocaleDateString();
  }

  getConversationCount(): number {
    return this.selectedConversation?.messages?.length || 0;
  }

  getConversationStartText(): string {
    const first = this.selectedConversation?.messages?.[0]?.created_at;
    if (!first) {
      return 'No conversation date';
    }
    return this.getLastActivityText(first);
  }

  getConversationLastMessageText(): string {
    const messages = this.selectedConversation?.messages || [];
    const last = messages[messages.length - 1]?.created_at;
    if (!last) {
      return 'No message yet';
    }
    return this.getLastActivityText(last);
  }

  getCreatedText(iso?: string): string {
    if (!iso) {
      return 'Created date unknown';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return 'Created date unknown';
    }
    return `Created ${date.toLocaleDateString()}`;
  }

  getLeadHeaderMeta(lead: Lead): string {
    return [
      'WhatsApp lead',
      `Last active ${this.getLastActivityText(lead.updated_at)}`,
      `${this.getConversationCount()} messages`,
      this.getCreatedText(lead.created_at),
    ].join(' · ');
  }

  getLeadPreviewText(lead: Lead): string {
    const raw = (lead.message || lead.last_summary || '').trim();
    if (!raw) {
      return 'No recent message captured yet.';
    }

    const singleLine = raw.replace(/\s+/g, ' ');
    return singleLine.length > 95 ? `${singleLine.slice(0, 95)}...` : singleLine;
  }

  formatMessageTimestamp(iso?: string): string {
    if (!iso) {
      return 'Unknown time';
    }

    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return iso;
    }

    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getMessageRoleLabel(role: string): string {
    return role === 'user' ? 'Client' : 'Assistant';
  }

  getMessageRoleIcon(role: string) {
    return role === 'user' ? this.icons.client : this.icons.assistant;
  }

  getSummaryValue(lead: Lead, key: string): string {
    const rows = this.getLastSummaryRows(lead.last_summary);
    const found = rows.find((row) => row.label.toLowerCase() === key.toLowerCase());
    return found?.value || 'Unknown';
  }

  getIntentScore(lead: Lead): string {
    const tempSummary = this.getSummaryValue(lead, 'Temp');
    const scoreMatch = tempSummary.match(/score\s*([0-9]+\s*\/\s*[0-9]+)/i);
    if (scoreMatch?.[1]) {
      return scoreMatch[1].replace(/\s+/g, '');
    }
    return 'N/A';
  }

  getLabel(value?: string): string {
    if (!value) {
      return 'Unknown';
    }
    return this.toLabel(value);
  }

  getTimelineText(lead: Lead): string {
    return this.getSummaryValue(lead, 'Timeline');
  }

  getTimelineDisplayText(lead: Lead): string {
    return this.getTimelineText(lead) === 'Unknown' ? 'Not specified yet' : this.getLabel(this.getTimelineText(lead));
  }

  getNarrativeInsight(lead: Lead): string {
    const purpose = this.getLabel(lead.purpose);
    const type = this.getLabel(lead.property_type);
    const residency = this.getLabel(lead.residency);
    const area = this.getAreaDisplayText(lead);
    const budget = this.getBudgetDisplayText(lead);
    const timeline = this.getTimelineDisplayText(lead);
    const temp = this.getLabel(lead.temperature);
    const score = this.getIntentScore(lead);

    return `This lead is looking to ${purpose.toLowerCase()} a ${type.toLowerCase()}. ` +
      `Residency profile: ${residency.toLowerCase()}. Area: ${area}. Budget: ${budget}. Timeline: ${timeline}. ` +
      `Current temperature is ${temp.toLowerCase()} with an intent score of ${score}.`;
  }

  getAiSummary(lead: Lead): string {
    if (lead.last_summary?.trim()) {
      return lead.last_summary;
    }

    return `Looking for ${this.toLabel(lead.purpose || 'unknown')} in ${lead.area || 'Muscat'}. ` +
      `Profile ${this.toLabel(lead.residency || 'unknown')}. ` +
      `Current temperature ${this.toLabel(lead.temperature)}.`;
  }

  private toLabel(value: string): string {
    return value
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter((p) => p.length > 0);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  private readonly avatarPalette = [
    '#3d5a80', '#4a7a6d', '#6b5272', '#7a5a40', '#2e6b78',
    '#5a4a6b', '#3d6a58', '#5a5070', '#4a6050', '#4e5e7a',
  ];

  getAvatarColor(name: string): string {
    const code = [...(name || 'X')].reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return this.avatarPalette[code % this.avatarPalette.length];
  }

  getWhatsAppUrl(phone: string): string {
    const cleaned = (phone || '').replace(/\D/g, '');
    return `https://wa.me/${cleaned}`;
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

  private scrollConversationToBottom(): void {
    setTimeout(() => {
      const el = this.conversationScroll?.nativeElement;
      if (!el) {
        return;
      }
      el.scrollTop = el.scrollHeight;
    }, 0);
  }
}

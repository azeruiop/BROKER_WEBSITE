import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import {
  Flame,
  Inbox,
  LucideAngularModule,
  LucideIconData,
  MessageCircle,
  TrendingUp,
  UserPlus,
} from 'lucide-angular';

import { ApiService, ConversationSummary, DashboardCounts, Lead } from '../../services/api.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatSnackBarModule, MatButtonToggleModule, MatTableModule, RouterLink, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  readonly icons = {
    inbox: Inbox,
    conversation: MessageCircle,
  };

  period: 'today' | '7days' | '30days' = 'today';
  counts: DashboardCounts = {
    properties: 0,
    neighborhoods: 0,
    leads: 0,
  };
  recentLeads: Lead[] = [];
  recentConversations: ConversationSummary[] = [];
  totalConversationMessages = 0;

  leadsTableColumns: string[] = ['name', 'phone', 'budget', 'area', 'status', 'lastMessage'];
  kpis: Array<{ label: string; value: number; icon: LucideIconData }> = [
    { label: 'New leads', value: 0, icon: UserPlus },
    { label: 'Hot leads', value: 0, icon: Flame },
    { label: 'Conversations', value: 0, icon: MessageCircle },
    { label: 'Closed leads', value: 0, icon: TrendingUp },
  ];

  funnelSteps = [
    { name: 'New', count: 0 },
    { name: 'Engaged', count: 0 },
    { name: 'Hot', count: 0 },
    { name: 'Handed off', count: 0 },
    { name: 'Closed', count: 0 },
  ];

  temperatureStats = [
    { label: 'Hot', value: 0, className: 'temp-hot' },
    { label: 'Warm', value: 0, className: 'temp-warm' },
    { label: 'Cold', value: 0, className: 'temp-cold' },
  ];

  constructor(
    private readonly api: ApiService,
    private readonly snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.refreshDashboardData(true);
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
      this.refreshDashboardData(false);
    }, environment.refreshIntervalsMs.dashboard);
  }

  private refreshDashboardData(showErrorToast: boolean): void {
    console.log('[API][Dashboard] GET counts (aggregated) - request');
    this.api.getDashboardCounts().subscribe({
      next: (counts) => {
        console.log('[API][Dashboard] GET counts (aggregated) - success', counts);
        this.counts = counts;
      },
      error: (error) => {
        console.error('[API][Dashboard] GET counts (aggregated) - error', error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load dashboard counts', 'Close', { duration: 3000 });
        }
      },
    });

    console.log('[API][Dashboard] GET /api/admin/leads - request');
    this.api.getLeads().subscribe({
      next: (leads) => {
        console.log('[API][Dashboard] GET /api/admin/leads - success', leads);
        this.recentLeads = leads.slice(0, 6);
        this.computeLeadStats(leads);
      },
      error: (error) => {
        console.error('[API][Dashboard] GET /api/admin/leads - error', error);
        if (showErrorToast) {
          this.snackBar.open('Unable to load leads', 'Close', { duration: 3000 });
        }
      },
    });

    console.log('[API][Dashboard] GET /api/admin/conversations - request');
    this.api.getConversations().subscribe({
      next: (rows) => {
        console.log('[API][Dashboard] GET /api/admin/conversations - success', rows);
        this.recentConversations = rows.slice(0, 8);
        this.totalConversationMessages = rows.reduce((acc, row) => acc + (row.count || 0), 0);
        this.kpis[2].value = this.totalConversationMessages;
      },
      error: (error) => {
        console.error('[API][Dashboard] GET /api/admin/conversations - error', error);
        this.recentConversations = [];
      },
    });
  }

  private computeLeadStats(leads: Lead[]): void {
    this.funnelSteps = [
      { name: 'New', count: leads.filter((lead) => lead.status === 'new').length },
      { name: 'Engaged', count: leads.filter((lead) => lead.status === 'engaged').length },
      { name: 'Hot', count: leads.filter((lead) => lead.temperature === 'hot').length },
      { name: 'Handed off', count: leads.filter((lead) => lead.status === 'handed_off').length },
      { name: 'Closed', count: leads.filter((lead) => lead.status === 'closed').length },
    ];

    this.temperatureStats = [
      { label: 'Hot', value: leads.filter((lead) => lead.temperature === 'hot').length, className: 'temp-hot' },
      { label: 'Warm', value: leads.filter((lead) => lead.temperature === 'warm').length, className: 'temp-warm' },
      { label: 'Cold', value: leads.filter((lead) => lead.temperature === 'cold').length, className: 'temp-cold' },
    ];

    this.kpis[0].value = this.funnelSteps[0].count;
    this.kpis[1].value = this.temperatureStats[0].value;
    this.kpis[3].value = this.funnelSteps[4].count;
  }
}

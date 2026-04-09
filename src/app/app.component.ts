import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  Bell,
  Bot,
  Building2,
  LayoutDashboard,
  LucideAngularModule,
  Map,
  Settings,
  ShieldUser,
  UserRound,
} from 'lucide-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    LucideAngularModule,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  readonly icons = {
    dashboard: LayoutDashboard,
    leads: ShieldUser,
    properties: Building2,
    neighborhoods: Map,
    settings: Settings,
    notifications: Bell,
    manager: UserRound,
    bot: Bot,
  };
}

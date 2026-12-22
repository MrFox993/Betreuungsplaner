import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PlannerService } from './planner.service';
import { CalendarPageComponent } from './calendar-page.component';
import { ClosuresPageComponent } from './closures-page.component';
import { DataPageComponent } from './data-page.component';
import { OverviewPageComponent } from './overview-page.component';
import { SettingsPageComponent } from './settings-page.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CalendarPageComponent,
    OverviewPageComponent,
    ClosuresPageComponent,
    DataPageComponent,
    SettingsPageComponent,
  ],
  selector: 'app-root',
  standalone: true,
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  readonly planner = inject(PlannerService);
  readonly view = signal<'home' | 'cal' | 'close' | 'settings' | 'data'>('home');
  setView(view: 'home' | 'cal' | 'close' | 'settings' | 'data') {
    this.view.set(view);
  }
}

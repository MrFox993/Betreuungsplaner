import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlannerService } from './planner.service';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-data-page',
  standalone: true,
  templateUrl: './data-page.component.html',
})
export class DataPageComponent {
  readonly planner = inject(PlannerService);
  onImport(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.planner
      .import(file)
      .then(() => alert('Import erfolgreich.'))
      .catch(() => alert('Datei ist ungültig.'));
  }
}

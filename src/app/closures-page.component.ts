import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlannerService } from './planner.service';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-closures-page',
  standalone: true,
  templateUrl: './closures-page.component.html',
})
export class ClosuresPageComponent {
  readonly planner = inject(PlannerService);
  add(): void {
    const name = prompt('Anlass der Schließzeit');
    const start = prompt('Von (YYYY-MM-DD)');
    const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? '');
    if (!name || !this.planner.validDate(start) || !this.planner.validDate(end) || end < start)
      return;
    this.planner.update((state) => state.closures.push({ id: Date.now(), name, start, end }));
  }
  remove(id: number): void {
    if (confirm('Schließzeit löschen?'))
      this.planner.update(
        (state) => (state.closures = state.closures.filter((closure) => closure.id !== id)),
      );
  }
}

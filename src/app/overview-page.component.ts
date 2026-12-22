import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Person, PlannerService } from './planner.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-overview-page',
  standalone: true,
  templateUrl: './overview-page.component.html',
})
export class OverviewPageComponent {
  readonly planner = inject(PlannerService);

  remaining(person: Person): number {
    return this.planner.state().people[person].ent - this.planner.summary(person).total;
  }
  optimize(): void {
    if (confirm('Zuordnungen dieses Jahres ersetzen?')) this.planner.optimize();
  }
  addVacation(): void {
    const who = prompt('Wer ist im Urlaub? Mama, Papa oder Beide', 'Mama');
    const people: Person[] =
      who?.toLowerCase() === 'beide'
        ? ['Mama', 'Papa']
        : who === 'Papa'
          ? ['Papa']
          : who === 'Mama'
            ? ['Mama']
            : [];
    const start = prompt('Von (YYYY-MM-DD)');
    const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? '');
    if (
      !people.length ||
      !this.planner.validDate(start) ||
      !this.planner.validDate(end) ||
      end < start
    )
      return;
    const label = prompt('Bezeichnung', 'Urlaub') || 'Urlaub';
    this.planner.update((state) =>
      state.vacations.push({ id: Date.now(), label, start, end, people }),
    );
  }
  removeVacation(id: number): void {
    this.planner.update(
      (state) => (state.vacations = state.vacations.filter((vacation) => vacation.id !== id)),
    );
  }
}

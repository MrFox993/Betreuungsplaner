import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Person, PlannerService } from './planner.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  selector: 'app-settings-page',
  standalone: true,
  templateUrl: './settings-page.component.html',
})
export class SettingsPageComponent {
  readonly planner = inject(PlannerService);
  readonly people: Person[] = ['Mama', 'Papa'];
  readonly states = [
    ['BW', 'Baden-Württemberg'],
    ['BY', 'Bayern'],
    ['BE', 'Berlin'],
    ['BB', 'Brandenburg'],
    ['HB', 'Bremen'],
    ['HH', 'Hamburg'],
    ['HE', 'Hessen'],
    ['MV', 'Mecklenburg-Vorpommern'],
    ['NI', 'Niedersachsen'],
    ['NW', 'Nordrhein-Westfalen'],
    ['RP', 'Rheinland-Pfalz'],
    ['SL', 'Saarland'],
    ['SN', 'Sachsen'],
    ['ST', 'Sachsen-Anhalt'],
    ['SH', 'Schleswig-Holstein'],
    ['TH', 'Thüringen'],
  ];
  setYear(value: number): void {
    this.planner.update((state) => (state.year = value || 2027));
  }
  setEnt(person: Person, value: number): void {
    this.planner.update((state) => (state.people[person].ent = Math.max(0, value || 0)));
  }
  setState(person: Person | 'Kita', value: string): void {
    this.planner.update((state) => {
      if (person === 'Kita') state.kitaState = value;
      else state.people[person].state = value;
    });
  }
  workday(person: Person, day: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.planner.update(
      (state) =>
        (state.people[person].days = checked
          ? [...new Set([...state.people[person].days, day])]
          : state.people[person].days.filter((item) => item !== day)),
    );
  }
  addOffDay(person: Person): void {
    const day = prompt('Freier Tag (YYYY-MM-DD)');
    if (this.planner.validDate(day))
      this.planner.update((state) => {
        if (!state.people[person].off.includes(day)) state.people[person].off.push(day);
      });
  }
  removeOffDay(person: Person, day: string): void {
    this.planner.update(
      (state) =>
        (state.people[person].off = state.people[person].off.filter((item) => item !== day)),
    );
  }
  addPeriod(person: Person): void {
    const label = prompt('Bezeichnung des freien Zeitraums', 'Elternzeit') || 'Freier Zeitraum';
    const start = prompt('Von (YYYY-MM-DD)');
    const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? '');
    if (this.planner.validDate(start) && this.planner.validDate(end) && end >= start)
      this.planner.update((state) => state.people[person].periods.push({ label, start, end }));
  }
  removePeriod(person: Person, index: number): void {
    this.planner.update((state) => state.people[person].periods.splice(index, 1));
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { Person, PlannerService } from './planner.service';

interface DayInfo {
  date: string;
  number: number;
  holiday?: string;
  school: string[];
  closures: string[];
  closed: boolean;
  weekend: boolean;
  people: Person[];
  label: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgClass],
  selector: 'app-calendar-page',
  standalone: true,
  templateUrl: './calendar-page.component.html',
})
export class CalendarPageComponent {
  readonly window = window;
  readonly planner = inject(PlannerService);
  readonly weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  readonly people: Person[] = ['Mama', 'Papa'];
  readonly selectedDay = signal<DayInfo | null>(null);
  readonly hasSchool = computed(() => Object.keys(this.planner.schoolHolidayMap()).length > 0);
  readonly months = computed(() => Array.from({ length: 12 }, (_, month) => this.month(month)));
  month(month: number) {
    const year = this.planner.state().year,
      first = new Date(year, month, 1, 12),
      offset = (first.getDay() + 6) % 7,
      count = new Date(year, month + 1, 0).getDate();
    return {
      label: first.toLocaleDateString('de-DE', { month: 'long' }),
      days: Array.from({ length: offset + count }, (_, index) =>
        index < offset
          ? undefined
          : this.day(this.planner.iso(new Date(year, month, index - offset + 1, 12))),
      ),
    };
  }
  day(date: string): DayInfo {
    const state = this.planner.state(),
      holidays = this.planner.holidayMap(),
      school = this.planner.schoolHolidayMap()[date] ?? [],
      closures = state.closures
        .filter((closure) => date >= closure.start && date <= closure.end)
        .map((closure) => closure.name),
      vacation = state.vacations
        .filter((item) => date >= item.start && date <= item.end)
        .flatMap((item) => item.people),
      assignment = state.assign[date];
    const people = new Set<Person>(vacation);
    if (assignment === 'Mama' || assignment === 'Papa') people.add(assignment);
    if (assignment === 'Beide') {
      people.add('Mama');
      people.add('Papa');
    }
    return {
      date,
      number: +date.slice(-2),
      holiday: holidays[date],
      school,
      closures,
      closed: closures.length > 0 && !holidays[date],
      weekend: this.planner.weekday(date) > 4,
      people: [...people],
      label:
        holidays[date] ??
        assignment ??
        (vacation.length
          ? vacation.join(' & ')
          : closures.length
            ? 'Kita'
            : school.length
              ? 'Ferien'
              : '—'),
    };
  }
  dayClass(day: DayInfo): Record<string, boolean> {
    return {
      'planner-calendar__cell--holiday': !!day.holiday,
      'planner-calendar__cell--school': day.school.length > 0,
      'planner-calendar__cell--closed': day.closed,
      'planner-calendar__cell--weekend': day.weekend,
      'planner-calendar__cell--mama': day.people.length === 1 && day.people[0] === 'Mama',
      'planner-calendar__cell--papa': day.people.length === 1 && day.people[0] === 'Papa',
      'planner-calendar__cell--both': day.people.length === 2,
    };
  }
  openDay(day: DayInfo) {
    this.selectedDay.set(day);
  }
  setDayAssignment(value: string) {
    const day = this.selectedDay();
    if (day) {
      this.planner.setAssignment(day.date, value as 'Mama' | 'Papa' | 'Beide' | '');
      this.selectedDay.set(this.day(day.date));
    }
  }
  closeDay() {
    this.selectedDay.set(null);
  }
  summary(person: Person) {
    return this.planner.summary(person);
  }
  remaining(person: Person) {
    return this.planner.state().people[person].ent - this.planner.summary(person).total;
  }
  setYear(value: number) {
    this.planner.update((state) => (state.year = value || 2027));
  }
  setViewMode(value: string) {
    this.planner.update((state) => (state.calendarView = value === 'large' ? 'large' : 'compact'));
  }
}

import { Injectable, computed, signal } from '@angular/core';

export type Person = 'Mama' | 'Papa';
export type Assignment = Person | 'Beide';
export interface DateRange {
  start: string;
  end: string;
}
export interface Period extends DateRange {
  label: string;
}
export interface PersonSettings {
  ent: number;
  days: number[];
  off: string[];
  periods: Period[];
  state: string;
}

export interface Closure extends DateRange {
  id: number;
  name: string;
}

export interface Vacation extends Period {
  id: number;
  people: Person[];
}
export interface PlannerState {
  year: number;
  people: Record<Person, PersonSettings>;
  closures: Closure[];
  assign: Record<string, Assignment>;
  vacations: Vacation[];
  kitaState: string;
  calendarView: 'compact' | 'large';
}

const defaultClosures: Closure[] = [
  ['Ostern', '2027-03-30', '2027-04-02'],
  ['Himmelfahrt', '2027-05-07', '2027-05-07'],
  ['Pfingsten', '2027-05-18', '2027-05-18'],
  ['Fronleichnam', '2027-05-24', '2027-05-28'],
  ['Sommer', '2027-07-19', '2027-08-06'],
  ['Herbst', '2027-11-02', '2027-11-03'],
  ['Advent', '2027-11-29', '2027-12-03'],
].map(([name, start, end], index) => ({ id: index + 1, name, start, end }));
const initial = (): PlannerState => ({
  year: 2027,
  kitaState: 'NW',
  calendarView: 'compact',
  closures: defaultClosures,
  assign: {},
  vacations: [],
  people: {
    Mama: { ent: 30, days: [0, 1, 2, 3, 4], off: [], periods: [], state: 'NI' },
    Papa: { ent: 30, days: [0, 1, 2, 3, 4], off: [], periods: [], state: 'NI' },
  },
});

@Injectable({ providedIn: 'root' })
export class PlannerService {
  private readonly storageKey = 'fp_v1';
  readonly state = signal<PlannerState>(this.load());
  readonly requiredDays = computed(() => this.required());
  readonly openDays = computed(
    () => this.requiredDays().filter((day) => !this.state().assign[day]).length,
  );
  private load(): PlannerState {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) return initial();
      const candidate = JSON.parse(stored) as Partial<PlannerState>;
      const base = initial();
      return {
        ...base,
        ...candidate,
        assign: candidate.assign ?? {},
        vacations: candidate.vacations ?? [],
        closures: candidate.closures ?? base.closures,
        people: {
          Mama: { ...base.people.Mama, ...candidate.people?.Mama },
          Papa: { ...base.people.Papa, ...candidate.people?.Papa },
        },
      };
    } catch {
      return initial();
    }
  }
  update(mutator: (state: PlannerState) => void): void {
    this.state.update((current) => {
      const next = structuredClone(current);
      mutator(next);
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(next));
      } catch {
        alert('Speichern im Browser fehlgeschlagen.');
      }
      return next;
    });
  }
  iso(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  weekday(day: string): number {
    return (new Date(`${day}T12:00:00`).getDay() + 6) % 7;
  }
  validDate(day: string | null): day is string {
    return !!day && this.iso(new Date(`${day}T12:00:00`)) === day;
  }
  // shortcut: ranges are capped at 800 days, raise if longer periods are needed
  range(start: string, end: string): string[] {
    const result: string[] = [];
    for (
      const current = new Date(`${start}T12:00:00`);
      current <= new Date(`${end}T12:00:00`) && result.length < 800;
      current.setDate(current.getDate() + 1)
    )
      result.push(this.iso(current));
    return result;
  }
  private readonly holidayCache = new Map<string, Record<string, string>>();
  holidayMap(state = this.state().kitaState): Record<string, string> {
    const year = this.state().year,
      key = `${year}-${state}`;
    let map = this.holidayCache.get(key);
    if (!map) this.holidayCache.set(key, (map = this.buildHolidays(year, state)));
    return map;
  }
  private buildHolidays(year: number, state: string): Record<string, string> {
    const easter = this.easter(year);
    const add = (days: number) => {
      const d = new Date(easter);
      d.setDate(d.getDate() + days);
      return this.iso(d);
    };
    const holidays: Record<string, string> = {
      [`${year}-01-01`]: 'Neujahr',
      [add(-2)]: 'Karfreitag',
      [add(1)]: 'Ostermontag',
      [`${year}-05-01`]: 'Tag der Arbeit',
      [add(39)]: 'Christi Himmelfahrt',
      [add(50)]: 'Pfingstmontag',
      [`${year}-10-03`]: 'Tag der Deutschen Einheit',
      [`${year}-12-25`]: '1. Weihnachtstag',
      [`${year}-12-26`]: '2. Weihnachtstag',
    };
    const put = (date: string, label: string) => (holidays[date] = label);
    if (['BB', 'MV', 'SN', 'ST', 'TH', 'SH', 'HH', 'HB', 'NI'].includes(state))
      put(`${year}-10-31`, 'Reformationstag');
    if (['BE', 'MV'].includes(state)) put(`${year}-03-08`, 'Internationaler Frauentag');
    if (['BW', 'BY', 'ST'].includes(state)) put(`${year}-01-06`, 'Heilige Drei Könige');
    if (['BW', 'BY', 'HE', 'NW', 'RP', 'SL'].includes(state)) put(add(60), 'Fronleichnam');
    if (['BW', 'BY', 'NW', 'RP', 'SL'].includes(state)) put(`${year}-11-01`, 'Allerheiligen');
    if (state === 'SL') put(`${year}-08-15`, 'Mariä Himmelfahrt');
    if (state === 'TH') put(`${year}-09-20`, 'Weltkindertag');
    if (state === 'SN') {
      const d = new Date(year, 10, 22, 12);
      d.setDate(d.getDate() - ((d.getDay() + 4) % 7));
      put(this.iso(d), 'Buß- und Bettag');
    }
    return holidays;
  }
  readonly schoolHolidayMap = computed((): Record<string, string[]> => {
    const data: [string, string, string, string][] = [
      ['NI', 'Winterferien', '2027-02-01', '2027-02-02'],
      ['NI', 'Osterferien', '2027-03-22', '2027-04-03'],
      ['NI', 'Brückentag', '2027-05-07', '2027-05-07'],
      ['NI', 'Pfingstferien', '2027-05-18', '2027-05-18'],
      ['NI', 'Sommerferien', '2027-07-08', '2027-08-18'],
      ['NI', 'Herbstferien', '2027-10-16', '2027-10-30'],
      ['NI', 'Weihnachtsferien', '2027-12-23', '2028-01-08'],
      ['NW', 'Osterferien', '2027-03-22', '2027-04-03'],
      ['NW', 'Pfingstferien', '2027-05-18', '2027-05-18'],
      ['NW', 'Sommerferien', '2027-07-19', '2027-08-31'],
      ['NW', 'Herbstferien', '2027-10-23', '2027-11-06'],
      ['NW', 'Weihnachtsferien', '2027-12-24', '2028-01-08'],
      ['NI', 'Winterferien', '2028-01-31', '2028-02-01'],
      ['NI', 'Osterferien', '2028-04-10', '2028-04-22'],
      ['NI', 'Brückentag', '2028-05-26', '2028-05-26'],
      ['NI', 'Pfingstferien', '2028-06-06', '2028-06-06'],
      ['NI', 'Sommerferien', '2028-07-20', '2028-08-30'],
      ['NI', 'Herbstferien', '2028-10-02', '2028-10-02'],
      ['NI', 'Herbstferien', '2028-10-23', '2028-11-04'],
      ['NI', 'Weihnachtsferien', '2028-12-27', '2029-01-06'],
      ['NW', 'Osterferien', '2028-04-10', '2028-04-22'],
      ['NW', 'Sommerferien', '2028-07-10', '2028-08-22'],
      ['NW', 'Herbstferien', '2028-10-23', '2028-11-04'],
      ['NW', 'Weihnachtsferien', '2028-12-21', '2029-01-05'],
      ['NI', 'Winterferien', '2029-02-01', '2029-02-02'],
      ['NI', 'Osterferien', '2029-03-19', '2029-04-03'],
      ['NI', 'Brückentag', '2029-04-30', '2029-04-30'],
      ['NI', 'Brückentag', '2029-05-11', '2029-05-11'],
      ['NI', 'Pfingstferien', '2029-05-22', '2029-05-22'],
      ['NI', 'Sommerferien', '2029-07-19', '2029-08-29'],
      ['NI', 'Herbstferien', '2029-10-04', '2029-10-05'],
      ['NI', 'Herbstferien', '2029-10-22', '2029-11-02'],
      ['NI', 'Weihnachtsferien', '2029-12-21', '2030-01-05'],
      ['NW', 'Osterferien', '2029-03-26', '2029-04-07'],
      ['NW', 'Pfingstferien', '2029-05-22', '2029-05-22'],
      ['NW', 'Sommerferien', '2029-07-02', '2029-08-14'],
      ['NW', 'Herbstferien', '2029-10-15', '2029-10-27'],
      ['NW', 'Weihnachtsferien', '2029-12-20', '2030-01-04'],
      ['NI', 'Winterferien', '2030-01-31', '2030-02-01'],
      ['NI', 'Osterferien', '2030-04-08', '2030-04-23'],
      ['NI', 'Brückentag', '2030-05-31', '2030-05-31'],
      ['NI', 'Pfingstferien', '2030-06-11', '2030-06-11'],
      ['NI', 'Sommerferien', '2030-07-11', '2030-08-21'],
      ['NW', 'Osterferien', '2030-04-15', '2030-04-27'],
      ['NW', 'Sommerferien', '2030-06-24', '2030-08-06'],
    ];
    const result: Record<string, string[]> = {};
    const { kitaState, year } = this.state();
    data
      .filter(
        ([state, , start, end]) =>
          state === kitaState && year >= +start.slice(0, 4) && year <= +end.slice(0, 4),
      )
      .forEach(([state, name, start, end]) =>
        this.range(start, end).forEach((day) => (result[day] ??= []).push(`${state} · ${name}`)),
      );
    return result;
  });
  work(person: Person, day: string): boolean {
    const settings = this.state().people[person];
    return (
      settings.days.includes(this.weekday(day)) &&
      !settings.off.includes(day) &&
      !settings.periods.some((period) => day >= period.start && day <= period.end) &&
      !this.holidayMap(settings.state)[day]
    );
  }
  required(): string[] {
    const state = this.state();
    const closures = new Set(
      state.closures.flatMap((closure) => this.range(closure.start, closure.end)),
    );
    Object.keys(this.holidayMap(state.kitaState)).forEach((day) => closures.add(day));
    return [...closures]
      .filter(
        (day) =>
          day.startsWith(String(state.year)) &&
          (['Mama', 'Papa'] as Person[]).every((person) => this.work(person, day)),
      )
      .sort();
  }
  setAssignment(day: string, assignment: Assignment | ''): void {
    this.update((state) => {
      if (assignment) state.assign[day] = assignment;
      else delete state.assign[day];
    });
  }
  summary(person: Person): { rows: { type: string; start: string; end: string }[]; total: number } {
    const year = String(this.state().year),
      required = new Set(this.required());
    const days = new Set(
      Object.keys(this.state().assign).filter(
        (day) =>
          day.startsWith(year) &&
          required.has(day) &&
          (this.state().assign[day] === person || this.state().assign[day] === 'Beide') &&
          this.work(person, day),
      ),
    );
    this.state()
      .vacations.filter((v) => v.people.includes(person))
      .flatMap((v) => this.range(v.start, v.end))
      .filter((day) => day.startsWith(year) && this.work(person, day))
      .forEach((day) => days.add(day));
    const groups: { start: string; end: string; count: number }[] = [];
    [...days].sort().forEach((day) => {
      const last = groups.at(-1);
      const gap = last
        ? Math.round(
            (new Date(`${day}T12:00:00`).getTime() - new Date(`${last.end}T12:00:00`).getTime()) /
              86400000,
          )
        : 0;
      if (
        last &&
        (gap === 1 || (gap === 3 && this.weekday(last.end) === 4 && this.weekday(day) === 0))
      ) {
        last.end = day;
        last.count++;
      } else groups.push({ start: day, end: day, count: 1 });
    });
    const rows = [
      ...groups.map((group) => ({
        type: `Urlaub · ${group.count} ${group.count === 1 ? 'Tag' : 'Tage'}`,
        start: group.start,
        end: group.end,
      })),
      ...this.state()
        .people[person].periods.filter(
          (period) => period.end >= `${year}-01-01` && period.start <= `${year}-12-31`,
        )
        .map((period) => ({
          type: period.label || 'Freier Zeitraum',
          start: period.start,
          end: period.end,
        })),
    ].sort((a, b) => a.start.localeCompare(b.start));
    return { rows, total: groups.reduce((total, group) => total + group.count, 0) };
  }
  optimize(): void {
    this.update((state) => {
      const vacationDays = (person: Person) =>
        new Set(
          state.vacations
            .filter((v) => v.people.includes(person))
            .flatMap((v) => this.range(v.start, v.end))
            .filter((day) => this.work(person, day)),
        );
      const vac: Record<Person, Set<string>> = {
        Mama: vacationDays('Mama'),
        Papa: vacationDays('Papa'),
      };
      const required = this.required();
      const blocks: string[][] = [];
      for (const day of required) {
        const block = blocks.at(-1);
        if (
          !block ||
          Math.round(
            (new Date(`${day}T12:00:00`).getTime() -
              new Date(`${block.at(-1)}T12:00:00`).getTime()) /
              86400000,
          ) > 3
        )
          blocks.push([day]);
        else block.push(day);
      }
      const loads: Record<Person, number> = { Mama: vac.Mama.size, Papa: vac.Papa.size };
      const assignments: Record<string, Assignment> = {};
      for (const block of blocks.sort((a, b) => b.length - a.length)) {
        let best:
          | { score: number; assign: Record<string, Assignment>; loads: Record<Person, number> }
          | undefined;
        for (let cut = 0; cut <= block.length; cut++) {
          const candidateLoads = { ...loads },
            candidate: Record<string, Assignment> = {};
          block.forEach((day, index) => {
            const booked = (['Mama', 'Papa'] as Person[]).filter((person) => vac[person].has(day));
            let chosen: Assignment | undefined = booked.length === 2 ? 'Beide' : booked[0];
            if (!chosen) {
              const preferred: Person = index < cut ? 'Mama' : 'Papa';
              chosen = this.work(preferred, day)
                ? preferred
                : this.work(preferred === 'Mama' ? 'Papa' : 'Mama', day)
                  ? preferred === 'Mama'
                    ? 'Papa'
                    : 'Mama'
                  : undefined;
            }
            if (chosen) {
              candidate[day] = chosen;
              if (chosen !== 'Beide') candidateLoads[chosen]++;
            }
          });
          const score =
            Math.abs(
              candidateLoads.Mama / Math.max(1, state.people.Mama.ent) -
                candidateLoads.Papa / Math.max(1, state.people.Papa.ent),
            ) +
            (0.12 * Math.abs(cut - block.length / 2)) / Math.max(1, block.length);
          if (!best || score < best.score)
            best = { score, assign: candidate, loads: candidateLoads };
        }
        if (best) {
          Object.assign(assignments, best.assign);
          Object.assign(loads, best.loads);
        }
      }
      const year = String(state.year);
      state.assign = {
        ...Object.fromEntries(
          Object.entries(state.assign).filter(([day]) => !day.startsWith(year)),
        ),
        ...assignments,
      };
    });
  }
  export(): void {
    const blob = new Blob([JSON.stringify(this.state(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `familienplaner-${this.state().year}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
  import(file: File): Promise<void> {
    return file.text().then((text) => {
      const value = JSON.parse(text) as PlannerState;
      const list = (x: unknown) => x === undefined || Array.isArray(x),
        person = (p: Partial<PersonSettings> | undefined) =>
          !!p && list(p.days) && list(p.off) && list(p.periods);
      const span = (x: DateRange) =>
        this.validDate(x.start) && this.validDate(x.end) && x.start <= x.end;
      if (
        !person(value.people?.Mama) ||
        !person(value.people?.Papa) ||
        !Array.isArray(value.closures) ||
        !value.closures.every(span) ||
        !list(value.vacations) ||
        !(value.vacations ?? []).every((v) => span(v) && Array.isArray(v.people)) ||
        (value.assign !== undefined &&
          (typeof value.assign !== 'object' || value.assign === null)) ||
        (value.year !== undefined && !Number.isFinite(value.year))
      )
        throw new Error('Ungültige Datei');
      localStorage.setItem(this.storageKey, JSON.stringify(value));
      this.state.set(this.load());
    });
  }
  private easter(year: number): Date {
    const a = year % 19,
      b = Math.floor(year / 100),
      c = year % 100,
      d = Math.floor(b / 4),
      e = b % 4,
      f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4),
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(
      year,
      Math.floor((h + l - 7 * m + 114) / 31) - 1,
      ((h + l - 7 * m + 114) % 31) + 1,
      12,
    );
  }
}

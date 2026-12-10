import { Injectable, computed, signal } from '@angular/core';

export type Person = 'Mama' | 'Papa';
export type Assignment = Person | 'Beide';
export interface Period { label: string; start: string; end: string }
export interface PersonSettings { ent: number; days: number[]; off: string[]; periods: Period[]; state: string }
export interface Closure { id: number; name: string; start: string; end: string }
export interface Vacation extends Period { id: number; people: Person[] }
export interface PlannerState { year: number; people: Record<Person, PersonSettings>; closures: Closure[]; assign: Record<string, Assignment>; vacations: Vacation[]; kitaState: string; calendarView: 'compact' | 'large'; }

const defaultClosures: Closure[] = [
  ['Ostern', '2027-03-30', '2027-04-02'], ['Himmelfahrt', '2027-05-07', '2027-05-07'], ['Pfingsten', '2027-05-18', '2027-05-18'], ['Fronleichnam', '2027-05-24', '2027-05-28'], ['Sommer', '2027-07-19', '2027-08-06'], ['Herbst', '2027-11-02', '2027-11-03'], ['Advent', '2027-11-29', '2027-12-03'],
].map(([name, start, end], index) => ({ id: index + 1, name, start, end }));
const initial = (): PlannerState => ({ year: 2027, kitaState: 'NW', calendarView: 'compact', closures: defaultClosures, assign: {}, vacations: [], people: { Mama: { ent: 30, days: [0, 1, 2, 3, 4], off: [], periods: [], state: 'NI' }, Papa: { ent: 30, days: [0, 1, 2, 3, 4], off: [], periods: [], state: 'NI' } } });

@Injectable({ providedIn: 'root' })
export class PlannerService {
  private readonly storageKey = 'fp_v1';
  readonly state = signal<PlannerState>(this.load());
  readonly requiredDays = computed(() => this.required());
  readonly openDays = computed(() => this.requiredDays().filter(day => !this.state().assign[day]).length);
  private load(): PlannerState { try { const stored = localStorage.getItem(this.storageKey); if (!stored) return initial(); const candidate = JSON.parse(stored) as Partial<PlannerState>; const base = initial(); return { ...base, ...candidate, assign: candidate.assign ?? {}, vacations: candidate.vacations ?? [], closures: candidate.closures ?? base.closures, people: { Mama: { ...base.people.Mama, ...candidate.people?.Mama }, Papa: { ...base.people.Papa, ...candidate.people?.Papa } } }; } catch { return initial(); } }
  update(mutator: (state: PlannerState) => void): void { this.state.update(current => { const next = structuredClone(current); mutator(next); localStorage.setItem(this.storageKey, JSON.stringify(next)); return next; }); }
  iso(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
  weekday(day: string): number { return (new Date(`${day}T12:00:00`).getDay() + 6) % 7; }
  range(start: string, end: string): string[] { const result: string[] = []; for (const current = new Date(`${start}T12:00:00`); current <= new Date(`${end}T12:00:00`); current.setDate(current.getDate() + 1)) result.push(this.iso(current)); return result; }
  holidayMap(state = this.state().kitaState): Record<string, string> { const year = this.state().year; const easter = this.easter(year); const add = (days: number) => { const d = new Date(easter); d.setDate(d.getDate() + days); return this.iso(d); }; const holidays: Record<string, string> = { [`${year}-01-01`]: 'Neujahr', [add(-2)]: 'Karfreitag', [add(1)]: 'Ostermontag', [`${year}-05-01`]: 'Tag der Arbeit', [add(39)]: 'Christi Himmelfahrt', [add(50)]: 'Pfingstmontag', [`${year}-10-03`]: 'Tag der Deutschen Einheit', [`${year}-12-25`]: '1. Weihnachtstag', [`${year}-12-26`]: '2. Weihnachtstag' }; const put = (date: string, label: string) => holidays[date] = label; if (['BB','MV','SN','ST','TH','SH','HH','HB','NI'].includes(state)) put(`${year}-10-31`, 'Reformationstag'); if (['BE','MV'].includes(state)) put(`${year}-03-08`, 'Internationaler Frauentag'); if (['BW','BY','ST'].includes(state)) put(`${year}-01-06`, 'Heilige Drei Könige'); if (['BW','BY','HE','NW','RP','SL'].includes(state)) put(add(60), 'Fronleichnam'); if (['BW','BY','NW','RP','SL'].includes(state)) put(`${year}-11-01`, 'Allerheiligen'); if (state === 'SL') put(`${year}-08-15`, 'Mariä Himmelfahrt'); if (state === 'TH') put(`${year}-09-20`, 'Weltkindertag'); if (state === 'SN') put(`${year}-11-18`, 'Buß- und Bettag'); return holidays; }
  work(person: Person, day: string): boolean { const settings = this.state().people[person]; return settings.days.includes(this.weekday(day)) && !settings.off.includes(day) && !settings.periods.some(period => day >= period.start && day <= period.end) && !this.holidayMap(settings.state)[day]; }
  used(person: Person): number { const days = new Set(this.required().filter(day => (this.state().assign[day] === person || this.state().assign[day] === 'Beide') && this.work(person, day))); this.state().vacations.filter(vacation => vacation.people.includes(person)).flatMap(vacation => this.range(vacation.start, vacation.end)).filter(day => this.work(person, day)).forEach(day => days.add(day)); return days.size; }
  required(): string[] { const state = this.state(); const closures = new Set(state.closures.flatMap(closure => this.range(closure.start, closure.end))); Object.keys(this.holidayMap(state.kitaState)).forEach(day => closures.add(day)); return [...closures].filter(day => (['Mama', 'Papa'] as Person[]).every(person => this.work(person, day))).sort(); }
  toggleAssignment(day: string): void { const sequence: (Assignment | undefined)[] = [undefined, 'Mama', 'Papa', 'Beide']; this.update(state => { const next = sequence[(sequence.indexOf(state.assign[day]) + 1) % sequence.length]; if (next) state.assign[day] = next; else delete state.assign[day]; }); }
  export(): void { const blob = new Blob([JSON.stringify(this.state(), null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `familienplaner-${this.state().year}.json`; link.click(); URL.revokeObjectURL(url); }
  import(file: File): Promise<void> { return file.text().then(text => { const value = JSON.parse(text) as PlannerState; if (!value.people || !value.closures) throw new Error('Ungültige Datei'); localStorage.setItem(this.storageKey, JSON.stringify(value)); this.state.set(this.load()); }); }
  private easter(year: number): Date { const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451); return new Date(year,Math.floor((h+l-7*m+114)/31)-1,(h+l-7*m+114)%31+1,12); }
}

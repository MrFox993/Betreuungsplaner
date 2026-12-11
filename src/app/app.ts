import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { Person, PlannerService } from './planner.service';

interface DayInfo { date: string; number: number; holiday?: string; school: string[]; closures: string[]; closed: boolean; weekend: boolean; people: Person[]; label: string; }

@Component({
  imports: [FormsModule, NgClass],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  readonly window = window;
  readonly planner = inject(PlannerService);
  readonly view = signal<'home' | 'cal' | 'close' | 'settings' | 'data'>('home');
  readonly weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  readonly people: Person[] = ['Mama', 'Papa'];
  readonly selectedDay = signal<DayInfo | null>(null);
  readonly states = [['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
  readonly hasSchool = computed(() => Object.keys(this.planner.schoolHolidayMap()).length > 0);
  readonly months = computed(() => Array.from({ length: 12 }, (_, month) => this.month(month)));
  setView(view: 'home' | 'cal' | 'close' | 'settings' | 'data') { this.view.set(view); }
  month(month: number) { const year = this.planner.state().year, first = new Date(year, month, 1, 12), offset = (first.getDay() + 6) % 7, count = new Date(year, month + 1, 0).getDate(); return { label: first.toLocaleDateString('de-DE', { month: 'long' }), days: Array.from({ length: offset + count }, (_, index) => index < offset ? undefined : this.day(this.planner.iso(new Date(year, month, index - offset + 1, 12))) )}; }
  day(date: string): DayInfo { const state = this.planner.state(), holidays = this.planner.holidayMap(), school = this.planner.schoolHolidayMap()[date] ?? [], closures = state.closures.filter(closure => date >= closure.start && date <= closure.end).map(closure => closure.name), vacation = state.vacations.filter(item => date >= item.start && date <= item.end).flatMap(item => item.people), assignment = state.assign[date]; const people = new Set<Person>(vacation); if (assignment === 'Mama' || assignment === 'Papa') people.add(assignment); if (assignment === 'Beide') { people.add('Mama'); people.add('Papa'); } return { date, number: +date.slice(-2), holiday: holidays[date], school, closures, closed: closures.length > 0 && !holidays[date], weekend: this.planner.weekday(date) > 4, people: [...people], label: holidays[date] ?? assignment ?? (vacation.length ? vacation.join(' & ') : closures.length ? 'Kita' : school.length ? 'Ferien' : '—') }; }
  dayClass(day: DayInfo) { return { holiday: !!day.holiday, school: day.school.length > 0, closed: day.closed, weekend: day.weekend, mama: day.people.length === 1 && day.people[0] === 'Mama', papa: day.people.length === 1 && day.people[0] === 'Papa', both: day.people.length === 2 }; }
  openDay(day: DayInfo) { this.selectedDay.set(day); }
  setDayAssignment(value: string) { const day = this.selectedDay(); if (day) { this.planner.setAssignment(day.date, value as 'Mama' | 'Papa' | 'Beide' | ''); this.selectedDay.set(this.day(day.date)); } }
  closeDay() { this.selectedDay.set(null); }
  summary(person: Person) { return this.planner.summary(person); }
  remaining(person: Person) { return this.planner.state().people[person].ent - this.planner.summary(person).total; }
  optimize() { if (confirm('Zuordnungen dieses Jahres ersetzen?')) this.planner.optimize(); }
  setYear(value: number) { this.planner.update(state => state.year = value || 2027); }
  setViewMode(value: string) { this.planner.update(state => state.calendarView = value === 'large' ? 'large' : 'compact'); }
  setEnt(person: Person, value: number) { this.planner.update(state => state.people[person].ent = Math.max(0, value || 0)); }
  setState(person: Person | 'Kita', value: string) { this.planner.update(state => { if (person === 'Kita') state.kitaState = value; else state.people[person].state = value; }); }
  toggleWorkday(person: Person, day: number, checked: boolean) { this.planner.update(state => state.people[person].days = checked ? [...new Set([...state.people[person].days, day])] : state.people[person].days.filter(item => item !== day)); }
  addOffDay(person: Person) { const day = prompt('Freier Tag (YYYY-MM-DD)'); if (this.planner.validDate(day)) this.planner.update(state => { if (!state.people[person].off.includes(day)) state.people[person].off.push(day); }); }
  removeOffDay(person: Person, day: string) { this.planner.update(state => state.people[person].off = state.people[person].off.filter(item => item !== day)); }
  addPeriod(person: Person) { const label = prompt('Bezeichnung des freien Zeitraums', 'Elternzeit') || 'Freier Zeitraum'; const start = prompt('Von (YYYY-MM-DD)'); const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? ''); if (this.planner.validDate(start) && this.planner.validDate(end) && end >= start) this.planner.update(state => state.people[person].periods.push({ label, start, end })); }
  removePeriod(person: Person, index: number) { this.planner.update(state => state.people[person].periods.splice(index, 1)); }
  addClosure() { const name = prompt('Anlass der Schließzeit'); const start = prompt('Von (YYYY-MM-DD)'); const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? ''); if (!name || !this.planner.validDate(start) || !this.planner.validDate(end) || end < start) return; this.planner.update(state => state.closures.push({ id: Date.now(), name, start, end })); }
  removeClosure(id: number) { if (confirm('Schließzeit löschen?')) this.planner.update(state => state.closures = state.closures.filter(closure => closure.id !== id)); }
  addVacation() { const who = prompt('Wer ist im Urlaub? Mama, Papa oder Beide', 'Mama'); const people: Person[] = who?.toLowerCase() === 'beide' ? ['Mama', 'Papa'] : who === 'Papa' ? ['Papa'] : who === 'Mama' ? ['Mama'] : []; const start = prompt('Von (YYYY-MM-DD)'); const end = prompt('Bis einschließlich (YYYY-MM-DD)', start ?? ''); if (!people.length || !this.planner.validDate(start) || !this.planner.validDate(end) || end < start) return; const label = prompt('Bezeichnung', 'Urlaub') || 'Urlaub'; this.planner.update(state => state.vacations.push({ id: Date.now(), label, start, end, people })); }
  removeVacation(id: number) { this.planner.update(state => state.vacations = state.vacations.filter(vacation => vacation.id !== id)); }
  onImport(event: Event) { const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return; this.planner.import(file).then(() => alert('Import erfolgreich.')).catch(() => alert('Datei ist ungültig.')); }
}

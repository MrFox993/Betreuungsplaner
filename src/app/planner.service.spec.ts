import { describe, expect, it, beforeEach } from 'vitest';
import { PlannerService } from './planner.service';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value), removeItem: (key: string) => store.delete(key) } });

describe('PlannerService', () => {
  beforeEach(() => store.clear());

  it('counts a regular Kita closure as a required care day', () => {
    const planner = new PlannerService();
    planner.update(state => { state.year = 2027; state.closures = [{ id: 1, name: 'Test', start: '2027-01-04', end: '2027-01-04' }]; });
    expect(planner.requiredDays()).toContain('2027-01-04');
  });

  it('persists cycling a calendar assignment', () => {
    const planner = new PlannerService();
    planner.setAssignment('2027-01-04', 'Mama');
    expect(planner.state().assign['2027-01-04']).toBe('Mama');
    expect(JSON.parse(store.get('fp_v1')!).assign['2027-01-04']).toBe('Mama');
  });

  it('shows school holidays for the selected Kita state', () => {
    const planner = new PlannerService();
    expect(planner.schoolHolidayMap()['2027-07-19']).toContain('NW · Sommerferien');
  });

  it('does not count an assigned care day twice when it is also vacation', () => {
    const planner = new PlannerService();
    planner.update(state => {
      state.year = 2027;
      state.closures = [{ id: 1, name: 'Test', start: '2027-01-04', end: '2027-01-04' }];
      state.assign = { '2027-01-04': 'Mama' };
      state.vacations = [{ id: 2, label: 'Urlaub', start: '2027-01-04', end: '2027-01-04', people: ['Mama'] }];
    });
    expect(planner.summary('Mama').total).toBe(1);
  });

  it('rejects an import with broken data and keeps the stored plan', async () => {
    const planner = new PlannerService();
    const file = (json: unknown) => ({ text: () => Promise.resolve(JSON.stringify(json)) }) as File;
    const person = { ent: 30, days: [0], off: [], periods: [], state: 'NI' };
    await expect(planner.import(file({ people: { Mama: person, Papa: person }, closures: 'x' }))).rejects.toThrow();
    expect(store.has('fp_v1')).toBe(false);
  });

  it('checks dates', () => {
    const planner = new PlannerService();
    expect(planner.validDate('2027-01-05')).toBe(true);
    expect(planner.validDate('2027-1-5')).toBe(false);
    expect(planner.validDate('2027-02-31')).toBe(false);
  });

  it('merges a vacation over a clock change into one row', () => {
    const planner = new PlannerService();
    planner.update(state => { state.vacations = [{ id: 1, label: 'Urlaub', start: '2027-10-27', end: '2027-11-02', people: ['Mama'] }]; });
    expect(planner.summary('Mama').rows.length).toBe(1);
    expect(planner.summary('Mama').total).toBe(5);
  });

  it('puts Buß- und Bettag on the Wednesday before 23 November', () => {
    const planner = new PlannerService();
    planner.update(state => { state.kitaState = 'SN'; });
    expect(planner.holidayMap()['2027-11-17']).toBe('Buß- und Bettag');
  });

  it('optimize keeps assignments of other years', () => {
    const planner = new PlannerService();
    planner.update(state => { state.assign = { '2026-01-05': 'Papa' }; });
    planner.optimize();
    expect(planner.state().assign['2026-01-05']).toBe('Papa');
    expect(planner.openDays()).toBe(0);
  });
});

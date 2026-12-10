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
    planner.toggleAssignment('2027-01-04');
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
});

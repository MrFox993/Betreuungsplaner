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
});

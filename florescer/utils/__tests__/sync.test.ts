import { mergeRoutines } from '../../services/database';
import { Routine } from '../../types/routine';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  expoConfig: { hostUri: 'localhost:8081' },
}));

describe('Conflict-safe Routine Sync Merge', () => {
  const baseRoutine = (overrides: Partial<Routine>): Routine => ({
    id: '1',
    name: 'Beber Água',
    days: [0, 1, 2, 3, 4, 5, 6],
    goal: 4,
    progress: 1,
    isCompleted: false,
    streak: 2,
    bestStreak: 2,
    ...overrides,
  });

  it('prefers the version with the newer updatedAt timestamp', () => {
    const local = [
      baseRoutine({ id: '1', progress: 2, updatedAt: '2026-12-22T10:00:00.000Z' }),
    ];
    const remote = [
      baseRoutine({ id: '1', progress: 4, isCompleted: true, updatedAt: '2026-12-22T12:00:00.000Z' }),
    ];

    const merged = mergeRoutines(local, remote);
    expect(merged).toHaveLength(1);
    expect(merged[0].progress).toBe(4);
    expect(merged[0].isCompleted).toBe(true);
  });

  it('combines unique routines from both local and remote', () => {
    const local = [
      baseRoutine({ id: '1', name: 'Local Habit', updatedAt: '2026-12-22T12:00:00.000Z' }),
    ];
    const remote = [
      baseRoutine({ id: '2', name: 'Remote Habit', updatedAt: '2026-12-22T11:00:00.000Z' }),
    ];

    const merged = mergeRoutines(local, remote);
    expect(merged.map((r) => r.id)).toEqual(['1', '2']);
  });
});

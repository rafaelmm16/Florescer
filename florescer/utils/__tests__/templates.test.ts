import { HABIT_CATEGORIES } from '../../constants/categories';
import {
  createRoutineFromTemplate,
  filterHabitTemplates,
  getTemplatesForPack,
  HABIT_TEMPLATE_PACKS,
  HABIT_TEMPLATES,
  isTemplateAlreadyAdded,
} from '../../constants/templates';

describe('Habit Template Library', () => {
  it('contains valid categories, goals, and weekday indices across all templates', () => {
    const validCategoryIds = new Set(HABIT_CATEGORIES.map((c) => c.id));

    expect(HABIT_TEMPLATES.length).toBeGreaterThanOrEqual(15);
    for (const tpl of HABIT_TEMPLATES) {
      expect(validCategoryIds.has(tpl.category)).toBe(true);
      expect(tpl.goal).toBeGreaterThan(0);
      expect(tpl.days.length).toBeGreaterThan(0);
      for (const day of tpl.days) {
        expect(day).toBeGreaterThanOrEqual(0);
        expect(day).toBeLessThanOrEqual(6);
      }
    }
  });

  it('resolves every template pack to valid templates', () => {
    expect(HABIT_TEMPLATE_PACKS.length).toBeGreaterThanOrEqual(4);
    for (const pack of HABIT_TEMPLATE_PACKS) {
      const resolved = getTemplatesForPack(pack);
      expect(resolved.length).toBe(pack.templateIds.length);
    }
  });

  it('filters templates by category and search query across name, description, and tags', () => {
    const studyOnly = filterHabitTemplates('study', '');
    expect(studyOnly.length).toBeGreaterThan(0);
    expect(studyOnly.every((t) => t.category === 'study')).toBe(true);

    const raidTagged = filterHabitTemplates('all', 'raid');
    expect(raidTagged.length).toBeGreaterThanOrEqual(4);

    const none = filterHabitTemplates('all', 'xyzinexistente123');
    expect(none).toEqual([]);
  });

  it('detects duplicate templates case-insensitively and converts templates into valid routines', () => {
    const sample = HABIT_TEMPLATES[0];
    const routine = createRoutineFromTemplate(sample, '_test');

    expect(routine.name).toBe(sample.name);
    expect(routine.goal).toBe(sample.goal);
    expect(routine.progress).toBe(0);
    expect(routine.isCompleted).toBe(false);
    expect(routine.streak).toBe(0);

    expect(
      isTemplateAlreadyAdded(sample, [{ name: `  ${sample.name.toLowerCase()}  ` }])
    ).toBe(true);
    expect(isTemplateAlreadyAdded(sample, [{ name: 'Outro Hábito' }])).toBe(false);
  });
});

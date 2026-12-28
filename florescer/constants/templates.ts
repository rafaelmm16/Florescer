import { Routine } from '../types/routine';

export interface HabitTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  goal: number;
  days: number[];
  color: string;
  icon: string;
  reminderTime: string | null;
  tags: string[];
}

export interface HabitTemplatePack {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  accentColor: string;
  icon: string;
  templateIds: string[];
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const THREE_DAYS = [1, 3, 5];

export const HABIT_TEMPLATES: HabitTemplate[] = [
  // Saúde & Água
  {
    id: 'tpl_water_8',
    name: 'Beber Água (8 copos)',
    description: 'Mantenha a hidratação constante ao longo do dia.',
    category: 'health',
    goal: 8,
    days: ALL_DAYS,
    color: '#06B6D4',
    icon: 'water-outline',
    reminderTime: '09:00',
    tags: ['saúde', 'hidratação', 'manhã'],
  },
  {
    id: 'tpl_morning_water',
    name: 'Água ao Acordar',
    description: 'Comece o dia com 500ml de água antes do café.',
    category: 'health',
    goal: 1,
    days: ALL_DAYS,
    color: '#06B6D4',
    icon: 'water-outline',
    reminderTime: '07:00',
    tags: ['manhã', 'energia', 'saúde'],
  },
  {
    id: 'tpl_healthy_meal',
    name: 'Refeição Colorida',
    description: 'Inclua vegetais e proteínas em pelo menos uma refeição.',
    category: 'health',
    goal: 1,
    days: ALL_DAYS,
    color: '#14B8A6',
    icon: 'heart-outline',
    reminderTime: '12:30',
    tags: ['nutrição', 'saúde'],
  },

  // Estudos & Leitura
  {
    id: 'tpl_read_20',
    name: 'Ler 20 Páginas',
    description: 'Construa repertório lendo todos os dias sem pressa.',
    category: 'study',
    goal: 1,
    days: ALL_DAYS,
    color: '#8B5CF6',
    icon: 'book-outline',
    reminderTime: '21:00',
    tags: ['leitura', 'estudo', 'noite'],
  },
  {
    id: 'tpl_deep_study',
    name: '1h de Estudo Focado',
    description: 'Bloco profundo de estudo sem celular ou notificações.',
    category: 'study',
    goal: 2,
    days: WEEKDAYS,
    color: '#8B5CF6',
    icon: 'book-outline',
    reminderTime: '18:00',
    tags: ['foco', 'estudo', 'raid'],
  },
  {
    id: 'tpl_language_15',
    name: 'Praticar Idioma (15min)',
    description: 'Vocabulário, escuta ativa ou conversação diária.',
    category: 'study',
    goal: 1,
    days: ALL_DAYS,
    color: '#6366F1',
    icon: 'sparkles-outline',
    reminderTime: '08:00',
    tags: ['idiomas', 'estudo'],
  },

  // Mente & Calma
  {
    id: 'tpl_meditate_10',
    name: 'Meditar 10 Minutos',
    description: 'Respiração consciente para reduzir ansiedade e ganhar clareza.',
    category: 'mind',
    goal: 1,
    days: ALL_DAYS,
    color: '#10B981',
    icon: 'leaf-outline',
    reminderTime: '07:00',
    tags: ['mindfulness', 'calma', 'manhã', 'raid'],
  },
  {
    id: 'tpl_gratitude_journal',
    name: 'Diário de Gratidão',
    description: 'Anote 3 coisas boas que aconteceram no seu dia.',
    category: 'mind',
    goal: 1,
    days: ALL_DAYS,
    color: '#10B981',
    icon: 'leaf-outline',
    reminderTime: '21:00',
    tags: ['reflexão', 'noite', 'mente'],
  },
  {
    id: 'tpl_screen_detox',
    name: 'Sem Telas 30min Antes de Dormir',
    description: 'Prepare a mente para um sono profundo e restaurador.',
    category: 'mind',
    goal: 1,
    days: ALL_DAYS,
    color: '#14B8A6',
    icon: 'bed-outline',
    reminderTime: '21:00',
    tags: ['sono', 'descanso', 'noite'],
  },

  // Treino & Corpo
  {
    id: 'tpl_workout',
    name: 'Treino / Musculação',
    description: 'Sessão de força ou resistência para evoluir o corpo.',
    category: 'fitness',
    goal: 1,
    days: THREE_DAYS,
    color: '#F59E0B',
    icon: 'fitness-outline',
    reminderTime: '18:00',
    tags: ['treino', 'força', 'raid'],
  },
  {
    id: 'tpl_walk_30',
    name: 'Caminhada 30 Minutos',
    description: 'Movimento leve ao ar livre para oxigenar a mente.',
    category: 'fitness',
    goal: 1,
    days: ALL_DAYS,
    color: '#F59E0B',
    icon: 'walk-outline',
    reminderTime: '08:00',
    tags: ['cardio', 'ar livre', 'corpo'],
  },
  {
    id: 'tpl_stretch_10',
    name: 'Alongamento & Mobilidade',
    description: 'Solte tensões nos ombros, coluna e quadris.',
    category: 'fitness',
    goal: 1,
    days: ALL_DAYS,
    color: '#F97316',
    icon: 'sunny-outline',
    reminderTime: '07:00',
    tags: ['manhã', 'mobilidade', 'corpo'],
  },

  // Foco & Trabalho
  {
    id: 'tpl_top_3',
    name: 'Definir 3 Prioridades do Dia',
    description: 'Escolha as 3 entregas que realmente importam hoje.',
    category: 'work',
    goal: 1,
    days: WEEKDAYS,
    color: '#EC4899',
    icon: 'briefcase-outline',
    reminderTime: '08:00',
    tags: ['produtividade', 'planejamento', 'raid'],
  },
  {
    id: 'tpl_pomodoro_3',
    name: '3 Blocos de Foco Profundo',
    description: 'Complete 3 sessões de 25 minutos sem interrupções.',
    category: 'work',
    goal: 3,
    days: WEEKDAYS,
    color: '#EC4899',
    icon: 'briefcase-outline',
    reminderTime: '09:00',
    tags: ['deep work', 'timer', 'foco'],
  },
  {
    id: 'tpl_inbox_zero',
    name: 'Organizar Mesa & Pendências',
    description: 'Feche o expediente com ambiente limpo e mente leve.',
    category: 'work',
    goal: 1,
    days: WEEKDAYS,
    color: '#F43F5E',
    icon: 'briefcase-outline',
    reminderTime: '18:00',
    tags: ['organização', 'trabalho'],
  },

  // Pessoal & Lazer
  {
    id: 'tpl_creative_hobby',
    name: '20min de Hobby Criativo',
    description: 'Desenho, música, escrita ou qualquer projeto por prazer.',
    category: 'personal',
    goal: 1,
    days: [0, 3, 6],
    color: '#6366F1',
    icon: 'musical-notes-outline',
    reminderTime: null,
    tags: ['criatividade', 'lazer'],
  },
  {
    id: 'tpl_sleep_8h',
    name: 'Dormir no Horário',
    description: 'Respeite sua janela de descanso para acordar renovado.',
    category: 'personal',
    goal: 1,
    days: ALL_DAYS,
    color: '#6366F1',
    icon: 'bed-outline',
    reminderTime: '21:00',
    tags: ['sono', 'saúde', 'noite'],
  },
];

export const HABIT_TEMPLATE_PACKS: HabitTemplatePack[] = [
  {
    id: 'pack_solar_morning',
    name: 'Manhã Solar',
    subtitle: 'Energia, hidratação e clareza nos primeiros 30 minutos.',
    badge: '3 hábitos',
    accentColor: '#E85D22',
    icon: 'sunny',
    templateIds: ['tpl_morning_water', 'tpl_stretch_10', 'tpl_top_3'],
  },
  {
    id: 'pack_deep_focus',
    name: 'Modo Foco & Estudos',
    subtitle: 'Ritual de alta concentração para aprender mais rápido.',
    badge: '3 hábitos',
    accentColor: '#8B5CF6',
    icon: 'book',
    templateIds: ['tpl_deep_study', 'tpl_read_20', 'tpl_pomodoro_3'],
  },
  {
    id: 'pack_active_body',
    name: 'Corpo em Movimento',
    subtitle: 'Treino consistente, caminhada leve e hidratação.',
    badge: '3 hábitos',
    accentColor: '#F59E0B',
    icon: 'fitness',
    templateIds: ['tpl_workout', 'tpl_walk_30', 'tpl_water_8'],
  },
  {
    id: 'pack_calm_night',
    name: 'Noite Serena',
    subtitle: 'Desacelere a mente e melhore a qualidade do sono.',
    badge: '3 hábitos',
    accentColor: '#10B981',
    icon: 'moon',
    templateIds: ['tpl_gratitude_journal', 'tpl_screen_detox', 'tpl_sleep_8h'],
  },
  {
    id: 'pack_boss_slayer',
    name: 'Esquadrão Anti-Boss',
    subtitle: 'Cobre todas as fraquezas dos chefões semanais na Raid.',
    badge: '4 hábitos',
    accentColor: '#CD401C',
    icon: 'flame',
    templateIds: ['tpl_deep_study', 'tpl_workout', 'tpl_meditate_10', 'tpl_top_3'],
  },
];

export function getTemplateById(id: string): HabitTemplate | undefined {
  return HABIT_TEMPLATES.find((t) => t.id === id);
}

export function getTemplatesForPack(pack: HabitTemplatePack): HabitTemplate[] {
  return pack.templateIds
    .map((id) => getTemplateById(id))
    .filter((t): t is HabitTemplate => Boolean(t));
}

export function filterHabitTemplates(
  category: string = 'all',
  query: string = ''
): HabitTemplate[] {
  const normalizedQuery = query.trim().toLowerCase();
  return HABIT_TEMPLATES.filter((t) => {
    const matchesCategory = category === 'all' || t.category === category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      t.name.toLowerCase().includes(normalizedQuery) ||
      t.description.toLowerCase().includes(normalizedQuery) ||
      t.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
  });
}

export function normalizeRoutineName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isTemplateAlreadyAdded(
  template: Pick<HabitTemplate, 'name'>,
  existingRoutines: Pick<Routine, 'name'>[]
): boolean {
  const target = normalizeRoutineName(template.name);
  return existingRoutines.some((r) => normalizeRoutineName(r.name) === target);
}

export function createRoutineFromTemplate(
  template: HabitTemplate,
  idSuffix: string = ''
): Routine {
  const id = `${Date.now()}${idSuffix}`;
  return {
    id,
    name: template.name,
    days: [...template.days],
    goal: template.goal,
    category: template.category,
    color: template.color,
    icon: template.icon,
    reminderTime: template.reminderTime,
    notificationId: null,
    progress: 0,
    isCompleted: false,
    streak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    isPaused: false,
    updatedAt: new Date().toISOString(),
  };
}

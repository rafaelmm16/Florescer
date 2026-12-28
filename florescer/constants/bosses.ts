import { BossDefinition, CosmeticItem } from '../types/raid';

export const WEEKLY_BOSSES: BossDefinition[] = [
  {
    id: 'procrastination_specter',
    name: 'Espectro da Procrastinação',
    title: 'Senhor do "Depois eu Faço"',
    archetype: 'specter',
    lore: 'Uma névoa densa que rouba horas preciosas e adia metas importantes. Enfraquece diante de foco e estudo consistente.',
    baseHp: 900,
    attackPower: 18,
    counterAttackName: 'Névoa do Adiamento',
    weakCategories: ['work', 'study'],
    accentColor: '#E85D22',
    coreColor: '#FFB067',
    guaranteedLootIds: ['aura_solar_flare', 'title_mist_hunter'],
  },
  {
    id: 'inertia_golem',
    name: 'Golem da Inércia',
    title: 'Colosso de Obsidiana Bruta',
    archetype: 'golem',
    lore: 'Forjado pelo cansaço acumulado e pela falta de movimento. Sua carapaça racha com cada treino e cuidado com o corpo.',
    baseHp: 1150,
    attackPower: 22,
    counterAttackName: 'Impacto do Sedentarismo',
    weakCategories: ['fitness', 'health'],
    accentColor: '#F59E0B',
    coreColor: '#FDE68A',
    guaranteedLootIds: ['emblem_obsidian_shield', 'title_solar_forger'],
  },
  {
    id: 'distraction_hydra',
    name: 'Hidra da Distração',
    title: 'Enxame das Mil Notificações',
    archetype: 'hydra',
    lore: 'Cada cabeça sussurra uma urgência falsa. Apenas mente calma, leitura profunda e presença silenciam seu rugido.',
    baseHp: 1350,
    attackPower: 25,
    counterAttackName: 'Tempestade de Ruído',
    weakCategories: ['mind', 'study'],
    accentColor: '#8B5CF6',
    coreColor: '#DDD6FE',
    guaranteedLootIds: ['aura_amber_rings', 'emblem_petal_crest'],
  },
  {
    id: 'chaos_titan',
    name: 'Titã do Eclipse',
    title: 'Devorador de Ofensivas',
    archetype: 'titan',
    lore: 'O guardião ancestral do fim do ciclo. Exige disciplina total do grupo inteiro para preservar a luz do Florescer.',
    baseHp: 1650,
    attackPower: 30,
    counterAttackName: 'Eclipse Devastador',
    weakCategories: ['fitness', 'work', 'mind', 'health', 'study', 'personal'],
    accentColor: '#CD401C',
    coreColor: '#FFB067',
    guaranteedLootIds: ['aura_eclipse_crown', 'title_bloom_legend', 'emblem_phoenix_dot'],
  },
];

export const COSMETIC_LOOT: CosmeticItem[] = [
  // Auras
  {
    id: 'aura_solar_flare',
    name: 'Aura Chama Solar',
    slot: 'aura',
    rarity: 'raro',
    description: 'Um anel radiante em halftone terracota envolve seu avatar na arena.',
    accentColor: '#E85D22',
    icon: 'sunny',
    unlockHint: 'Derrote o Espectro da Procrastinação',
  },
  {
    id: 'aura_amber_rings',
    name: 'Órbita de Âmbar',
    slot: 'aura',
    rarity: 'epico',
    description: 'Anéis pontilhados dourados que pulsam a cada golpe crítico.',
    accentColor: '#FFB067',
    icon: 'planet',
    unlockHint: 'Derrote a Hidra da Distração',
  },
  {
    id: 'aura_eclipse_crown',
    name: 'Coroa do Eclipse',
    slot: 'aura',
    rarity: 'lendario',
    description: 'Halo obsidiana com núcleo solar ardente reservado aos vencedores do Titã.',
    accentColor: '#CD401C',
    icon: 'flame',
    unlockHint: 'Derrote o Titã do Eclipse',
  },

  // Titles
  {
    id: 'title_mist_hunter',
    name: 'Caçador de Névoa',
    slot: 'title',
    rarity: 'comum',
    description: 'Exibido sob seu nome na lista do grupo e nos registros de batalha.',
    accentColor: '#E85D22',
    icon: 'ribbon',
    unlockHint: 'Derrote o Espectro da Procrastinação',
  },
  {
    id: 'title_solar_forger',
    name: 'Forjador Solar',
    slot: 'title',
    rarity: 'raro',
    description: 'Símbolo de quem quebrou a carapaça do Golem da Inércia.',
    accentColor: '#F59E0B',
    icon: 'hammer',
    unlockHint: 'Derrote o Golem da Inércia',
  },
  {
    id: 'title_bloom_legend',
    name: 'Lenda do Florescer',
    slot: 'title',
    rarity: 'lendario',
    description: 'Título máximo concedido aos guardiões que superaram o Eclipse.',
    accentColor: '#CD401C',
    icon: 'trophy',
    unlockHint: 'Derrote o Titã do Eclipse',
  },

  // Emblems
  {
    id: 'emblem_obsidian_shield',
    name: 'Escudo de Obsidiana',
    slot: 'emblem',
    rarity: 'raro',
    description: 'Insígnia geométrica de resistência inabalável.',
    accentColor: '#090807',
    icon: 'shield-checkmark',
    unlockHint: 'Derrote o Golem da Inércia',
  },
  {
    id: 'emblem_petal_crest',
    name: 'Brasão das Pétalas',
    slot: 'emblem',
    rarity: 'epico',
    description: 'Selo halftone da harmonia entre mente e foco.',
    accentColor: '#8B5CF6',
    icon: 'flower',
    unlockHint: 'Derrote a Hidra da Distração',
  },
  {
    id: 'emblem_phoenix_dot',
    name: 'Sigilo da Fênix',
    slot: 'emblem',
    rarity: 'lendario',
    description: 'Sinal luminoso de renascimento após grandes batalhas.',
    accentColor: '#E85D22',
    icon: 'sparkles',
    unlockHint: 'Derrote o Titã do Eclipse',
  },
];

export function getBossById(id: string): BossDefinition {
  return WEEKLY_BOSSES.find((b) => b.id === id) || WEEKLY_BOSSES[0];
}

export function getCosmeticById(id: string | null | undefined): CosmeticItem | null {
  if (!id) return null;
  return COSMETIC_LOOT.find((c) => c.id === id) || null;
}

export function getRarityColor(rarity: CosmeticItem['rarity']): string {
  switch (rarity) {
    case 'lendario':
      return '#E85D22';
    case 'epico':
      return '#8B5CF6';
    case 'raro':
      return '#F59E0B';
    default:
      return '#7A7772';
  }
}

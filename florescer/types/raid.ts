export type CosmeticSlot = 'aura' | 'title' | 'emblem';

export type CosmeticRarity = 'comum' | 'raro' | 'epico' | 'lendario';

export interface CosmeticItem {
  id: string;
  name: string;
  slot: CosmeticSlot;
  rarity: CosmeticRarity;
  description: string;
  accentColor: string;
  icon: string;
  unlockHint: string;
}

export interface EquippedCosmetics {
  aura: string | null;
  title: string | null;
  emblem: string | null;
}

export type BossArchetype = 'specter' | 'golem' | 'hydra' | 'titan';

export interface BossDefinition {
  id: string;
  name: string;
  title: string;
  archetype: BossArchetype;
  lore: string;
  baseHp: number;
  attackPower: number;
  counterAttackName: string;
  weakCategories: string[]; // HabitCategory IDs
  accentColor: string;
  coreColor: string;
  guaranteedLootIds: string[];
}

export interface ActiveBossState {
  definitionId: string;
  name: string;
  title: string;
  archetype: BossArchetype;
  maxHp: number;
  currentHp: number;
  attackPower: number;
  counterAttackName: string;
  weakCategories: string[];
  accentColor: string;
  coreColor: string;
  level: number;
  defeated: boolean;
  defeatedAt?: string | null;
  weekKey: string; // e.g., "2026-W52"
}

export interface PartyMember {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  totalDamage: number;
  hitsCount: number;
  isStunned: boolean;
  isBot?: boolean;
  equipped: EquippedCosmetics;
  joinedAt: string;
}

export type BattleLogType =
  | 'attack'
  | 'crit'
  | 'counterattack'
  | 'victory'
  | 'loot'
  | 'join'
  | 'heal';

export interface BattleLogEntry {
  id: string;
  type: BattleLogType;
  actorId: string;
  actorName: string;
  message: string;
  damage?: number;
  isWeakness?: boolean;
  isCrit?: boolean;
  habitName?: string;
  timestamp: string;
}

export interface RaidParty {
  code: string;
  name: string;
  leaderId: string;
  boss: ActiveBossState;
  members: PartyMember[];
  battleLog: BattleLogEntry[];
  processedHitKeys: string[]; // Prevents duplicate damage for same habit/day
  defeatedBossCount: number;
  lastCounterAttackDate?: string | null;
  updatedAt: string;
}

export interface AttackResult {
  applied: boolean;
  damage: number;
  isCrit: boolean;
  isWeakness: boolean;
  bossDefeated: boolean;
  bossName: string;
  bossRemainingHp: number;
  bossMaxHp: number;
  unlockedLoot: CosmeticItem[];
  healedFromStun: boolean;
}

export interface CounterAttackResult {
  triggered: boolean;
  damagePerMember: number;
  missedHabitsCount: number;
  attackName: string;
  bossName: string;
}

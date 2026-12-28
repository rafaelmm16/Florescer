import { Routine } from '../types/routine';
import {
  ActiveBossState,
  AttackResult,
  BattleLogEntry,
  BossDefinition,
  CosmeticItem,
  CounterAttackResult,
  PartyMember,
  RaidParty,
} from '../types/raid';
import { COSMETIC_LOOT, getBossById, WEEKLY_BOSSES } from '../constants/bosses';
import { getTodayDateString } from './streak';

export const MAX_PLAYER_HP = 100;
export const MAX_BATTLE_LOG_ENTRIES = 60;

/**
 * Returns ISO week string like "2026-W52" for rotating weekly bosses.
 */
export function getWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Days left in the current week (Monday..Sunday cycle).
 */
export function getDaysLeftInWeek(date: Date = new Date()): number {
  const day = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return day === 0 ? 1 : 8 - day;
}

/**
 * Generates a readable 6-character invite code like "SOL482".
 */
export function generateInviteCode(): string {
  const prefixes = ['SOL', 'FLR', 'AUR', 'ZEN', 'LUX'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}${num}`;
}

/**
 * Scales boss HP cleanly based on party size and boss level.
 */
export function calculateScaledBossHp(baseHp: number, partySize: number, level: number = 1): number {
  const memberMultiplier = 1 + Math.max(0, partySize - 1) * 0.65;
  const levelMultiplier = 1 + Math.max(0, level - 1) * 0.2;
  return Math.round((baseHp * memberMultiplier * levelMultiplier) / 10) * 10;
}

/**
 * Picks a weekly boss deterministically by week index or explicit bossIndex.
 */
export function getBossDefinitionForIndex(index: number): BossDefinition {
  const normalized = ((index % WEEKLY_BOSSES.length) + WEEKLY_BOSSES.length) % WEEKLY_BOSSES.length;
  return WEEKLY_BOSSES[normalized];
}

export function createActiveBoss(
  definition: BossDefinition,
  partySize: number,
  level: number = 1,
  weekKey: string = getWeekKey()
): ActiveBossState {
  const maxHp = calculateScaledBossHp(definition.baseHp, partySize, level);
  return {
    definitionId: definition.id,
    name: definition.name,
    title: definition.title,
    archetype: definition.archetype,
    maxHp,
    currentHp: maxHp,
    attackPower: definition.attackPower + (level - 1) * 3,
    counterAttackName: definition.counterAttackName,
    weakCategories: definition.weakCategories,
    accentColor: definition.accentColor,
    coreColor: definition.coreColor,
    level,
    defeated: false,
    defeatedAt: null,
    weekKey,
  };
}

export function createPartyMember(
  id: string,
  name: string,
  options?: { isBot?: boolean }
): PartyMember {
  return {
    id,
    name: name.trim() || 'Guardião',
    hp: MAX_PLAYER_HP,
    maxHp: MAX_PLAYER_HP,
    totalDamage: 0,
    hitsCount: 0,
    isStunned: false,
    isBot: !!options?.isBot,
    equipped: {
      aura: null,
      title: null,
      emblem: null,
    },
    joinedAt: new Date().toISOString(),
  };
}

/**
 * Creates a brand new RaidParty with the weekly boss ready for combat.
 */
export function createRaidParty(params: {
  partyName: string;
  leaderId: string;
  leaderName: string;
  code?: string;
  bossIndex?: number;
  withAllies?: boolean;
}): RaidParty {
  const now = new Date();
  const weekKey = getWeekKey(now);
  const weekNumber = parseInt(weekKey.split('-W')[1] || '1', 10);
  const bossDef = getBossDefinitionForIndex(params.bossIndex ?? weekNumber);

  const leader = createPartyMember(params.leaderId, params.leaderName);
  const members: PartyMember[] = [leader];

  if (params.withAllies) {
    members.push(
      createPartyMember('ally_clara', 'Clara', { isBot: true }),
      createPartyMember('ally_lucas', 'Lucas', { isBot: true })
    );
  }

  const boss = createActiveBoss(bossDef, members.length, 1, weekKey);

  const initialLog: BattleLogEntry = {
    id: `log_init_${Date.now()}`,
    type: 'join',
    actorId: leader.id,
    actorName: leader.name,
    message: `${leader.name} iniciou a Raid contra ${boss.name} (${boss.maxHp} HP).`,
    timestamp: now.toISOString(),
  };

  return {
    code: (params.code || generateInviteCode()).toUpperCase(),
    name: params.partyName.trim() || 'Clã Solar',
    leaderId: leader.id,
    boss,
    members,
    battleLog: [initialLog],
    processedHitKeys: [],
    defeatedBossCount: 0,
    lastCounterAttackDate: null,
    updatedAt: now.toISOString(),
  };
}

export interface DamageCalculationInput {
  routine: Pick<Routine, 'id' | 'name' | 'goal' | 'streak' | 'category'>;
  boss: Pick<ActiveBossState, 'weakCategories'>;
  isStunned?: boolean;
  /** Optional deterministic RNG value in [0, 1) for testing */
  randomValue?: number;
}

export interface DamageBreakdown {
  damage: number;
  isCrit: boolean;
  isWeakness: boolean;
  streakBonusPct: number;
}

/**
 * Calculates damage dealt to the boss when completing a habit.
 * - Base damage: 45 + min(goal, 10) * 7
 * - Streak bonus: +8% per streak day (capped at +80%)
 * - Weakness multiplier: 1.35x if habit category matches boss weakness
 * - Critical hit: 15% chance (25% if streak >= 5) -> 1.6x damage
 * - Stunned penalty: 0.75x damage (completing the habit still heals +25 HP!)
 */
export function calculateHabitDamage({
  routine,
  boss,
  isStunned = false,
  randomValue,
}: DamageCalculationInput): DamageBreakdown {
  const goalFactor = Math.max(1, Math.min(routine.goal || 1, 10));
  const baseDamage = 45 + goalFactor * 7;

  const streakDays = Math.max(0, routine.streak || 0);
  const streakBonusPct = Math.min(80, streakDays * 8);
  const streakMultiplier = 1 + streakBonusPct / 100;

  const isWeakness =
    !!routine.category && boss.weakCategories.includes(routine.category);
  const weaknessMultiplier = isWeakness ? 1.35 : 1;

  const critChance = streakDays >= 5 ? 0.25 : 0.15;
  const roll = typeof randomValue === 'number' ? randomValue : Math.random();
  const isCrit = roll < critChance;
  const critMultiplier = isCrit ? 1.6 : 1;

  const stunMultiplier = isStunned ? 0.75 : 1;

  const damage = Math.max(
    15,
    Math.round(
      baseDamage * streakMultiplier * weaknessMultiplier * critMultiplier * stunMultiplier
    )
  );

  return {
    damage,
    isCrit,
    isWeakness,
    streakBonusPct,
  };
}

/**
 * Resolves a habit completion attack against the active Raid Boss.
 * Returns updated party state, unlocked loot items, and an AttackResult summary.
 */
export function applyHabitAttack(
  party: RaidParty,
  params: {
    memberId: string;
    memberName: string;
    routine: Pick<Routine, 'id' | 'name' | 'goal' | 'streak' | 'category'>;
    dateStr?: string;
    randomValue?: number;
  }
): { party: RaidParty; result: AttackResult } {
  const dateStr = params.dateStr || getTodayDateString();
  const hitKey = `${params.memberId}:${params.routine.id}:${dateStr}`;

  // Prevent duplicate damage if already attacked with this habit today or boss already defeated
  if (party.boss.defeated || party.processedHitKeys.includes(hitKey)) {
    return {
      party,
      result: {
        applied: false,
        damage: 0,
        isCrit: false,
        isWeakness: false,
        bossDefeated: party.boss.defeated,
        bossName: party.boss.name,
        bossRemainingHp: party.boss.currentHp,
        bossMaxHp: party.boss.maxHp,
        unlockedLoot: [],
        healedFromStun: false,
      },
    };
  }

  const nowIso = new Date().toISOString();
  let members = [...party.members];
  let memberIdx = members.findIndex((m) => m.id === params.memberId);

  if (memberIdx === -1) {
    const newMember = createPartyMember(params.memberId, params.memberName);
    members.push(newMember);
    memberIdx = members.length - 1;
  }

  const currentMember = members[memberIdx];
  const breakdown = calculateHabitDamage({
    routine: params.routine,
    boss: party.boss,
    isStunned: currentMember.isStunned,
    randomValue: params.randomValue,
  });

  const nextBossHp = Math.max(0, party.boss.currentHp - breakdown.damage);
  const bossDefeated = nextBossHp === 0;

  // Recover HP slightly when completing a habit while hurt/stunned
  let nextMemberHp = currentMember.hp;
  let healedFromStun = false;
  if (currentMember.isStunned) {
    nextMemberHp = Math.min(currentMember.maxHp, currentMember.hp + 25);
    healedFromStun = true;
  } else if (currentMember.hp < currentMember.maxHp) {
    nextMemberHp = Math.min(currentMember.maxHp, currentMember.hp + 5);
  }

  members[memberIdx] = {
    ...currentMember,
    hp: nextMemberHp,
    isStunned: nextMemberHp <= 0,
    totalDamage: currentMember.totalDamage + breakdown.damage,
    hitsCount: currentMember.hitsCount + 1,
  };

  const newLogs: BattleLogEntry[] = [];

  const flavorTag = breakdown.isCrit
    ? 'Golpe CRÍTICO! '
    : breakdown.isWeakness
    ? 'Super efetivo! '
    : '';

  newLogs.push({
    id: `log_atk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: breakdown.isCrit ? 'crit' : 'attack',
    actorId: currentMember.id,
    actorName: currentMember.name,
    message: `${flavorTag}${currentMember.name} concluiu "${params.routine.name}" e causou ${breakdown.damage} de dano!`,
    damage: breakdown.damage,
    isCrit: breakdown.isCrit,
    isWeakness: breakdown.isWeakness,
    habitName: params.routine.name,
    timestamp: nowIso,
  });

  if (healedFromStun) {
    newLogs.push({
      id: `log_heal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'heal',
      actorId: currentMember.id,
      actorName: currentMember.name,
      message: `${currentMember.name} se recuperou do atordoamento (+25 HP).`,
      timestamp: nowIso,
    });
  }

  let unlockedLoot: CosmeticItem[] = [];
  if (bossDefeated) {
    const bossDef = getBossById(party.boss.definitionId);
    unlockedLoot = bossDef.guaranteedLootIds
      .map((id) => COSMETIC_LOOT.find((item) => item.id === id))
      .filter((item): item is CosmeticItem => Boolean(item));

    newLogs.unshift({
      id: `log_vic_${Date.now()}`,
      type: 'victory',
      actorId: currentMember.id,
      actorName: currentMember.name,
      message: `🏆 ${party.boss.name} foi derrotado! Loot cosmético desbloqueado para todo o grupo.`,
      timestamp: nowIso,
    });
  }

  const updatedParty: RaidParty = {
    ...party,
    boss: {
      ...party.boss,
      currentHp: nextBossHp,
      defeated: bossDefeated,
      defeatedAt: bossDefeated ? nowIso : party.boss.defeatedAt,
    },
    members,
    processedHitKeys: [...party.processedHitKeys.slice(-150), hitKey],
    battleLog: [...newLogs, ...party.battleLog].slice(0, MAX_BATTLE_LOG_ENTRIES),
    defeatedBossCount: bossDefeated ? party.defeatedBossCount + 1 : party.defeatedBossCount,
    updatedAt: nowIso,
  };

  return {
    party: updatedParty,
    result: {
      applied: true,
      damage: breakdown.damage,
      isCrit: breakdown.isCrit,
      isWeakness: breakdown.isWeakness,
      bossDefeated,
      bossName: party.boss.name,
      bossRemainingHp: nextBossHp,
      bossMaxHp: party.boss.maxHp,
      unlockedLoot,
      healedFromStun,
    },
  };
}

/**
 * Triggers a Boss Counter-Attack when the party fails habits on a given day.
 * Deals damage to every party member's HP proportional to missed habits.
 */
export function applyBossCounterAttack(
  party: RaidParty,
  missedHabitsCount: number,
  dateStr: string = getTodayDateString()
): { party: RaidParty; result: CounterAttackResult } {
  if (party.boss.defeated || missedHabitsCount <= 0) {
    return {
      party,
      result: {
        triggered: false,
        damagePerMember: 0,
        missedHabitsCount: 0,
        attackName: party.boss.counterAttackName,
        bossName: party.boss.name,
      },
    };
  }

  const cappedMissed = Math.min(missedHabitsCount, 5);
  const damagePerMember = Math.min(
    45,
    Math.round(party.boss.attackPower * (0.65 + cappedMissed * 0.2))
  );

  const nowIso = new Date().toISOString();
  const updatedMembers = party.members.map((member) => {
    const nextHp = Math.max(0, member.hp - damagePerMember);
    return {
      ...member,
      hp: nextHp,
      isStunned: nextHp === 0,
    };
  });

  const logEntry: BattleLogEntry = {
    id: `log_ctr_${Date.now()}`,
    type: 'counterattack',
    actorId: party.boss.definitionId,
    actorName: party.boss.name,
    message: `⚡ ${party.boss.name} usou "${party.boss.counterAttackName}" por ${missedHabitsCount} ${
      missedHabitsCount === 1 ? 'hábito pendente' : 'hábitos pendentes'
    } e causou -${damagePerMember} HP em todo o grupo!`,
    damage: damagePerMember,
    timestamp: nowIso,
  };

  return {
    party: {
      ...party,
      members: updatedMembers,
      battleLog: [logEntry, ...party.battleLog].slice(0, MAX_BATTLE_LOG_ENTRIES),
      lastCounterAttackDate: dateStr,
      updatedAt: nowIso,
    },
    result: {
      triggered: true,
      damagePerMember,
      missedHabitsCount,
      attackName: party.boss.counterAttackName,
      bossName: party.boss.name,
    },
  };
}

/**
 * Summons the next boss in the rotation and restores party HP for a fresh encounter.
 */
export function summonNextBoss(party: RaidParty, nextBossId?: string): RaidParty {
  const currentIdx = WEEKLY_BOSSES.findIndex((b) => b.id === party.boss.definitionId);
  const nextDef = nextBossId
    ? getBossById(nextBossId)
    : getBossDefinitionForIndex((currentIdx >= 0 ? currentIdx : 0) + 1);

  const nextLevel = party.boss.defeated ? party.boss.level + 1 : party.boss.level;
  const nextBoss = createActiveBoss(nextDef, party.members.length, nextLevel);
  const nowIso = new Date().toISOString();

  const refreshedMembers = party.members.map((m) => ({
    ...m,
    hp: m.maxHp,
    isStunned: false,
  }));

  const logEntry: BattleLogEntry = {
    id: `log_summon_${Date.now()}`,
    type: 'join',
    actorId: nextBoss.definitionId,
    actorName: nextBoss.name,
    message: `🔥 Novo chefão invocado: ${nextBoss.name} (Nv. ${nextBoss.level} • ${nextBoss.maxHp} HP). HP do grupo restaurado!`,
    timestamp: nowIso,
  };

  return {
    ...party,
    boss: nextBoss,
    members: refreshedMembers,
    processedHitKeys: [],
    battleLog: [logEntry, ...party.battleLog].slice(0, MAX_BATTLE_LOG_ENTRIES),
    updatedAt: nowIso,
  };
}

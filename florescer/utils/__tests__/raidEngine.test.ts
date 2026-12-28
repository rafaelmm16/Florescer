import {
  applyBossCounterAttack,
  applyHabitAttack,
  calculateHabitDamage,
  calculateScaledBossHp,
  createRaidParty,
  summonNextBoss,
} from '../raidEngine';

describe('Cooperative Boss Fight Raid Engine', () => {
  it('scales boss HP cleanly with party size and boss level', () => {
    const soloHp = calculateScaledBossHp(1000, 1, 1);
    const trioHp = calculateScaledBossHp(1000, 3, 1);
    const level2Hp = calculateScaledBossHp(1000, 1, 2);

    expect(soloHp).toBe(1000);
    expect(trioHp).toBeGreaterThan(soloHp);
    expect(level2Hp).toBeGreaterThan(soloHp);
  });

  it('applies streak bonus, weakness multiplier, and critical hits correctly', () => {
    const baseRoutine = {
      id: 'h1',
      name: 'Estudar TypeScript',
      goal: 2,
      streak: 5,
      category: 'study',
    };

    const normalHit = calculateHabitDamage({
      routine: baseRoutine,
      boss: { weakCategories: ['fitness'] },
      randomValue: 0.9, // no crit
    });

    const weaknessHit = calculateHabitDamage({
      routine: baseRoutine,
      boss: { weakCategories: ['study'] },
      randomValue: 0.9, // no crit
    });

    const critHit = calculateHabitDamage({
      routine: baseRoutine,
      boss: { weakCategories: ['study'] },
      randomValue: 0.05, // guaranteed crit
    });

    expect(normalHit.isWeakness).toBe(false);
    expect(normalHit.isCrit).toBe(false);
    expect(weaknessHit.isWeakness).toBe(true);
    expect(weaknessHit.damage).toBeGreaterThan(normalHit.damage);
    expect(critHit.isCrit).toBe(true);
    expect(critHit.damage).toBeGreaterThan(weaknessHit.damage);
  });

  it('applies idempotent habit attacks and unlocks cosmetic loot upon defeating the boss', () => {
    let party = createRaidParty({
      partyName: 'Clã Solar',
      leaderId: 'rafael',
      leaderName: 'Rafael',
      bossIndex: 0, // Procrastination Specter
    });

    // Lower boss HP to test finishing blow
    party.boss.currentHp = 40;

    const first = applyHabitAttack(party, {
      memberId: 'rafael',
      memberName: 'Rafael',
      routine: {
        id: 'study_1',
        name: '1h de Estudo',
        goal: 1,
        streak: 3,
        category: 'study',
      },
      dateStr: '2026-12-28',
      randomValue: 0.5,
    });

    expect(first.result.applied).toBe(true);
    expect(first.result.bossDefeated).toBe(true);
    expect(first.party.boss.currentHp).toBe(0);
    expect(first.result.unlockedLoot.length).toBeGreaterThan(0);
    expect(first.party.defeatedBossCount).toBe(1);

    // Repeating same habit on same day should not double-apply
    const duplicate = applyHabitAttack(first.party, {
      memberId: 'rafael',
      memberName: 'Rafael',
      routine: {
        id: 'study_1',
        name: '1h de Estudo',
        goal: 1,
        streak: 3,
        category: 'study',
      },
      dateStr: '2026-12-28',
      randomValue: 0.5,
    });
    expect(duplicate.result.applied).toBe(false);
  });

  it('drains HP of every party member on boss counter-attack and heals on next habit when stunned', () => {
    const party = createRaidParty({
      partyName: 'Esquadrão',
      leaderId: 'rafael',
      leaderName: 'Rafael',
      bossIndex: 1,
      withAllies: true,
    });

    const { party: afterCounter, result } = applyBossCounterAttack(party, 3, '2026-12-28');
    expect(result.triggered).toBe(true);
    expect(result.damagePerMember).toBeGreaterThan(0);
    for (const member of afterCounter.members) {
      expect(member.hp).toBe(100 - result.damagePerMember);
    }

    // Force stunned state and verify recovery upon completing a habit
    afterCounter.members[0].hp = 0;
    afterCounter.members[0].isStunned = true;

    const recovery = applyHabitAttack(afterCounter, {
      memberId: 'rafael',
      memberName: 'Rafael',
      routine: {
        id: 'run_1',
        name: 'Corrida 5km',
        goal: 1,
        streak: 1,
        category: 'fitness',
      },
      dateStr: '2026-12-28',
      randomValue: 0.9,
    });

    expect(recovery.result.healedFromStun).toBe(true);
    expect(recovery.party.members[0].hp).toBe(25);
    expect(recovery.party.members[0].isStunned).toBe(false);
  });

  it('summons the next boss in rotation and restores full party HP', () => {
    const party = createRaidParty({
      partyName: 'Clã Solar',
      leaderId: 'rafael',
      leaderName: 'Rafael',
      bossIndex: 0,
    });
    party.boss.defeated = true;
    party.boss.currentHp = 0;
    party.members[0].hp = 40;

    const next = summonNextBoss(party);
    expect(next.boss.definitionId).not.toBe(party.boss.definitionId);
    expect(next.boss.level).toBe(2);
    expect(next.boss.defeated).toBe(false);
    expect(next.boss.currentHp).toBe(next.boss.maxHp);
    expect(next.members[0].hp).toBe(100);
  });
});

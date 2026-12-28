import { create } from 'zustand';
import { Routine } from '../types/routine';
import {
  AttackResult,
  CosmeticSlot,
  CounterAttackResult,
  EquippedCosmetics,
  RaidParty,
} from '../types/raid';
import {
  applyBossCounterAttack,
  applyHabitAttack,
  createRaidParty,
  summonNextBoss,
} from '../utils/raidEngine';
import {
  createRemoteRaid,
  fetchRemoteRaid,
  getLocalPlayerIdentity,
  joinRemoteRaid,
  loadLocalRaidState,
  saveLocalRaidState,
  sendRemoteAttack,
  syncRemoteRaid,
} from '../services/raidService';
import { getTodayDateString } from '../utils/streak';

interface RaidStore {
  party: RaidParty | null;
  unlockedLootIds: string[];
  equipped: EquippedCosmetics;
  playerId: string;
  playerName: string;
  isLoading: boolean;
  isSyncing: boolean;
  isOnline: boolean;
  lastAttack: AttackResult | null;
  lastCounterAttack: CounterAttackResult | null;

  loadRaid: () => Promise<void>;
  refreshRemoteRaid: () => Promise<void>;
  startNewParty: (partyName: string, options?: { withAllies?: boolean; bossIndex?: number }) => Promise<void>;
  joinPartyByCode: (code: string) => Promise<{ success: boolean; error?: string }>;
  leaveParty: () => Promise<void>;
  attackWithRoutine: (routine: Routine) => Promise<AttackResult | null>;
  triggerCounterAttack: (missedHabitsCount: number) => Promise<CounterAttackResult | null>;
  summonNextBossAction: (bossId?: string) => Promise<void>;
  equipCosmetic: (slot: CosmeticSlot, itemId: string | null) => Promise<void>;
  clearBattleFeedback: () => void;
}

export const useRaidStore = create<RaidStore>((set, get) => ({
  party: null,
  unlockedLootIds: [],
  equipped: { aura: null, title: null, emblem: null },
  playerId: 'current_user',
  playerName: 'Você',
  isLoading: true,
  isSyncing: false,
  isOnline: false,
  lastAttack: null,
  lastCounterAttack: null,

  loadRaid: async () => {
    set({ isLoading: true });
    const [identity, local] = await Promise.all([
      getLocalPlayerIdentity(),
      loadLocalRaidState(),
    ]);

    set({
      playerId: identity.id,
      playerName: identity.name,
      party: local.party,
      unlockedLootIds: local.unlockedLootIds,
      equipped: local.equipped,
      isLoading: false,
    });

    // Background refresh from server if party exists
    if (local.party?.code) {
      get().refreshRemoteRaid();
    }
  },

  refreshRemoteRaid: async () => {
    const { party, unlockedLootIds, equipped } = get();
    if (!party?.code) return;
    set({ isSyncing: true });

    const remote = await fetchRemoteRaid(party.code);
    if (remote) {
      const localTime = Date.parse(party.updatedAt || '0');
      const remoteTime = Date.parse(remote.updatedAt || '0');
      if (remoteTime >= localTime) {
        set({ party: remote, isOnline: true, isSyncing: false });
        await saveLocalRaidState(remote, unlockedLootIds, equipped);
        return;
      }
      // Local is newer -> push local state
      const synced = await syncRemoteRaid(party);
      set({
        party: synced || party,
        isOnline: !!synced,
        isSyncing: false,
      });
      return;
    }

    set({ isOnline: false, isSyncing: false });
  },

  startNewParty: async (partyName, options) => {
    const identity = await getLocalPlayerIdentity();
    const { unlockedLootIds, equipped } = get();

    const newParty = createRaidParty({
      partyName,
      leaderId: identity.id,
      leaderName: identity.name,
      withAllies: options?.withAllies,
      bossIndex: options?.bossIndex,
    });

    // Apply player's equipped cosmetics to leader entry
    newParty.members = newParty.members.map((m) =>
      m.id === identity.id ? { ...m, equipped } : m
    );

    set({
      party: newParty,
      playerId: identity.id,
      playerName: identity.name,
      lastAttack: null,
      lastCounterAttack: null,
    });
    await saveLocalRaidState(newParty, unlockedLootIds, equipped);

    // Register on Express/MongoDB backend (offline-safe)
    const remote = await createRemoteRaid(newParty);
    if (remote) {
      set({ party: remote, isOnline: true });
      await saveLocalRaidState(remote, unlockedLootIds, equipped);
    }
  },

  joinPartyByCode: async (code) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      return { success: false, error: 'Digite um código de sala válido.' };
    }

    const identity = await getLocalPlayerIdentity();
    const { unlockedLootIds, equipped } = get();
    set({ isSyncing: true });

    const res = await joinRemoteRaid({
      code: cleaned,
      memberId: identity.id,
      memberName: identity.name,
      equipped,
    });

    if (res.party) {
      set({
        party: res.party,
        playerId: identity.id,
        playerName: identity.name,
        isOnline: true,
        isSyncing: false,
      });
      await saveLocalRaidState(res.party, unlockedLootIds, equipped);
      return { success: true };
    }

    set({ isSyncing: false, isOnline: false });
    return { success: false, error: res.error || 'Sala não encontrada.' };
  },

  leaveParty: async () => {
    const { unlockedLootIds, equipped } = get();
    set({ party: null, lastAttack: null, lastCounterAttack: null, isOnline: false });
    await saveLocalRaidState(null, unlockedLootIds, equipped);
  },

  attackWithRoutine: async (routine) => {
    let { party, unlockedLootIds, equipped, playerId, playerName } = get();

    // Ensure local raid state is loaded even if HomeScreen calls before RaidScreen
    if (!party) {
      const local = await loadLocalRaidState();
      if (!local.party) return null;
      const identity = await getLocalPlayerIdentity();
      party = local.party;
      unlockedLootIds = local.unlockedLootIds;
      equipped = local.equipped;
      playerId = identity.id;
      playerName = identity.name;
    }

    const todayStr = getTodayDateString();
    const { party: updatedParty, result } = applyHabitAttack(party, {
      memberId: playerId,
      memberName: playerName,
      routine,
      dateStr: todayStr,
    });

    if (!result.applied) return null;

    const newLootIds = Array.from(
      new Set([...unlockedLootIds, ...result.unlockedLoot.map((l) => l.id)])
    );

    set({
      party: updatedParty,
      unlockedLootIds: newLootIds,
      lastAttack: result,
    });
    await saveLocalRaidState(updatedParty, newLootIds, equipped);

    // Sync hit with backend
    const hitKey = `${playerId}:${routine.id}:${todayStr}`;
    sendRemoteAttack({
      code: updatedParty.code,
      memberId: playerId,
      memberName: playerName,
      habitName: routine.name,
      hitKey,
      damage: result.damage,
      isCrit: result.isCrit,
      isWeakness: result.isWeakness,
    }).then((remoteParty) => {
      if (remoteParty) {
        set({ party: remoteParty, isOnline: true });
        saveLocalRaidState(remoteParty, newLootIds, equipped);
      }
    });

    return result;
  },

  triggerCounterAttack: async (missedHabitsCount) => {
    const { party, unlockedLootIds, equipped } = get();
    if (!party) return null;

    const { party: updatedParty, result } = applyBossCounterAttack(party, missedHabitsCount);
    if (!result.triggered) return null;

    set({
      party: updatedParty,
      lastCounterAttack: result,
    });
    await saveLocalRaidState(updatedParty, unlockedLootIds, equipped);

    syncRemoteRaid(updatedParty).then((remote) => {
      if (remote) {
        set({ party: remote, isOnline: true });
      }
    });

    return result;
  },

  summonNextBossAction: async (bossId) => {
    const { party, unlockedLootIds, equipped } = get();
    if (!party) return;

    const updatedParty = summonNextBoss(party, bossId);
    set({
      party: updatedParty,
      lastAttack: null,
      lastCounterAttack: null,
    });
    await saveLocalRaidState(updatedParty, unlockedLootIds, equipped);

    syncRemoteRaid(updatedParty).then((remote) => {
      if (remote) {
        set({ party: remote, isOnline: true });
      }
    });
  },

  equipCosmetic: async (slot, itemId) => {
    const { party, unlockedLootIds, equipped, playerId } = get();
    if (itemId && !unlockedLootIds.includes(itemId)) return;

    const nextEquipped: EquippedCosmetics = {
      ...equipped,
      [slot]: equipped[slot] === itemId ? null : itemId,
    };

    let nextParty = party;
    if (party) {
      nextParty = {
        ...party,
        members: party.members.map((m) =>
          m.id === playerId ? { ...m, equipped: nextEquipped } : m
        ),
        updatedAt: new Date().toISOString(),
      };
    }

    set({ equipped: nextEquipped, party: nextParty });
    await saveLocalRaidState(nextParty, unlockedLootIds, nextEquipped);

    if (nextParty) {
      syncRemoteRaid(nextParty).then((remote) => {
        if (remote) set({ party: remote, isOnline: true });
      });
    }
  },

  clearBattleFeedback: () => {
    set({ lastAttack: null, lastCounterAttack: null });
  },
}));

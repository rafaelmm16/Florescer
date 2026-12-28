import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl, USER_PROFILE_KEY } from './database';
import { EquippedCosmetics, RaidParty } from '../types/raid';

export const RAID_STORAGE_KEY = '@florescer_raid_party_v1';
export const RAID_LOOT_STORAGE_KEY = '@florescer_raid_unlocked_loot_v1';
export const RAID_EQUIPPED_STORAGE_KEY = '@florescer_raid_equipped_v1';

export interface LocalPlayerIdentity {
  id: string;
  name: string;
}

export async function getLocalPlayerIdentity(): Promise<LocalPlayerIdentity> {
  try {
    const raw = await AsyncStorage.getItem(USER_PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const name = (p.name || 'Guardião').trim();
      const id =
        (p.email && p.email.trim().toLowerCase()) ||
        name.toLowerCase().replace(/\s+/g, '_') ||
        'current_user';
      return { id, name };
    }
  } catch {}
  return { id: 'current_user', name: 'Você' };
}

async function getRaidHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const apiToken = process.env.EXPO_PUBLIC_API_TOKEN?.trim();
  if (apiToken) {
    headers['Authorization'] = `Bearer ${apiToken}`;
  }
  const identity = await getLocalPlayerIdentity();
  headers['x-user-id'] = identity.id;
  return headers;
}

export async function loadLocalRaidState(): Promise<{
  party: RaidParty | null;
  unlockedLootIds: string[];
  equipped: EquippedCosmetics;
}> {
  try {
    const [partyRaw, lootRaw, equippedRaw] = await Promise.all([
      AsyncStorage.getItem(RAID_STORAGE_KEY),
      AsyncStorage.getItem(RAID_LOOT_STORAGE_KEY),
      AsyncStorage.getItem(RAID_EQUIPPED_STORAGE_KEY),
    ]);

    return {
      party: partyRaw ? JSON.parse(partyRaw) : null,
      unlockedLootIds: lootRaw ? JSON.parse(lootRaw) : [],
      equipped: equippedRaw
        ? JSON.parse(equippedRaw)
        : { aura: null, title: null, emblem: null },
    };
  } catch {
    return {
      party: null,
      unlockedLootIds: [],
      equipped: { aura: null, title: null, emblem: null },
    };
  }
}

export async function saveLocalRaidState(
  party: RaidParty | null,
  unlockedLootIds: string[],
  equipped: EquippedCosmetics
): Promise<void> {
  try {
    const ops: Promise<void>[] = [
      AsyncStorage.setItem(RAID_LOOT_STORAGE_KEY, JSON.stringify(unlockedLootIds)),
      AsyncStorage.setItem(RAID_EQUIPPED_STORAGE_KEY, JSON.stringify(equipped)),
    ];
    if (party) {
      ops.push(AsyncStorage.setItem(RAID_STORAGE_KEY, JSON.stringify(party)));
    } else {
      ops.push(AsyncStorage.removeItem(RAID_STORAGE_KEY));
    }
    await Promise.all(ops);
  } catch (e) {
    console.warn('[Raid] Failed to persist local state:', e);
  }
}

export async function createRemoteRaid(party: RaidParty): Promise<RaidParty | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const headers = await getRaidHeaders();

    const res = await fetch(`${getApiBaseUrl()}/raids/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ party }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      return data.party || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchRemoteRaid(code: string): Promise<RaidParty | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const headers = await getRaidHeaders();

    const res = await fetch(`${getApiBaseUrl()}/raids/${encodeURIComponent(code.trim().toUpperCase())}`, {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      return data.party || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function joinRemoteRaid(params: {
  code: string;
  memberId: string;
  memberName: string;
  equipped: EquippedCosmetics;
}): Promise<{ party: RaidParty | null; error?: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const headers = await getRaidHeaders();

    const res = await fetch(`${getApiBaseUrl()}/raids/join`, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await res.json();
    if (res.ok && data.party) {
      return { party: data.party };
    }
    return { party: null, error: data.error || 'Não foi possível entrar na sala.' };
  } catch {
    return {
      party: null,
      error: 'Servidor offline. Verifique se a API do Florescer está rodando.',
    };
  }
}

export async function sendRemoteAttack(params: {
  code: string;
  memberId: string;
  memberName: string;
  habitName: string;
  hitKey: string;
  damage: number;
  isCrit: boolean;
  isWeakness: boolean;
}): Promise<RaidParty | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const headers = await getRaidHeaders();

    const res = await fetch(`${getApiBaseUrl()}/raids/${encodeURIComponent(params.code)}/attack`, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      return data.party || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function syncRemoteRaid(party: RaidParty): Promise<RaidParty | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const headers = await getRaidHeaders();

    const res = await fetch(`${getApiBaseUrl()}/raids/${encodeURIComponent(party.code)}/sync`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ party }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      return data.party || null;
    }
    return null;
  } catch {
    return null;
  }
}

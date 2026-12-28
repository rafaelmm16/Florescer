const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { MongoClient } = require('mongodb');

// Load environment variables (supports .env and atlas-credentials.env)
const envFilePaths = [
  path.resolve(__dirname, '..', '.env'),
  path.resolve(__dirname, '..', 'atlas-credentials.env'),
];

for (const p of envFilePaths) {
  if (fs.existsSync(p)) {
    require('dotenv').config({ path: p });
  }
}
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const API_SECRET_TOKEN = (process.env.API_SECRET_TOKEN || '').trim();

// Configurable CORS (restricts origins when CORS_ORIGIN is set)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow native mobile clients (no Origin header) or when CORS_ORIGIN is unset in local dev
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origem não permitida pelo CORS.'));
    },
  })
);
app.use(express.json({ limit: '5mb' }));

// Lightweight in-memory rate limiter (120 requests/minute per IP)
const rateBucket = new Map();
app.use((req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  entry.count += 1;
  if (entry.count > 120) {
    return res.status(429).json({ error: 'Muitas requisições. Tente novamente em instantes.' });
  }
  return next();
});

// Optional Bearer token authentication for protected API routes
function requireApiAuth(req, res, next) {
  if (!API_SECRET_TOKEN) return next();
  const authHeader = req.headers.authorization || '';
  if (authHeader === `Bearer ${API_SECRET_TOKEN}`) {
    return next();
  }
  return res.status(401).json({ error: 'Não autorizado. Token Bearer inválido ou ausente.' });
}

/**
 * Merges incoming routines with stored routines using updatedAt timestamps per ID.
 */
function mergeRoutinesByUpdatedAt(existing = [], incoming = []) {
  const byId = new Map();
  for (const item of existing) {
    if (item && item.id) byId.set(item.id, item);
  }
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      const prevTime = prev.updatedAt ? Date.parse(prev.updatedAt) : 0;
      const nextTime = item.updatedAt ? Date.parse(item.updatedAt) : Date.now();
      byId.set(item.id, nextTime >= prevTime ? item : prev);
    }
  }
  // Preserve incoming order for items present in incoming, followed by any remote-only items
  const incomingIds = new Set(incoming.map((r) => r && r.id).filter(Boolean));
  const ordered = [];
  for (const item of incoming) {
    if (item && item.id && byId.has(item.id)) {
      ordered.push(byId.get(item.id));
    }
  }
  for (const [id, item] of byId.entries()) {
    if (!incomingIds.has(id)) {
      ordered.push(item);
    }
  }
  return ordered;
}

// MongoDB Atlas connection setup strictly from environment variable
const rawUri = process.env.MONGODB_URI;
const mongoUri = rawUri
  ? rawUri.includes('?')
    ? rawUri
    : `${rawUri}/?retryWrites=true&w=majority`
  : null;

const clusterHost =
  rawUri && rawUri.includes('@')
    ? (rawUri.split('@')[1] || '').split('/')[0]
    : 'MongoDB Atlas';

let cachedClient = null;
let cachedDb = null;

async function getDatabase() {
  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI não foi configurada nas variáveis de ambiente (.env ou atlas-credentials.env).'
    );
  }

  if (cachedDb) return cachedDb;

  if (!cachedClient) {
    cachedClient = new MongoClient(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    await cachedClient.connect();
    console.log('[MongoDB Atlas] Conectado com sucesso ao cluster!');
  }
  cachedDb = cachedClient.db('florescer');
  return cachedDb;
}

// Health & Status check endpoint
app.get('/api/health', async (req, res) => {
  if (!mongoUri) {
    return res.status(503).json({
      status: 'offline',
      database: 'missing_credentials',
      message: 'Configure MONGODB_URI no arquivo .env local para sincronizar na nuvem.',
    });
  }

  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });
    res.json({
      status: 'ok',
      database: 'connected',
      cluster: clusterHost,
      authProtected: !!API_SECRET_TOKEN,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[MongoDB Atlas Health Error]:', error.message);
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: error.message,
    });
  }
});

function getUserId(req) {
  const customId = req.headers['x-user-id'] || req.query.userId;
  if (customId && typeof customId === 'string' && customId.trim() !== '') {
    return customId.trim().slice(0, 128);
  }
  return 'current_user';
}

// GET Profile
app.get('/api/profile', requireApiAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const db = await getDatabase();
    const profile = await db.collection('profiles').findOne({ _id: userId });
    if (!profile) {
      return res.json({ profile: null, isConfigured: false });
    }
    res.json({
      profile: {
        name: profile.name || '',
        email: profile.email || '',
        bio: profile.bio || '',
        imageUri: profile.imageUri || null,
        isConfigured: profile.isConfigured || false,
        updatedAt: profile.updatedAt,
      },
      isConfigured: !!profile.isConfigured,
    });
  } catch (error) {
    console.error('[GET /api/profile Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST Profile (Save/Update)
app.post('/api/profile', requireApiAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, email, bio, imageUri } = req.body;
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'O nome é obrigatório.' });
    }

    const db = await getDatabase();
    const updateDoc = {
      name: name.trim(),
      email: email ? email.trim() : '',
      bio: bio ? bio.trim() : '',
      imageUri: imageUri || null,
      isConfigured: true,
      updatedAt: new Date(),
    };

    await db.collection('profiles').updateOne(
      { _id: userId },
      { $set: updateDoc },
      { upsert: true }
    );

    console.log(`[MongoDB Atlas] Perfil [${userId}] de "${updateDoc.name}" salvo com sucesso.`);
    res.json({ success: true, profile: updateDoc });
  } catch (error) {
    console.error('[POST /api/profile Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET Routines
app.get('/api/routines', requireApiAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const db = await getDatabase();
    const doc = await db.collection('routines').findOne({ _id: `${userId}_routines` });
    res.json({ routines: doc?.routines || [] });
  } catch (error) {
    console.error('[GET /api/routines Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST Routines (Conflict-safe merge or full replace when replace=true)
app.post('/api/routines', requireApiAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { routines, replace } = req.body;
    if (!Array.isArray(routines)) {
      return res.status(400).json({ error: 'Routines deve ser um array.' });
    }

    const db = await getDatabase();
    const docId = `${userId}_routines`;
    let finalRoutines = routines;

    if (!replace) {
      const existingDoc = await db.collection('routines').findOne({ _id: docId });
      if (existingDoc && Array.isArray(existingDoc.routines)) {
        finalRoutines = mergeRoutinesByUpdatedAt(existingDoc.routines, routines);
      }
    }

    await db.collection('routines').updateOne(
      { _id: docId },
      { $set: { routines: finalRoutines, updatedAt: new Date() } },
      { upsert: true }
    );

    res.json({ success: true, count: finalRoutines.length, routines: finalRoutines });
  } catch (error) {
    console.error('[POST /api/routines Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// COOPERATIVE RAID / BOSS FIGHT ENDPOINTS
// ============================================================

const inMemoryRaids = new Map();

async function loadRaidByCode(code) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return null;

  if (mongoUri) {
    try {
      const db = await getDatabase();
      const doc = await db.collection('raids').findOne({ _id: normalized });
      if (doc) return doc.party;
    } catch (e) {
      console.warn('[Raid MongoDB Read Fallback]:', e.message);
    }
  }
  return inMemoryRaids.get(normalized) || null;
}

async function saveRaidParty(party) {
  const normalized = String(party.code || '').trim().toUpperCase();
  const stamped = {
    ...party,
    code: normalized,
    updatedAt: new Date().toISOString(),
  };

  inMemoryRaids.set(normalized, stamped);

  if (mongoUri) {
    try {
      const db = await getDatabase();
      await db.collection('raids').updateOne(
        { _id: normalized },
        { $set: { party: stamped, updatedAt: new Date() } },
        { upsert: true }
      );
    } catch (e) {
      console.warn('[Raid MongoDB Write Fallback]:', e.message);
    }
  }
  return stamped;
}

// POST /api/raids/create — Create or register a cooperative Raid Party
app.post('/api/raids/create', requireApiAuth, async (req, res) => {
  try {
    const { party } = req.body;
    if (!party || !party.code || !party.boss) {
      return res.status(400).json({ error: 'Dados da Raid inválidos.' });
    }
    const saved = await saveRaidParty(party);
    res.json({ success: true, party: saved });
  } catch (error) {
    console.error('[POST /api/raids/create Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/raids/:code — Fetch current shared Raid state
app.get('/api/raids/:code', requireApiAuth, async (req, res) => {
  try {
    const party = await loadRaidByCode(req.params.code);
    if (!party) {
      return res.status(404).json({ error: 'Sala de Raid não encontrada.' });
    }
    res.json({ success: true, party });
  } catch (error) {
    console.error('[GET /api/raids/:code Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/raids/join — Join an existing Raid Party by invite code
app.post('/api/raids/join', requireApiAuth, async (req, res) => {
  try {
    const { code, memberId, memberName, equipped } = req.body;
    const party = await loadRaidByCode(code);
    if (!party) {
      return res.status(404).json({ error: 'Código de sala não encontrado. Verifique com seus amigos.' });
    }

    const uid = memberId || getUserId(req);
    const displayName = (memberName || 'Guardião').trim();
    const existing = party.members.find((m) => m.id === uid);

    if (!existing) {
      const nowIso = new Date().toISOString();
      party.members.push({
        id: uid,
        name: displayName,
        hp: 100,
        maxHp: 100,
        totalDamage: 0,
        hitsCount: 0,
        isStunned: false,
        isBot: false,
        equipped: equipped || { aura: null, title: null, emblem: null },
        joinedAt: nowIso,
      });

      // Scale boss maxHp & currentHp proportionally when a new friend joins
      if (!party.boss.defeated) {
        const hpBonus = Math.round(party.boss.maxHp * 0.25);
        party.boss.maxHp += hpBonus;
        party.boss.currentHp += hpBonus;
      }

      party.battleLog.unshift({
        id: `log_join_${Date.now()}`,
        type: 'join',
        actorId: uid,
        actorName: displayName,
        message: `${displayName} entrou na Raid! O chefão ganhou reforço de HP para o desafio em grupo.`,
        timestamp: nowIso,
      });
      party.battleLog = party.battleLog.slice(0, 60);
    }

    const saved = await saveRaidParty(party);
    res.json({ success: true, party: saved });
  } catch (error) {
    console.error('[POST /api/raids/join Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/raids/:code/attack — Apply an idempotent habit attack to the shared boss
app.post('/api/raids/:code/attack', requireApiAuth, async (req, res) => {
  try {
    const party = await loadRaidByCode(req.params.code);
    if (!party) {
      return res.status(404).json({ error: 'Sala de Raid não encontrada.' });
    }

    const { memberId, memberName, habitName, hitKey, damage, isCrit, isWeakness } = req.body;
    if (!hitKey || typeof damage !== 'number' || damage <= 0) {
      return res.status(400).json({ error: 'Dados de ataque inválidos.' });
    }

    if (party.boss.defeated || (party.processedHitKeys || []).includes(hitKey)) {
      return res.json({ success: true, applied: false, party });
    }

    const uid = memberId || getUserId(req);
    const displayName = (memberName || 'Guardião').trim();
    const nowIso = new Date().toISOString();

    let member = party.members.find((m) => m.id === uid);
    if (!member) {
      member = {
        id: uid,
        name: displayName,
        hp: 100,
        maxHp: 100,
        totalDamage: 0,
        hitsCount: 0,
        isStunned: false,
        equipped: { aura: null, title: null, emblem: null },
        joinedAt: nowIso,
      };
      party.members.push(member);
    }

    const clampedDamage = Math.min(400, Math.max(10, Math.round(damage)));
    party.boss.currentHp = Math.max(0, party.boss.currentHp - clampedDamage);
    const bossDefeated = party.boss.currentHp === 0;
    party.boss.defeated = bossDefeated;
    if (bossDefeated) {
      party.boss.defeatedAt = nowIso;
      party.defeatedBossCount = (party.defeatedBossCount || 0) + 1;
    }

    if (member.isStunned) {
      member.hp = Math.min(member.maxHp, member.hp + 25);
      member.isStunned = member.hp <= 0;
    } else if (member.hp < member.maxHp) {
      member.hp = Math.min(member.maxHp, member.hp + 5);
    }
    member.totalDamage += clampedDamage;
    member.hitsCount += 1;

    party.processedHitKeys = [...(party.processedHitKeys || []).slice(-150), hitKey];

    const prefix = isCrit ? 'Golpe CRÍTICO! ' : isWeakness ? 'Super efetivo! ' : '';
    party.battleLog.unshift({
      id: `log_atk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: isCrit ? 'crit' : 'attack',
      actorId: uid,
      actorName: displayName,
      message: `${prefix}${displayName} concluiu "${habitName || 'Hábito'}" e causou ${clampedDamage} de dano!`,
      damage: clampedDamage,
      isCrit: !!isCrit,
      isWeakness: !!isWeakness,
      habitName: habitName || 'Hábito',
      timestamp: nowIso,
    });

    if (bossDefeated) {
      party.battleLog.unshift({
        id: `log_vic_${Date.now()}`,
        type: 'victory',
        actorId: uid,
        actorName: displayName,
        message: `🏆 ${party.boss.name} foi derrotado! Loot cosmético desbloqueado para o grupo.`,
        timestamp: nowIso,
      });
    }

    party.battleLog = party.battleLog.slice(0, 60);
    const saved = await saveRaidParty(party);
    res.json({ success: true, applied: true, bossDefeated, party: saved });
  } catch (error) {
    console.error('[POST /api/raids/:code/attack Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/raids/:code/sync — Sync updated party state (counterattack, equip, next boss)
app.post('/api/raids/:code/sync', requireApiAuth, async (req, res) => {
  try {
    const { party } = req.body;
    if (!party || !party.code) {
      return res.status(400).json({ error: 'Payload de Raid inválido.' });
    }
    const saved = await saveRaidParty(party);
    res.json({ success: true, party: saved });
  } catch (error) {
    console.error('[POST /api/raids/:code/sync Error]:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Florescer Backend API rodando na porta ${PORT}`);
  const safeUri = mongoUri ? mongoUri.replace(/:[^:]*@/, ':****@') : 'Não configurado (modo local)';
  console.log(`📡 MongoDB Atlas: ${safeUri}`);
  console.log(`🔒 Auth Bearer: ${API_SECRET_TOKEN ? 'Ativada' : 'Desativada (dev local)'}`);
});

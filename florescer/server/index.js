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

app.listen(PORT, () => {
  console.log(`🚀 Florescer Backend API rodando na porta ${PORT}`);
  const safeUri = mongoUri ? mongoUri.replace(/:[^:]*@/, ':****@') : 'Não configurado (modo local)';
  console.log(`📡 MongoDB Atlas: ${safeUri}`);
  console.log(`🔒 Auth Bearer: ${API_SECRET_TOKEN ? 'Ativada' : 'Desativada (dev local)'}`);
});

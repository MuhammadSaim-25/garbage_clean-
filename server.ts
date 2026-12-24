import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { DecodedIdToken, getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'saim.yousuf25@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  return {
    projectId: parsed.projectId,
    firestoreDatabaseId: parsed.firestoreDatabaseId,
  };
}

const firebaseConfig = loadFirebaseConfig();

// Starter Tier: initialize firebase-admin strictly with projectId for verifyIdToken only (no IAM required).
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const VALID_DISTRICTS = new Set([
  'South',
  'East',
  'Central',
  'West',
  'Korangi',
  'Malir',
  'Keamari',
]);

const VALID_CATEGORIES = new Set([
  'Solid Waste',
  'Open Manhole',
  'Sewerage Overflow',
  'Blocked Storm Drain',
  'Illegal Dumping',
  'Street Sweeping',
]);

const VALID_SEVERITIES = new Set(['Low', 'Medium', 'High', 'Critical']);

const VALID_STATUSES = new Set([
  'Reported',
  'Verified',
  'Dispatched',
  'Resolved',
]);

const DISTRICT_SLA_HOURS: Record<string, number> = {
  South: 18,
  East: 22,
  Central: 20,
  West: 28,
  Korangi: 26,
  Malir: 32,
  Keamari: 30,
};

const SEVERITY_SLA_MULTIPLIER: Record<string, number> = {
  Critical: 0.25,
  High: 0.5,
  Medium: 1,
  Low: 1.5,
};

interface AuthedRequest extends Request {
  decodedUser?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Bearer authorization token.' });
    return;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authorization token.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    req.decodedUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Token verification failed.' });
  }
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function isInKarachiBounds(lat: unknown, lng: unknown): boolean {
  if (lat === undefined && lng === undefined) return true;
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= 24.5 && lat <= 25.6 && lng >= 66.5 && lng <= 67.6;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 1. Health & service readiness
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'saaf-karachi-api',
      firebaseConfigured: Boolean(firebaseConfig.projectId),
      projectId: firebaseConfig.projectId,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Karachi civic metadata & official helplines
  app.get('/api/meta/districts', (_req, res) => {
    res.json({
      districts: Array.from(VALID_DISTRICTS).map((name) => ({
        name,
        targetSlaHours: DISTRICT_SLA_HOURS[name] ?? 24,
      })),
      helplines: [
        { code: '1128', label: 'SSWMB Solid Waste Helpline' },
        { code: '1339', label: 'KW&SC Water & Sewerage' },
        { code: '115', label: 'Edhi Emergency Service' },
        { code: '15', label: 'Police Madadgar' },
      ],
    });
  });

  // 3. Server-side report payload validation & SLA calculation
  app.post('/api/reports/validate', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ valid: false, errors: ['Invalid JSON payload.'] });
      return;
    }

    const errors: string[] = [];
    const title = cleanText(body.title, 140);
    const description = cleanText(body.description, 1500);
    const category = cleanText(body.category, 60);
    const severity = cleanText(body.severity, 20);
    const district = cleanText(body.district, 30);
    const neighborhood = cleanText(body.neighborhood, 100);
    const landmark = cleanText(body.landmark, 160);
    const reporterName = cleanText(body.reporterName, 80);

    if (title.length < 3) errors.push('Title must be at least 3 characters.');
    if (description.length < 5) {
      errors.push('Description must be at least 5 characters.');
    }
    if (!VALID_CATEGORIES.has(category)) errors.push('Invalid report category.');
    if (!VALID_SEVERITIES.has(severity)) errors.push('Invalid severity level.');
    if (!VALID_DISTRICTS.has(district)) errors.push('Invalid Karachi district.');
    if (neighborhood.length < 2) {
      errors.push('Neighborhood must be at least 2 characters.');
    }
    if (landmark.length < 1) errors.push('Landmark is required.');
    if (reporterName.length < 1) errors.push('Reporter name is required.');
    if (!isInKarachiBounds(body.lat, body.lng)) {
      errors.push('Coordinates must be within Karachi bounds.');
    }

    if (errors.length > 0) {
      res.status(400).json({ valid: false, errors });
      return;
    }

    const baseSla = DISTRICT_SLA_HOURS[district] ?? 24;
    const multiplier = SEVERITY_SLA_MULTIPLIER[severity] ?? 1;
    const slaHours = Math.max(2, Math.round(baseSla * multiplier));
    const ticketSuffix = `${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;

    res.json({
      valid: true,
      suggestedId: `SK-${ticketSuffix}`,
      slaHours,
      sanitized: {
        title,
        description,
        category,
        severity,
        district,
        neighborhood,
        landmark,
        reporterName,
        ...(typeof body.lat === 'number' && typeof body.lng === 'number'
          ? { lat: Number(body.lat.toFixed(6)), lng: Number(body.lng.toFixed(6)) }
          : {}),
      },
    });
  });

  // 4. Protected identity verification endpoint (Bearer Firebase ID Token)
  app.get('/api/auth/me', requireFirebaseAuth, (req: AuthedRequest, res) => {
    const user = req.decodedUser!;
    const isAdmin =
      Boolean(user.email_verified) &&
      typeof user.email === 'string' &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

    res.json({
      uid: user.uid,
      email: user.email ?? null,
      emailVerified: Boolean(user.email_verified),
      name: typeof user.name === 'string' ? user.name : null,
      isAdmin,
    });
  });

  // 5. Server-side civic analytics aggregation
  app.post('/api/analytics/summary', (req, res) => {
    const body = req.body as { reports?: unknown } | null;
    if (!body || !Array.isArray(body.reports)) {
      res.status(400).json({ error: 'reports array is required.' });
      return;
    }
    const items = body.reports.slice(0, 500);
    const byDistrict: Record<
      string,
      { total: number; open: number; resolved: number }
    > = {};
    const byStatus: Record<string, number> = {
      Reported: 0,
      Verified: 0,
      Dispatched: 0,
      Resolved: 0,
    };

    let resolved = 0;
    let hazardsCount = 0;
    let total = 0;

    for (const raw of items) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const district = cleanText(item.district, 30);
      const status = cleanText(item.status, 30);
      const severity = cleanText(item.severity, 20);
      const category = cleanText(item.category, 60);
      if (!VALID_DISTRICTS.has(district) || !VALID_STATUSES.has(status)) {
        continue;
      }

      total += 1;
      byStatus[status] = (byStatus[status] || 0) + 1;
      if (!byDistrict[district]) {
        byDistrict[district] = { total: 0, open: 0, resolved: 0 };
      }
      byDistrict[district].total += 1;

      if (status === 'Resolved') {
        resolved += 1;
        byDistrict[district].resolved += 1;
      } else {
        byDistrict[district].open += 1;
        if (
          severity === 'Critical' ||
          severity === 'High' ||
          category === 'Open Manhole' ||
          category === 'Blocked Storm Drain'
        ) {
          hazardsCount += 1;
        }
      }
    }

    const open = total - resolved;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    res.json({
      total,
      resolved,
      open,
      resolutionRate,
      hazardsCount,
      byDistrict,
      byStatus,
    });
  });

  // Catch-all for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error('Server error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  );

  // Mount Vite middleware in dev, static assets in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Saaf Karachi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  AuthStoreError,
  activateAdminPassword,
  authenticateAdmin,
  bootstrapFirstSuperAdmin,
  createAdminUser,
  deleteAdminUser,
  getAuthSystemStatus,
  isValidRole,
  listAdminUsers,
  reissueAdminActivation,
  revokeSessionToken,
  updateAdminUser,
  verifyActivationToken,
  verifySessionToken,
  type PublicAdminUser,
} from './server/authStore.ts';
import {
  CmsStoreError,
  getAdminCmsBundle,
  getPublishedCmsConfig,
  resolveMediaFilePath,
} from './server/cmsStore.ts';
import {
  createInCollection,
  getCollection,
  getContentStore,
  replaceCollection,
  setScreenTimeBenefits,
  setStoryTopics,
} from './server/contentStore.ts';
import {
  deleteContent,
  deleteActivitySheet,
  getActivitySheet,
  getContentById,
  getContentBySlug,
  getSiteConfig,
  listActivitySheets,
  listContent,
  saveSiteConfig,
  SupabaseStoreError,
  upsertActivitySheet,
  upsertContent,
  uploadToSupabaseStorage,
  type ActivitySheetInput,
  type ActivitySheetRecord,
} from './server/supabaseStore.ts';

const PORT = Number(process.env.PORT) || 5000;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const SESSION_COOKIE_NAME = 'zippy_admin_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const ALLOWED_ORIGINS = new Set(
  [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ]
    .map((origin) => origin?.trim().replace(/\/+$/, ''))
    .filter((origin): origin is string => Boolean(origin)),
);

function isAllowedOrigin(origin: string): boolean {
  const normalizedOrigin = origin.replace(/\/+$/, '');
  if (ALLOWED_ORIGINS.has(normalizedOrigin)) return true;
  try {
    const parsed = new URL(normalizedOrigin);
    return parsed.protocol === 'https:' &&
      parsed.port === '' &&
      parsed.hostname.endsWith('.app.github.dev');
  } catch {
    return false;
  }
}

interface AuthenticatedRequest extends express.Request {
  adminUser?: PublicAdminUser;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function extractSessionToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    `Max-Age=${SESSION_TTL_SECONDS}`,
    'Path=/',
    'HttpOnly',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Max-Age=0',
    'Path=/',
    'HttpOnly',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyMutationOrigin(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === host || isAllowedOrigin(parsed.origin)) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ code: 'CSRF_BLOCKED', message: 'Invalid request origin.' });
}

function requireAdminAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ code: 'UNAUTHENTICATED', message: 'Authentication required.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ code: 'SESSION_INVALID', message: 'Session expired or invalid.' });
    return;
  }
  if (!isValidRole(user.role) || user.status !== 'active') {
    res.status(403).json({
      code: 'ROLE_NOT_AUTHORIZED',
      message: 'Access denied: Authorized admin role required.',
    });
    return;
  }
  req.adminUser = user;
  next();
}

function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (!req.adminUser || req.adminUser.role !== 'super_admin') {
    res.status(403).json({
      code: 'FORBIDDEN',
      message: 'Super Admin privileges are required for this action.',
    });
    return;
  }
  next();
}

function getLegacyAdminRoles(role: PublicAdminUser['role']): string[] {
  switch (role) {
    case 'super_admin':
      return ['super_admin'];
    case 'site_theme_manager':
      return ['site_manager'];
    case 'content_editor':
      return ['book_manager', 'series_manager', 'article_manager'];
    default:
      return [];
  }
}

function handleRouteError(res: express.Response, err: unknown): void {
  if (err instanceof AuthStoreError || err instanceof CmsStoreError || err instanceof SupabaseStoreError) {
    res.status(err.status).json({ code: err.code, message: err.message });
    return;
  }
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' });
}

function requireContentEditor(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  const role = req.adminUser?.role;
  if (role !== 'super_admin' && role !== 'content_editor') {
    res.status(403).json({ code: 'FORBIDDEN', message: 'Content Editor privileges are required.' });
    return;
  }
  next();
}

function requireContentReader(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  const role = req.adminUser?.role;
  if (
    role !== 'super_admin' &&
    role !== 'site_theme_manager' &&
    role !== 'content_editor' &&
    role !== 'moderator'
  ) {
    res.status(403).json({ code: 'FORBIDDEN', message: 'CMS access is not available for this role.' });
    return;
  }
  next();
}

function requireSiteManager(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (req.adminUser?.role !== 'super_admin' && req.adminUser?.role !== 'site_theme_manager') {
    res.status(403).json({ code: 'FORBIDDEN', message: 'Site Manager privileges are required.' });
    return;
  }
  next();
}

function requireReviewer(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  const role = req.adminUser?.role;
  if (role !== 'super_admin' && role !== 'moderator' && role !== 'content_editor') {
    res.status(403).json({ code: 'FORBIDDEN', message: 'Content review privileges are required.' });
    return;
  }
  next();
}

async function uploadRequest(req: express.Request, res: express.Response): Promise<void> {
  const allowedTypes: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
    'application/pdf': 'pdf',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
  };
  let bytes: Buffer;
  let mimeType = '';
  let suppliedName = '';
  if (Buffer.isBuffer(req.body)) {
    bytes = req.body;
    mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    suppliedName = String(req.headers['x-file-name'] || '');
  } else {
    const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
    const match = /^data:([^;,]+);base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(dataUrl);
    if (!match) {
      res.status(400).json({ code: 'INVALID_UPLOAD', message: 'A valid base64 data URL or binary file is required.' });
      return;
    }
    mimeType = match[1].toLowerCase();
    bytes = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
    suppliedName = typeof body.filename === 'string' ? body.filename : '';
  }
  const extension = allowedTypes[mimeType];
  if (!extension || bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
    res.status(400).json({ code: 'INVALID_UPLOAD', message: 'Unsupported file type or upload size.' });
    return;
  }
  if (
    (mimeType === 'application/pdf' && bytes.subarray(0, 5).toString() !== '%PDF-') ||
    (mimeType === 'image/png' && bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') ||
    (mimeType === 'image/jpeg' && bytes.subarray(0, 3).toString('hex') !== 'ffd8ff') ||
    (mimeType === 'image/webp' &&
      (bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP')) ||
    ((mimeType === 'image/x-icon' || mimeType === 'image/vnd.microsoft.icon') &&
      bytes.subarray(0, 4).toString('hex') !== '00000100')
  ) {
    res.status(400).json({ code: 'INVALID_UPLOAD', message: 'Uploaded file contents do not match the declared type.' });
    return;
  }
  const baseName = path.basename(suppliedName)
    .replace(/\.[^.]*$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  const filename = `${crypto.randomUUID()}-${baseName || 'upload'}.${extension}`;
  try {
    const url = await uploadToSupabaseStorage({ bytes, mimeType, filename });
    res.status(201).json({ url });
  } catch (err) {
    handleRouteError(res, err);
  }
}

function normalizeContentMutation(
  input: unknown,
  existing: Record<string, unknown> = {},
): Record<string, unknown> {
  const body = input && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
  const { intendedStatus, ...content } = body;
  const status =
    typeof content.status === 'string'
      ? content.status
      : typeof intendedStatus === 'string'
        ? intendedStatus
        : typeof existing.status === 'string'
          ? existing.status
          : 'draft';
  return { ...existing, ...content, status };
}

function normalizeActivitySheetText(
  value: unknown,
  existing: { en: string; bn: string } = { en: '', bn: '' },
): { en: string; bn: string } {
  if (typeof value === 'string') return { en: value, bn: value };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return existing;
  const record = value as Record<string, unknown>;
  return {
    en: typeof record.en === 'string' ? record.en : existing.en,
    bn: typeof record.bn === 'string' ? record.bn : existing.bn,
  };
}

function normalizeActivitySheetMutation(
  input: unknown,
  existing?: ActivitySheetRecord | null,
): { value?: ActivitySheetInput; error?: string } {
  const body = input && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
  const isLocalizedTextInput = (value: unknown) =>
    typeof value === 'string' ||
    (value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      ['en', 'bn'].every((key) => {
        const field = (value as Record<string, unknown>)[key];
        return field === undefined || typeof field === 'string';
      }));
  if (body.title !== undefined && !isLocalizedTextInput(body.title)) {
    return { error: 'Title must be a string or an English/Bangla text object.' };
  }
  if (body.description !== undefined && !isLocalizedTextInput(body.description)) {
    return { error: 'Description must be a string or an English/Bangla text object.' };
  }
  if (body.subject !== undefined && typeof body.subject !== 'string') {
    return { error: 'Subject must be a string.' };
  }
  if (body.age_group !== undefined && body.age_group !== null && typeof body.age_group !== 'string') {
    return { error: 'Age group must be a string or null.' };
  }
  if (
    (body.thumbnail_url !== undefined && body.thumbnail_url !== null && typeof body.thumbnail_url !== 'string') ||
    (body.pdf_url !== undefined && body.pdf_url !== null && typeof body.pdf_url !== 'string')
  ) {
    return { error: 'File URLs must be strings or null.' };
  }
  const title = normalizeActivitySheetText(body.title, existing?.title);
  const description = normalizeActivitySheetText(body.description, existing?.description);
  const subject = typeof body.subject === 'string' ? body.subject.trim() : existing?.subject || '';
  const status = body.status ?? existing?.status ?? 'draft';
  const ageGroup = body.age_group === undefined
    ? existing?.age_group ?? null
    : typeof body.age_group === 'string'
      ? body.age_group.trim() || null
      : null;
  const thumbnailUrl = body.thumbnail_url === undefined
    ? existing?.thumbnail_url ?? null
    : typeof body.thumbnail_url === 'string'
      ? body.thumbnail_url.trim() || null
      : null;
  const pdfUrl = body.pdf_url === undefined
    ? existing?.pdf_url ?? null
    : typeof body.pdf_url === 'string'
      ? body.pdf_url.trim() || null
      : null;

  if (!title.en.trim() && !title.bn.trim()) {
    return { error: 'At least one English or Bangla title is required.' };
  }
  if (!subject) return { error: 'A subject is required.' };
  if (status !== 'draft' && status !== 'published') {
    return { error: 'Status must be draft or published.' };
  }
  if (status === 'published' && !pdfUrl) {
    return { error: 'A PDF file is required before publishing an activity sheet.' };
  }

  return {
    value: {
      ...(existing ? { id: existing.id } : {}),
      title,
      subject,
      age_group: ageGroup,
      description,
      thumbnail_url: thumbnailUrl,
      pdf_url: pdfUrl,
      status,
    },
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (!origin) {
      next();
      return;
    }
    if (!isAllowedOrigin(origin)) {
      res.status(403).json({ code: 'CORS_ORIGIN_BLOCKED', message: 'Origin is not allowed.' });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Requested-With, X-Admin-Preview-Role, X-File-Name',
    );
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '70mb' }));
  app.use(express.urlencoded({ extended: true, limit: '70mb' }));

  // Auth status & session inspection
  app.get('/api/auth/status', (_req, res) => {
    res.json(getAuthSystemStatus());
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractSessionToken(req);
    if (!token) {
      res.status(401).json({ code: 'UNAUTHENTICATED', message: 'Not signed in.' });
      return;
    }
    const user = verifySessionToken(token);
    if (!user) {
      clearSessionCookie(req, res);
      res.status(401).json({ code: 'SESSION_INVALID', message: 'Session expired.' });
      return;
    }
    res.json({ user, token });
  });

  // One-time initial Super Admin bootstrap (locks automatically once claimed)
  app.post('/api/auth/bootstrap', verifyMutationOrigin, (req, res) => {
    try {
      const { name, email, password } = req.body ?? {};
      const result = bootstrapFirstSuperAdmin({
        name: String(name || ''),
        email: String(email || ''),
        password: String(password || ''),
      });
      setSessionCookie(req, res, result.token);
      res.status(201).json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Admin Sign In
  app.post('/api/auth/login', verifyMutationOrigin, (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const result = authenticateAdmin({
        email: String(email || ''),
        password: String(password || ''),
      });
      setSessionCookie(req, res, result.token);
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Verify Activation Code (pre-check for activation link / code)
  app.post('/api/auth/verify-activation', verifyMutationOrigin, (req, res) => {
    try {
      const { email, activationCode } = req.body ?? {};
      const result = verifyActivationToken({
        email: String(email || ''),
        activationCode: String(activationCode || ''),
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // First-Time Password Activation
  app.post('/api/auth/activate', verifyMutationOrigin, (req, res) => {
    try {
      const { email, activationCode, password } = req.body ?? {};
      const result = activateAdminPassword({
        email: String(email || ''),
        activationCode: String(activationCode || ''),
        password: String(password || ''),
      });
      setSessionCookie(req, res, result.token);
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  // Sign Out
  app.post('/api/auth/logout', verifyMutationOrigin, (req, res) => {
    const token = extractSessionToken(req);
    if (token && verifySessionToken(token)) {
      revokeSessionToken(token);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Legacy website session bridge
  app.post('/api/admin/session', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ authorized: false, code: 'EMAIL_REQUIRED' });
      return;
    }
    const token = extractSessionToken(req);
    const user = token ? verifySessionToken(token) : null;
    if (!user || user.email.trim().toLowerCase() !== email) {
      res.status(401).json({ authorized: false, code: 'UNAUTHENTICATED' });
      return;
    }
    res.json({
      authorized: true,
      token,
      member: {
        id: user.id,
        email: user.email,
        name: user.name,
        roles: getLegacyAdminRoles(user.role),
        addedAt: user.createdAt,
      },
    });
  });

  // SUPER_ADMIN Admin User Management
  app.get('/api/admin/users', requireAdminAuth, requireSuperAdmin, (_req, res) => {
    res.json({ users: listAdminUsers() });
  });

  app.post(
    '/api/admin/users',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    (req: AuthenticatedRequest, res) => {
      try {
        const { name, email, role, initialPassword } = req.body ?? {};
        const result = createAdminUser({
          name: String(name || ''),
          email: String(email || ''),
          role: String(role || ''),
          initialPassword:
            typeof initialPassword === 'string' && initialPassword.length > 0
              ? initialPassword
              : undefined,
        });
        res.status(201).json(result);
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  const handleUpdateAdminUser = (req: AuthenticatedRequest, res: express.Response) => {
    try {
      const targetId = String(req.params.id || '');
      const { name, email, role, status } = req.body ?? {};
      const result = updateAdminUser(req.adminUser!.id, targetId, {
        name: name !== undefined ? String(name) : undefined,
        email: email !== undefined ? String(email) : undefined,
        role: role !== undefined ? String(role) : undefined,
        status: status !== undefined ? status : undefined,
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  };

  app.patch(
    '/api/admin/users/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    handleUpdateAdminUser,
  );

  app.put(
    '/api/admin/users/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    handleUpdateAdminUser,
  );

  app.post(
    '/api/admin/users/:id/reissue-activation',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    (req: AuthenticatedRequest, res) => {
      try {
        const targetId = String(req.params.id || '');
        if (targetId === req.adminUser!.id) {
          res.status(400).json({
            code: 'SELF_RESET_FORBIDDEN',
            message: 'Cannot reissue activation on your own active Super Admin session.',
          });
          return;
        }
        const result = reissueAdminActivation(targetId);
        res.json({ ...result, mode: 'activation' });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.post(
    '/api/admin/users/:id/reset-password',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    (req: AuthenticatedRequest, res) => {
      try {
        const targetId = String(req.params.id || '');
        if (targetId === req.adminUser!.id) {
          res.status(400).json({
            code: 'SELF_RESET_FORBIDDEN',
            message: 'Cannot trigger a forced reset on your own active Super Admin session.',
          });
          return;
        }
        const result = reissueAdminActivation(targetId);
        res.json({ ...result, mode: 'reset' });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.delete(
    '/api/admin/users/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSuperAdmin,
    (req: AuthenticatedRequest, res) => {
      try {
        const targetId = String(req.params.id || '');
        deleteAdminUser(req.adminUser!.id, targetId);
        res.json({ ok: true });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  // Published content and site configuration
  app.get('/api/site-config', async (_req, res) => {
    try {
      const record = await getSiteConfig();
      const siteConfig = record?.published_config ?? getPublishedCmsConfig();
      res.json({ siteConfig, branding: siteConfig.branding ?? {} });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/cms', async (_req, res) => {
    try {
      const [record, books, series, articles] = await Promise.all([
        getSiteConfig(),
        listContent('books', true),
        listContent('series', true),
        listContent('articles', true),
      ]);
      const siteConfig = record?.published_config ?? getPublishedCmsConfig();
      res.json({
        siteConfig,
        branding: siteConfig.branding ?? {},
        books,
        series,
        articles,
        articleCategories: [],
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/books', async (_req, res) => {
    try {
      res.json({ books: await listContent('books', true) });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/series', async (_req, res) => {
    try {
      res.json({ series: await listContent('series', true) });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/articles', async (_req, res) => {
    try {
      res.json({ articles: await listContent('articles', true) });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/activity-sheets', async (req, res) => {
    try {
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : undefined;
      res.json({ activitySheets: await listActivitySheets(subject || undefined, true) });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/admin/activity-sheets', requireAdminAuth, requireContentEditor, async (_req, res) => {
    try {
      res.json({ activitySheets: await listActivitySheets() });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.post(
    '/api/admin/activity-sheets',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const normalized = normalizeActivitySheetMutation(req.body);
        if (!normalized.value) {
          res.status(400).json({ code: 'INVALID_ACTIVITY_SHEET', message: normalized.error });
          return;
        }
        const activitySheet = await upsertActivitySheet(normalized.value);
        res.status(201).json({ activitySheet });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.put(
    '/api/admin/activity-sheets/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const existing = await getActivitySheet(String(req.params.id || ''));
        if (!existing) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Activity sheet not found.' });
          return;
        }
        const normalized = normalizeActivitySheetMutation(req.body, existing);
        if (!normalized.value) {
          res.status(400).json({ code: 'INVALID_ACTIVITY_SHEET', message: normalized.error });
          return;
        }
        const activitySheet = await upsertActivitySheet(normalized.value);
        res.json({ activitySheet });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.delete(
    '/api/admin/activity-sheets/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const deleted = await deleteActivitySheet(String(req.params.id || ''));
        if (!deleted) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Activity sheet not found.' });
          return;
        }
        res.json({ ok: true });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.get('/api/cms/pages/:slug', async (req, res) => {
    try {
      const slug = String(req.params.slug || '');
      const storedPage = await getContentBySlug('cms_pages', slug);
      const siteConfig = await getSiteConfig();
      const configuredPages = siteConfig?.published_config.dynamicPages;
      const configuredPage =
        configuredPages && typeof configuredPages === 'object'
          ? (configuredPages as Record<string, unknown>)[slug]
          : null;
      const page = storedPage?.status === 'published'
        ? storedPage
        : siteConfig?.published_config.status === 'published'
          ? configuredPage
          : null;
      if (!page || typeof page !== 'object') {
        res.status(404).json({ code: 'NOT_FOUND', message: 'Published page not found.' });
        return;
      }
      res.json({ page });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'zippy-child-backend' });
  });

  app.get('/api/story-topics', (_req, res) => {
    res.json(getContentStore().storyTopics ?? { allLabel: { en: 'All Topics', bn: 'সব বিষয়' }, topics: [] });
  });

  app.put('/api/story-topics', verifyMutationOrigin, requireAdminAuth, requireContentEditor, (req, res) => {
    const payload = req.body && typeof req.body === 'object'
      ? setStoryTopics(req.body)
      : null;
    res.json(payload);
  });

  app.get('/api/screen-time-benefits', (_req, res) => {
    res.json(getContentStore().screenTimeBenefits ?? { headline: { en: '', bn: '' }, subtitle: { en: '', bn: '' }, assetSpec: { recommendedWidth: 1200, recommendedHeight: 1000, aspectRatio: '6:5', preferredFormats: ['image/webp', 'image/png', 'image/jpeg'] }, benefits: [] });
  });

  app.put('/api/screen-time-benefits', verifyMutationOrigin, requireAdminAuth, requireContentEditor, (req, res) => {
    const payload = req.body && typeof req.body === 'object'
      ? setScreenTimeBenefits(req.body)
      : null;
    res.json(payload);
  });

  app.get('/api/books/:slug/pages', async (req, res) => {
    try {
      const book = await getContentBySlug('books', String(req.params.slug || ''));
      if (!book || book.status !== 'published') {
        res.status(404).json({ code: 'NOT_FOUND', message: 'Book not found.' });
        return;
      }
      res.json({ pages: book.pages ?? [] });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/admin/cms', requireAdminAuth, requireContentReader, async (_req, res) => {
    try {
      const [books, series, articles, site] = await Promise.all([
        listContent('books'),
        listContent('series'),
        listContent('articles'),
        getSiteConfig(),
      ]);
      const reviewQueue: Record<string, unknown>[] = [
        ...books.map<Record<string, unknown>>((record) => ({ ...record, kind: 'book' })),
        ...series.map<Record<string, unknown>>((record) => ({ ...record, kind: 'series' })),
        ...articles.map<Record<string, unknown>>((record) => ({ ...record, kind: 'article' })),
      ].filter(
        (record: Record<string, unknown>) =>
          record.status === 'pending_review' || record.status === 'delete_requested',
      );
      res.json({
        books,
        series,
        articles,
        articleCategories: [],
        users: [],
        reviewQueue,
        team: getCollection('team'),
        siteConfig: site?.published_config ?? getPublishedCmsConfig(),
        siteConfigDraft: site?.draft_config ?? getAdminCmsBundle().draftConfig,
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  const collectionRoutes: Array<{
    table: 'books' | 'series' | 'articles' | 'cms_pages';
    path: 'books' | 'series' | 'articles' | 'pages';
    singular: 'book' | 'seriesItem' | 'article' | 'page';
  }> = [
    { table: 'books', path: 'books', singular: 'book' },
    { table: 'series', path: 'series', singular: 'seriesItem' },
    { table: 'articles', path: 'articles', singular: 'article' },
    { table: 'cms_pages', path: 'pages', singular: 'page' },
  ];
  for (const { table, path: routePath, singular } of collectionRoutes) {
    const requireEditorRole = table === 'cms_pages' ? requireSiteManager : requireContentEditor;
    app.post(`/api/admin/cms/${routePath}`, verifyMutationOrigin, requireAdminAuth, requireEditorRole, async (req, res) => {
      try {
        const record = await upsertContent(table, normalizeContentMutation(req.body));
        const response: Record<string, unknown> = {
          [singular]: record,
          [routePath]: await listContent(table),
        };
        if (table === 'series') response.books = await listContent('books');
        res.status(201).json(response);
      } catch (err) {
        handleRouteError(res, err);
      }
    });

    const handleUpdate = async (req: AuthenticatedRequest, res: express.Response) => {
      try {
        const existing = await getContentById(table, String(req.params.id || ''));
        if (!existing) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
          return;
        }
        const updated = await upsertContent(table, normalizeContentMutation(req.body, existing));
        res.json({ [singular]: updated, [routePath]: await listContent(table) });
      } catch (err) {
        handleRouteError(res, err);
      }
    };

    app.post(
      `/api/admin/cms/${routePath}/:id`,
      verifyMutationOrigin,
      requireAdminAuth,
      requireEditorRole,
      handleUpdate,
    );
    app.put(
      `/api/admin/cms/${routePath}/:id`,
      verifyMutationOrigin,
      requireAdminAuth,
      requireEditorRole,
      handleUpdate,
    );

    app.delete(`/api/admin/cms/${routePath}/:id`, verifyMutationOrigin, requireAdminAuth, requireEditorRole, async (req, res) => {
      try {
        const deleted = await deleteContent(table, String(req.params.id || ''));
        if (!deleted) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
          return;
        }
        res.json({ ok: true, [routePath]: await listContent(table) });
      } catch (err) {
        handleRouteError(res, err);
      }
    });

    app.post(
      `/api/admin/cms/${routePath}/:id/request-delete`,
      verifyMutationOrigin,
      requireAdminAuth,
      requireEditorRole,
      async (req, res) => {
        try {
          const existing = await getContentById(table, String(req.params.id || ''));
          if (!existing) {
            res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
            return;
          }
          const updated = await upsertContent(table, {
            ...existing,
            status: 'delete_requested',
            reviewPreviousStatus: existing.status ?? 'draft',
            reviewNote: req.body?.reviewNote ?? req.body?.note ?? null,
          });
          res.json({ [singular]: updated, [routePath]: await listContent(table) });
        } catch (err) {
          handleRouteError(res, err);
        }
      },
    );
  }

  app.get('/api/admin/team', requireAdminAuth, requireSuperAdmin, (_req, res) => {
    res.json({ team: getCollection('team') });
  });

  app.post('/api/admin/team', verifyMutationOrigin, requireAdminAuth, requireSuperAdmin, (req, res) => {
    const member = createInCollection('team', req.body ?? {});
    res.status(201).json({ member, team: getCollection('team') });
  });

  app.delete('/api/admin/team/:email', verifyMutationOrigin, requireAdminAuth, requireSuperAdmin, (req, res) => {
    const email = decodeURIComponent(String(req.params.email || '')).toLowerCase();
    const team = getCollection('team');
    const next = team.filter((item) => String(item.email ?? '').toLowerCase() !== email);
    replaceCollection('team', next);
    res.json({ ok: true, team: getCollection('team') });
  });

  app.post('/api/admin/review/:kind/:id', verifyMutationOrigin, requireAdminAuth, requireReviewer, async (req, res) => {
    const kind = String(req.params.kind || '');
    const id = String(req.params.id || '');
    const table = kind === 'article' ? 'articles' : kind === 'series' ? 'series' : kind === 'book' ? 'books' : null;
    if (!table) {
      res.status(400).json({ code: 'INVALID_KIND', message: 'Invalid review record kind.' });
      return;
    }
    const action = req.body?.action;
    const actionStatus: Record<string, string> = {
      approve_publish: 'published',
      request_changes: 'changes_requested',
      reject_delete: 'published',
    };
    if (
      typeof action !== 'string' ||
      (!Object.prototype.hasOwnProperty.call(actionStatus, action) && action !== 'approve_delete')
    ) {
      res.status(400).json({ code: 'INVALID_ACTION', message: 'Invalid review action.' });
      return;
    }
    try {
      const existing = await getContentById(table, id);
      if (!existing) {
        res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
        return;
      }
      if (action === 'approve_delete') {
        await deleteContent(table, id);
      } else {
        const status =
          action === 'reject_delete'
            ? String(existing.reviewPreviousStatus || 'published')
            : actionStatus[action];
        await upsertContent(table, {
          ...existing,
          status,
          reviewNote: action === 'request_changes' ? req.body?.reviewNote ?? null : null,
          reviewPreviousStatus: null,
        });
      }
      const [books, series, articles, site] = await Promise.all([
        listContent('books'),
        listContent('series'),
        listContent('articles'),
        getSiteConfig(),
      ]);
      res.json({
        ok: true,
        books,
        series,
        articles,
        siteConfig: site?.published_config ?? getPublishedCmsConfig(),
        siteConfigDraft: site?.draft_config ?? getAdminCmsBundle().draftConfig,
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/media/:filename', (req, res) => {
    const resolved = resolveMediaFilePath(String(req.params.filename || ''));
    if (!resolved) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Media asset not found.' });
      return;
    }
    res.setHeader('Content-Type', resolved.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved.filePath);
  });

  const rawUpload = express.raw({
    type: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'],
    limit: MAX_UPLOAD_BYTES,
  });
  app.post('/api/upload', verifyMutationOrigin, requireAdminAuth, requireContentEditor, rawUpload, uploadRequest);
  app.post('/api/admin/media/image', verifyMutationOrigin, requireAdminAuth, requireContentEditor, rawUpload, uploadRequest);
  app.post('/api/admin/media/audio', verifyMutationOrigin, requireAdminAuth, requireContentEditor, rawUpload, uploadRequest);
  app.post('/api/admin/media/pdf', verifyMutationOrigin, requireAdminAuth, requireContentEditor, rawUpload, uploadRequest);

  app.get('/api/media/audio/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^audio_[a-f0-9-]+\.(mp3|wav|ogg|webm)$/i.test(filename)) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Audio not found.' });
      return;
    }
    const filePath = path.resolve(process.cwd(), '.zippy-admin-store', 'media', filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Audio not found.' });
      return;
    }
    res.sendFile(filePath);
  });

  app.get('/api/media/pdf/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^pdf_[a-f0-9-]+\.pdf$/i.test(filename)) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'PDF not found.' });
      return;
    }
    const filePath = path.resolve(process.cwd(), '.zippy-admin-store', 'media', filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'PDF not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(filePath);
  });

  // Admin CMS SiteConfig & Media Upload
  app.get('/api/admin/cms/site-config', requireAdminAuth, requireSiteManager, async (_req, res) => {
    try {
      const record = await getSiteConfig();
      res.json({
        draftConfig: record?.draft_config ?? getAdminCmsBundle().draftConfig,
        publishedConfig: record?.published_config ?? getAdminCmsBundle().publishedConfig,
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.put(
    '/api/admin/cms/site-config',
    verifyMutationOrigin,
    requireAdminAuth,
    requireSiteManager,
    async (req: AuthenticatedRequest, res) => {
      try {
        const { action, siteConfig } = req.body ?? {};
        if (!siteConfig || typeof siteConfig !== 'object' || Array.isArray(siteConfig)) {
          res.status(400).json({ code: 'INVALID_SITE_CONFIG', message: 'A site configuration object is required.' });
          return;
        }
        const bundle = await saveSiteConfig({
          action: action === 'publish' ? 'publish' : 'save_draft',
          siteConfig: siteConfig as Record<string, unknown>,
        });
        res.json({ draftConfig: bundle.draft_config, publishedConfig: bundle.published_config });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend API listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start admin server:', err);
  process.exit(1);
});

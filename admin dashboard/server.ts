import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: path.resolve(process.cwd(), '../backend/.env') });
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
  updateAdminUser,
  verifyActivationToken,
  verifySessionToken,
  type PublicAdminUser,
} from './server/authStore.ts';
import {
  deleteContent,
  getContentById,
  listContent,
  listActivitySheets,
  SupabaseStoreError,
  upsertContent,
  uploadToSupabaseStorage,
} from '../backend/server/supabaseStore.ts';
import {
  CmsStoreError,
  getAdminCmsBundle,
  getPublishedCmsConfig,
  resolveMediaFilePath,
  saveOrPublishCmsConfig,
  saveUploadedMediaImage,
} from './server/cmsStore.ts';

const PORT = Number(process.env.PORT) || 3001;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const SESSION_COOKIE_NAME = 'zippy_admin_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60;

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
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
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
  if (req.adminUser?.role !== 'super_admin' && req.adminUser?.role !== 'content_editor') {
    res.status(403).json({ code: 'FORBIDDEN', message: 'Content Editor privileges are required.' });
    return;
  }
  next();
}

function requireMediaEditor(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  const role = req.adminUser?.role;
  if (role !== 'super_admin' && role !== 'site_theme_manager' && role !== 'content_editor') {
    res.status(403).json({ code: 'FORBIDDEN', message: 'Media upload privileges are required.' });
    return;
  }
  next();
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

async function uploadRequest(req: express.Request, res: express.Response): Promise<void> {
  const allowedTypes: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
  };
  const bytes = Buffer.isBuffer(req.body) ? req.body : null;
  const mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const extension = allowedTypes[mimeType];
  if (!bytes || !extension || bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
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
  const suppliedName = String(req.headers['x-file-name'] || '');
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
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
    clearSessionCookie(req, res);
    res.json({ ok: true });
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

  // Public CMS & Uploaded Media Serving
  app.get('/api/admin/cms', requireAdminAuth, async (_req, res) => {
    try {
      const [books, series, articles] = await Promise.all([
        listContent('books'),
        listContent('series'),
        listContent('articles'),
      ]);
      const reviewQueue = [
        ...books.map((record) => ({ ...record, kind: 'book' })),
        ...series.map((record) => ({ ...record, kind: 'series' })),
        ...articles.map((record) => ({ ...record, kind: 'article' })),
      ].filter((record) => record.status === 'pending_review' || record.status === 'delete_requested');
      res.json({
        books,
        series,
        articles,
        articleCategories: [],
        users: [],
        reviewQueue,
        team: [],
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.post(
    '/api/admin/cms/books',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const book = await upsertContent('books', normalizeContentMutation(req.body));
        res.status(201).json({
          book,
          books: await listContent('books'),
        });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  const updateBook = async (req: AuthenticatedRequest, res: express.Response) => {
    try {
      const existing = await getContentById('books', String(req.params.id || ''));
      if (!existing) {
        res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
        return;
      }
      const book = await upsertContent(
        'books',
        normalizeContentMutation(req.body, existing),
      );
      res.json({ book, books: await listContent('books') });
    } catch (err) {
      handleRouteError(res, err);
    }
  };

  app.put(
    '/api/admin/cms/books/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    updateBook,
  );
  app.post(
    '/api/admin/cms/books/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    updateBook,
  );
  app.delete(
    '/api/admin/cms/books/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const deleted = await deleteContent('books', String(req.params.id || ''));
        if (!deleted) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
          return;
        }
        res.json({ ok: true, books: await listContent('books') });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.post(
    '/api/admin/cms/series',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const seriesItem = await upsertContent('series', normalizeContentMutation(req.body));
        res.status(201).json({
          seriesItem,
          series: await listContent('series'),
          books: await listContent('books'),
        });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  const updateSeries = async (req: AuthenticatedRequest, res: express.Response) => {
    try {
      const existing = await getContentById('series', String(req.params.id || ''));
      if (!existing) {
        res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
        return;
      }
      const seriesItem = await upsertContent(
        'series',
        normalizeContentMutation(req.body, existing),
      );
      res.json({ seriesItem, series: await listContent('series') });
    } catch (err) {
      handleRouteError(res, err);
    }
  };

  app.put(
    '/api/admin/cms/series/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    updateSeries,
  );
  app.post(
    '/api/admin/cms/series/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    updateSeries,
  );

  app.delete(
    '/api/admin/cms/series/:id',
    verifyMutationOrigin,
    requireAdminAuth,
    requireContentEditor,
    async (req, res) => {
      try {
        const deleted = await deleteContent('series', String(req.params.id || ''));
        if (!deleted) {
          res.status(404).json({ code: 'NOT_FOUND', message: 'Record not found.' });
          return;
        }
        res.json({ ok: true, series: await listContent('series') });
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  app.get('/api/activity-sheets', async (_req, res) => {
    try {
      res.json({ activitySheets: await listActivitySheets(undefined, true) });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/admin/activity-sheets', requireAdminAuth, async (_req, res) => {
    try {
      res.json({ activitySheets: await listActivitySheets() });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  app.get('/api/cms', (_req, res) => {
    const published = getPublishedCmsConfig();
    res.json({
      siteConfig: published,
      branding: published.branding,
    });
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

  // Admin CMS SiteConfig & Media Upload
  app.get('/api/admin/cms/site-config', requireAdminAuth, (_req, res) => {
    res.json(getAdminCmsBundle());
  });

  app.put(
    '/api/admin/cms/site-config',
    verifyMutationOrigin,
    requireAdminAuth,
    (req: AuthenticatedRequest, res) => {
      const role = req.adminUser?.role;
      if (role !== 'super_admin' && role !== 'site_theme_manager') {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Site & Theme Manager or Super Admin privileges required.',
        });
        return;
      }
      try {
        const { action, siteConfig } = req.body ?? {};
        const bundle = saveOrPublishCmsConfig({
          action: action === 'publish' ? 'publish' : 'save_draft',
          siteConfig,
        });
        res.json(bundle);
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  const rawUpload = express.raw({
    type: [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/x-icon',
      'image/vnd.microsoft.icon',
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/ogg',
      'audio/webm',
    ],
    limit: MAX_UPLOAD_BYTES,
  });
  app.post(
    '/api/upload',
    verifyMutationOrigin,
    requireAdminAuth,
    requireMediaEditor,
    rawUpload,
    uploadRequest,
  );

  app.post(
    '/api/admin/media/image',
    verifyMutationOrigin,
    requireAdminAuth,
    (req: AuthenticatedRequest, res) => {
      const role = req.adminUser?.role;
      if (
        role !== 'super_admin' &&
        role !== 'site_theme_manager' &&
        role !== 'content_editor'
      ) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'Media upload requires Site Manager, Content Editor, or Super Admin role.',
        });
        return;
      }
      try {
        const { dataUrl } = req.body ?? {};
        const result = saveUploadedMediaImage(String(dataUrl || ''));
        res.status(201).json(result);
      } catch (err) {
        handleRouteError(res, err);
      }
    },
  );

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Admin server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start admin server:', err);
  process.exit(1);
});

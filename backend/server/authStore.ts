import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type AdminRole =
  | 'super_admin'
  | 'site_theme_manager'
  | 'content_editor'
  | 'moderator'
  | 'analyst';

export type AdminAccountStatus = 'active' | 'pending_activation' | 'suspended';

export interface StoredAdminRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminAccountStatus;
  passwordSalt?: string;
  passwordHash?: string;
  activationTokenHash?: string;
  activationExpiresAt?: string;
  sessionVersion: number;
  createdAt: string;
  updatedAt: string;
  activatedAt?: string;
  lastLoginAt?: string;
}

export interface PublicAdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminAccountStatus;
  createdAt: string;
  updatedAt: string;
  activatedAt?: string;
  lastLoginAt?: string;
  activationExpiresAt?: string;
  isEnvConfigured?: boolean;
}

export interface SessionTokenPayload {
  sub: string;
  sv: number;
  iat: number;
  exp: number;
  isEnv?: boolean;
}

const VALID_ROLES: ReadonlySet<AdminRole> = new Set([
  'super_admin',
  'site_theme_manager',
  'content_editor',
  'moderator',
  'analyst',
]);

const STORE_DIR = path.resolve(process.cwd(), '.zippy-admin-store');
const STORE_FILE = path.join(STORE_DIR, 'admins.json');
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const ACTIVATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET?.trim() ||
  process.env.JWT_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');
const revokedEnvSessionTokens = new Set<string>();

export class AuthStoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const normalized = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized) && normalized.length <= 254;
}

export function isValidRole(role: string): role is AdminRole {
  return VALID_ROLES.has(role as AdminRole);
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  try {
    const a = Buffer.from(aHex, 'hex');
    const b = Buffer.from(bHex, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function generateActivationCode(): string {
  const partA = crypto.randomBytes(3).toString('hex').toUpperCase();
  const partB = crypto.randomBytes(3).toString('hex').toUpperCase();
  const partC = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ZPY-${partA}-${partB}-${partC}`;
}

function toPublicAdmin(record: StoredAdminRecord): PublicAdminUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    activatedAt: record.activatedAt,
    lastLoginAt: record.lastLoginAt,
    activationExpiresAt: record.activationExpiresAt,
  };
}

function readRecordsFromDisk(): StoredAdminRecord[] {
  try {
    if (!fs.existsSync(STORE_FILE)) return [];
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as StoredAdminRecord[];
  } catch {
    return [];
  }
}

function writeRecordsToDisk(records: StoredAdminRecord[]): void {
  fs.mkdirSync(STORE_DIR, { recursive: true, mode: 0o700 });
  const tempFile = path.join(STORE_DIR, `admins.${process.pid}.tmp.json`);
  fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tempFile, STORE_FILE);
}

let cachedAdmins: StoredAdminRecord[] = readRecordsFromDisk();

function getEnvCredentials(): { email: string; passcode: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim();
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  if (!email || !passcode) return null;
  return { email: normalizeEmail(email), passcode };
}

export function getEnvSuperAdminUser(): PublicAdminUser | null {
  const envCreds = getEnvCredentials();
  if (!envCreds) return null;
  const now = new Date().toISOString();
  return {
    id: 'env_super_admin',
    name: 'Super Admin',
    email: envCreds.email,
    role: 'super_admin',
    status: 'active',
    createdAt: now,
    updatedAt: now,
    isEnvConfigured: true,
  };
}

export function getAuthSystemStatus(): {
  initialized: boolean;
  envLoginConfigured: boolean;
  adminCount: number;
} {
  const envConfigured = Boolean(getEnvCredentials());
  return {
    initialized: cachedAdmins.length > 0 || envConfigured,
    envLoginConfigured: envConfigured,
    adminCount: cachedAdmins.length,
  };
}

export function signSessionToken(user: {
  id: string;
  sessionVersion: number;
  isEnv?: boolean;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    sub: user.id,
    sv: user.sessionVersion,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    ...(user.isEnv ? { isEnv: true } : {}),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifySessionToken(token: string): PublicAdminUser | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  let payload: SessionTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return null;
  }

  if (payload.isEnv && payload.sub === 'env_super_admin') {
    if (revokedEnvSessionTokens.has(sha256Hex(token))) return null;
    const envUser = getEnvSuperAdminUser();
    return envUser;
  }

  const record = cachedAdmins.find((a) => a.id === payload.sub);
  if (!record) return null;
  if (!isValidRole(record.role)) return null;
  if (record.status !== 'active') return null;
  if (record.sessionVersion !== payload.sv) return null;

  return toPublicAdmin(record);
}

export function revokeSessionToken(token: string): void {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return;
  const payload = JSON.parse(
    Buffer.from(token.slice(0, dotIdx), 'base64url').toString('utf8'),
  ) as SessionTokenPayload;
  if (payload.isEnv && payload.sub === 'env_super_admin') {
    revokedEnvSessionTokens.add(sha256Hex(token));
    return;
  }
  const index = cachedAdmins.findIndex((admin) => admin.id === payload.sub);
  if (index < 0) return;
  const admin = cachedAdmins[index];
  cachedAdmins = cachedAdmins.map((item, currentIndex) =>
    currentIndex === index
      ? { ...admin, sessionVersion: admin.sessionVersion + 1, updatedAt: new Date().toISOString() }
      : item,
  );
  writeRecordsToDisk(cachedAdmins);
}

export function bootstrapFirstSuperAdmin(input: {
  name: string;
  email: string;
  password: string;
}): { user: PublicAdminUser; token: string } {
  const status = getAuthSystemStatus();
  if (status.initialized) {
    throw new AuthStoreError(
      409,
      'ALREADY_INITIALIZED',
      'Initial Super Admin has already been configured. Please sign in.',
    );
  }

  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (name.length < 2) {
    throw new AuthStoreError(400, 'INVALID_NAME', 'Please enter a valid display name.');
  }
  if (!isValidEmail(email)) {
    throw new AuthStoreError(400, 'INVALID_EMAIL', 'Please enter a valid custom email address.');
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthStoreError(
      400,
      'WEAK_PASSWORD',
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    );
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const record: StoredAdminRecord = {
    id: `adm_${crypto.randomUUID()}`,
    name,
    email,
    role: 'super_admin',
    status: 'active',
    passwordSalt: salt,
    passwordHash: hash,
    sessionVersion: 1,
    createdAt: now,
    updatedAt: now,
    activatedAt: now,
    lastLoginAt: now,
  };

  cachedAdmins = [record];
  writeRecordsToDisk(cachedAdmins);

  const token = signSessionToken({ id: record.id, sessionVersion: record.sessionVersion });
  return { user: toPublicAdmin(record), token };
}

export function authenticateAdmin(input: {
  email: string;
  password: string;
}): { user: PublicAdminUser; token: string } {
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (!isValidEmail(email) || !password) {
    throw new AuthStoreError(400, 'INVALID_INPUT', 'Email and password are required.');
  }

  // Optional environment-configured Super Admin credential check
  const envCreds = getEnvCredentials();
  if (envCreds && email === envCreds.email) {
    const providedDigest = sha256Hex(password);
    const expectedDigest = sha256Hex(envCreds.passcode);
    if (timingSafeHexEqual(providedDigest, expectedDigest)) {
      const envUser = getEnvSuperAdminUser()!;
      const token = signSessionToken({ id: envUser.id, sessionVersion: 1, isEnv: true });
      return { user: envUser, token };
    }
  }

  const idx = cachedAdmins.findIndex((a) => a.email === email);
  if (idx === -1) {
    throw new AuthStoreError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const record = cachedAdmins[idx];

  if (record.status === 'pending_activation') {
    throw new AuthStoreError(
      403,
      'ACTIVATION_REQUIRED',
      'Your admin account is awaiting first-time password activation.',
    );
  }

  if (record.status === 'suspended') {
    throw new AuthStoreError(
      403,
      'ACCOUNT_SUSPENDED',
      'Your admin account has been suspended. Contact a Super Admin.',
    );
  }

  if (!isValidRole(record.role)) {
    throw new AuthStoreError(
      403,
      'ROLE_NOT_AUTHORIZED',
      'Access denied: Your account role is not authorized for the Admin Dashboard.',
    );
  }

  if (!record.passwordSalt || !record.passwordHash) {
    throw new AuthStoreError(
      403,
      'ACTIVATION_REQUIRED',
      'Your admin account requires first-time password activation.',
    );
  }

  const valid = verifyPassword(password, record.passwordSalt, record.passwordHash);
  if (!valid) {
    throw new AuthStoreError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const now = new Date().toISOString();
  const updated: StoredAdminRecord = {
    ...record,
    lastLoginAt: now,
  };
  cachedAdmins = cachedAdmins.map((a, i) => (i === idx ? updated : a));
  writeRecordsToDisk(cachedAdmins);

  const token = signSessionToken({ id: updated.id, sessionVersion: updated.sessionVersion });
  return { user: toPublicAdmin(updated), token };
}

export function verifyActivationToken(input: {
  email: string;
  activationCode: string;
}): {
  valid: true;
  admin: {
    name: string;
    email: string;
    role: AdminRole;
    activationExpiresAt?: string;
  };
} {
  const email = normalizeEmail(input.email);
  const code = input.activationCode.trim().toUpperCase();

  if (!isValidEmail(email) || !code) {
    throw new AuthStoreError(
      400,
      'INVALID_ACTIVATION',
      'Valid email and activation code are required.',
    );
  }

  const record = cachedAdmins.find((a) => a.email === email);
  if (
    !record ||
    record.status !== 'pending_activation' ||
    !record.activationTokenHash ||
    !timingSafeHexEqual(sha256Hex(code), record.activationTokenHash)
  ) {
    throw new AuthStoreError(
      400,
      'INVALID_ACTIVATION',
      'Invalid or already used activation code. Sign in with your password or contact a Super Admin.',
    );
  }
  if (record.activationExpiresAt && Date.now() > Date.parse(record.activationExpiresAt)) {
    throw new AuthStoreError(
      400,
      'ACTIVATION_EXPIRED',
      'Activation code has expired. Ask a Super Admin to trigger a new activation code.',
    );
  }

  return {
    valid: true,
    admin: {
      name: record.name,
      email: record.email,
      role: record.role,
      activationExpiresAt: record.activationExpiresAt,
    },
  };
}

export function activateAdminPassword(input: {
  email: string;
  activationCode: string;
  password: string;
}): { user: PublicAdminUser; token: string } {
  const email = normalizeEmail(input.email);
  const code = input.activationCode.trim().toUpperCase();
  const password = input.password;

  if (!isValidEmail(email) || !code) {
    throw new AuthStoreError(
      400,
      'INVALID_INPUT',
      'Custom email and activation code are required.',
    );
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthStoreError(
      400,
      'WEAK_PASSWORD',
      `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    );
  }

  const idx = cachedAdmins.findIndex((a) => a.email === email);
  if (idx === -1) {
    throw new AuthStoreError(
      400,
      'INVALID_ACTIVATION',
      'Invalid activation details or account not found.',
    );
  }

  const record = cachedAdmins[idx];
  if (record.status === 'suspended') {
    throw new AuthStoreError(
      403,
      'ACCOUNT_SUSPENDED',
      'This admin account is suspended and cannot be activated.',
    );
  }
  if (record.status !== 'pending_activation' || !record.activationTokenHash) {
    throw new AuthStoreError(
      400,
      'ALREADY_ACTIVATED',
      'This account has already been activated. Please sign in with your password.',
    );
  }

  if (
    record.activationExpiresAt &&
    Date.now() > Date.parse(record.activationExpiresAt)
  ) {
    throw new AuthStoreError(
      400,
      'ACTIVATION_EXPIRED',
      'Activation code has expired. Ask a Super Admin to issue a new activation code.',
    );
  }

  const codeDigest = sha256Hex(code);
  if (!timingSafeHexEqual(codeDigest, record.activationTokenHash)) {
    throw new AuthStoreError(
      400,
      'INVALID_ACTIVATION',
      'Invalid activation code. Please check with your Super Admin.',
    );
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const activated: StoredAdminRecord = {
    ...record,
    status: 'active',
    passwordSalt: salt,
    passwordHash: hash,
    activationTokenHash: undefined,
    activationExpiresAt: undefined,
    sessionVersion: record.sessionVersion + 1,
    updatedAt: now,
    activatedAt: now,
    lastLoginAt: now,
  };

  cachedAdmins = cachedAdmins.map((a, i) => (i === idx ? activated : a));
  writeRecordsToDisk(cachedAdmins);

  const token = signSessionToken({
    id: activated.id,
    sessionVersion: activated.sessionVersion,
  });
  return { user: toPublicAdmin(activated), token };
}

export function listAdminUsers(): PublicAdminUser[] {
  return cachedAdmins.map(toPublicAdmin);
}

export function createAdminUser(input: {
  name: string;
  email: string;
  role: string;
  initialPassword?: string;
}): { user: PublicAdminUser; activationCode?: string } {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const role = input.role;
  const initialPassword =
    typeof input.initialPassword === 'string' && input.initialPassword.length > 0
      ? input.initialPassword
      : undefined;

  if (name.length < 2) {
    throw new AuthStoreError(400, 'INVALID_NAME', 'Name must be at least 2 characters.');
  }
  if (!isValidEmail(email)) {
    throw new AuthStoreError(400, 'INVALID_EMAIL', 'Please enter a valid custom email.');
  }
  if (!isValidRole(role)) {
    throw new AuthStoreError(400, 'INVALID_ROLE', 'Invalid admin role selected.');
  }
  if (initialPassword !== undefined && initialPassword.length < MIN_PASSWORD_LENGTH) {
    throw new AuthStoreError(
      400,
      'WEAK_PASSWORD',
      `Initial password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    );
  }
  if (cachedAdmins.some((a) => a.email === email)) {
    throw new AuthStoreError(409, 'DUPLICATE_EMAIL', 'An admin with this email already exists.');
  }

  const now = new Date().toISOString();

  if (initialPassword !== undefined) {
    const { salt, hash } = hashPassword(initialPassword);
    const created: StoredAdminRecord = {
      id: `adm_${crypto.randomUUID()}`,
      name,
      email,
      role,
      status: 'active',
      passwordSalt: salt,
      passwordHash: hash,
      sessionVersion: 1,
      createdAt: now,
      updatedAt: now,
      activatedAt: now,
    };

    cachedAdmins = [created, ...cachedAdmins];
    writeRecordsToDisk(cachedAdmins);

    return { user: toPublicAdmin(created) };
  }

  const activationCode = generateActivationCode();
  const activationExpiresAt = new Date(Date.now() + ACTIVATION_TTL_MS).toISOString();

  const created: StoredAdminRecord = {
    id: `adm_${crypto.randomUUID()}`,
    name,
    email,
    role,
    status: 'pending_activation',
    activationTokenHash: sha256Hex(activationCode),
    activationExpiresAt,
    sessionVersion: 1,
    createdAt: now,
    updatedAt: now,
  };

  cachedAdmins = [created, ...cachedAdmins];
  writeRecordsToDisk(cachedAdmins);

  return { user: toPublicAdmin(created), activationCode };
}

export function updateAdminUser(
  actorId: string,
  targetId: string,
  patch: {
    name?: string;
    email?: string;
    role?: string;
    status?: AdminAccountStatus;
  },
): { user: PublicAdminUser; activationCode?: string } {
  const idx = cachedAdmins.findIndex((a) => a.id === targetId);
  if (idx === -1) {
    throw new AuthStoreError(404, 'NOT_FOUND', 'Admin user not found.');
  }

  const current = cachedAdmins[idx];
  const nextName = patch.name !== undefined ? patch.name.trim() : current.name;
  const nextEmail = patch.email !== undefined ? normalizeEmail(patch.email) : current.email;
  const nextRole = patch.role !== undefined ? patch.role : current.role;
  const nextStatus = patch.status !== undefined ? patch.status : current.status;

  if (nextName.length < 2) {
    throw new AuthStoreError(400, 'INVALID_NAME', 'Name must be at least 2 characters.');
  }
  if (!isValidEmail(nextEmail)) {
    throw new AuthStoreError(400, 'INVALID_EMAIL', 'Please enter a valid custom email.');
  }
  if (!isValidRole(nextRole)) {
    throw new AuthStoreError(400, 'INVALID_ROLE', 'Invalid admin role selected.');
  }
  if (!['active', 'pending_activation', 'suspended'].includes(nextStatus)) {
    throw new AuthStoreError(400, 'INVALID_STATUS', 'Invalid account status.');
  }
  if (
    nextEmail !== current.email &&
    cachedAdmins.some((a) => a.id !== targetId && a.email === nextEmail)
  ) {
    throw new AuthStoreError(409, 'DUPLICATE_EMAIL', 'Another admin already uses this email.');
  }

  if (targetId === actorId) {
    if (nextRole !== 'super_admin') {
      throw new AuthStoreError(
        400,
        'SELF_DEMOTION_FORBIDDEN',
        'You cannot demote your own Super Admin role.',
      );
    }
    if (nextStatus !== 'active') {
      throw new AuthStoreError(
        400,
        'SELF_LOCKOUT_FORBIDDEN',
        'You cannot suspend or deactivate your own active session.',
      );
    }
  }

  if (nextStatus === 'active' && !current.passwordHash) {
    throw new AuthStoreError(
      400,
      'PASSWORD_NOT_SET',
      'This admin has not activated their password yet. Keep status pending activation until they complete first-time setup.',
    );
  }

  const wasActiveSuperAdmin = current.role === 'super_admin' && current.status === 'active';
  const willBeActiveSuperAdmin = nextRole === 'super_admin' && nextStatus === 'active';
  if (wasActiveSuperAdmin && !willBeActiveSuperAdmin) {
    const activeSuperAdmins = cachedAdmins.filter(
      (a) => a.role === 'super_admin' && a.status === 'active',
    );
    if (activeSuperAdmins.length <= 1 && !getEnvCredentials()) {
      throw new AuthStoreError(
        400,
        'LAST_SUPER_ADMIN',
        'At least one active Super Admin must remain.',
      );
    }
  }

  const now = new Date().toISOString();
  let activationCode: string | undefined;
  let passwordSalt = current.passwordSalt;
  let passwordHash = current.passwordHash;
  let activationTokenHash = current.activationTokenHash;
  let activationExpiresAt = current.activationExpiresAt;

  if (nextStatus === 'pending_activation' && current.status !== 'pending_activation') {
    activationCode = generateActivationCode();
    activationTokenHash = sha256Hex(activationCode);
    activationExpiresAt = new Date(Date.now() + ACTIVATION_TTL_MS).toISOString();
    passwordSalt = undefined;
    passwordHash = undefined;
  }

  const shouldBumpSession =
    nextRole !== current.role ||
    nextStatus !== current.status ||
    nextEmail !== current.email;

  const updated: StoredAdminRecord = {
    ...current,
    name: nextName,
    email: nextEmail,
    role: nextRole,
    status: nextStatus,
    passwordSalt,
    passwordHash,
    activationTokenHash,
    activationExpiresAt,
    sessionVersion: shouldBumpSession ? current.sessionVersion + 1 : current.sessionVersion,
    updatedAt: now,
  };

  cachedAdmins = cachedAdmins.map((a, i) => (i === idx ? updated : a));
  writeRecordsToDisk(cachedAdmins);

  return { user: toPublicAdmin(updated), activationCode };
}

export function reissueAdminActivation(targetId: string): {
  user: PublicAdminUser;
  activationCode: string;
} {
  const idx = cachedAdmins.findIndex((a) => a.id === targetId);
  if (idx === -1) {
    throw new AuthStoreError(404, 'NOT_FOUND', 'Admin user not found.');
  }
  const current = cachedAdmins[idx];
  const now = new Date().toISOString();
  const activationCode = generateActivationCode();
  const activationExpiresAt = new Date(Date.now() + ACTIVATION_TTL_MS).toISOString();

  const updated: StoredAdminRecord = {
    ...current,
    status: 'pending_activation',
    passwordSalt: undefined,
    passwordHash: undefined,
    activationTokenHash: sha256Hex(activationCode),
    activationExpiresAt,
    sessionVersion: current.sessionVersion + 1,
    updatedAt: now,
  };

  cachedAdmins = cachedAdmins.map((a, i) => (i === idx ? updated : a));
  writeRecordsToDisk(cachedAdmins);

  return { user: toPublicAdmin(updated), activationCode };
}

export function deleteAdminUser(actorId: string, targetId: string): void {
  const target = cachedAdmins.find((a) => a.id === targetId);
  if (!target) {
    throw new AuthStoreError(404, 'NOT_FOUND', 'Admin user not found.');
  }

  if (actorId === targetId) {
    throw new AuthStoreError(
      400,
      'SELF_DELETE_FORBIDDEN',
      'You cannot delete your own currently signed-in account.',
    );
  }

  if (target.role === 'super_admin' && target.status === 'active') {
    const activeSuperAdmins = cachedAdmins.filter(
      (a) => a.role === 'super_admin' && a.status === 'active',
    );
    if (activeSuperAdmins.length <= 1 && !getEnvCredentials()) {
      throw new AuthStoreError(
        400,
        'LAST_SUPER_ADMIN',
        'Cannot delete the last active Super Admin.',
      );
    }
  }

  cachedAdmins = cachedAdmins.filter((a) => a.id !== targetId);
  writeRecordsToDisk(cachedAdmins);
}

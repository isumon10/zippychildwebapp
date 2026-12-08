import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const STORE_DIR = path.resolve(process.cwd(), '.zippy-admin-store');
const STORE_FILE = path.join(STORE_DIR, 'content.json');

export interface ContentStore {
  books: Record<string, unknown>[];
  series: Record<string, unknown>[];
  articles: Record<string, unknown>[];
  articleCategories: Record<string, unknown>[];
  users: Record<string, unknown>[];
  reviewQueue: Record<string, unknown>[];
  team: Record<string, unknown>[];
  storyTopics: Record<string, unknown> | null;
  screenTimeBenefits: Record<string, unknown> | null;
}

const DEFAULT_STORE: ContentStore = {
  books: [],
  series: [],
  articles: [],
  articleCategories: [],
  users: [],
  reviewQueue: [],
  team: [],
  storyTopics: null,
  screenTimeBenefits: null,
};

function readStore(): ContentStore {
  try {
    if (!fs.existsSync(STORE_FILE)) return structuredClone(DEFAULT_STORE);
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<ContentStore>;
    return { ...structuredClone(DEFAULT_STORE), ...parsed };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

let store = readStore();

function writeStore(): void {
  fs.mkdirSync(STORE_DIR, { recursive: true, mode: 0o700 });
  const temp = path.join(STORE_DIR, `content.${process.pid}.tmp.json`);
  fs.writeFileSync(temp, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(temp, STORE_FILE);
}

export function getContentStore(): ContentStore {
  return store;
}

export function setStoryTopics(value: Record<string, unknown>): Record<string, unknown> {
  store.storyTopics = value;
  writeStore();
  return value;
}

export function setScreenTimeBenefits(value: Record<string, unknown>): Record<string, unknown> {
  store.screenTimeBenefits = value;
  writeStore();
  return value;
}

export function getCollection<K extends 'books' | 'series' | 'articles' | 'articleCategories' | 'users' | 'reviewQueue' | 'team'>(key: K): Record<string, unknown>[] {
  return store[key];
}

export function replaceCollection<K extends 'books' | 'series' | 'articles' | 'articleCategories' | 'users' | 'reviewQueue' | 'team'>(key: K, value: unknown[]): Record<string, unknown>[] {
  store[key] = value as Record<string, unknown>[];
  writeStore();
  return store[key];
}

export function createInCollection<K extends 'books' | 'series' | 'articles' | 'articleCategories' | 'users' | 'reviewQueue' | 'team'>(key: K, value: Record<string, unknown>): Record<string, unknown> {
  const id = typeof value.id === 'string' && value.id ? value.id : `${key}_${crypto.randomUUID()}`;
  const record = { ...value, id };
  store[key] = [...store[key], record];
  writeStore();
  return record;
}

export function updateInCollection<K extends 'books' | 'series' | 'articles' | 'articleCategories' | 'users' | 'reviewQueue' | 'team'>(key: K, id: string, value: Record<string, unknown>): Record<string, unknown> | null {
  const index = store[key].findIndex((item) => String(item.id) === id);
  if (index < 0) return null;
  const updated = { ...store[key][index], ...value, id };
  store[key] = [...store[key].slice(0, index), updated, ...store[key].slice(index + 1)];
  writeStore();
  return updated;
}

export function deleteFromCollection<K extends 'books' | 'series' | 'articles' | 'articleCategories' | 'users' | 'reviewQueue' | 'team'>(key: K, id: string): boolean {
  const next = store[key].filter((item) => String(item.id) !== id);
  if (next.length === store[key].length) return false;
  store[key] = next;
  writeStore();
  return true;
}

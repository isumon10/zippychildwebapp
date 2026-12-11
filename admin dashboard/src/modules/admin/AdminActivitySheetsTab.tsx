import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Download,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiUrl } from '../apiBase';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { uploadAdminMediaFile } from './cmsApi';

interface ActivitySheet {
  id: string;
  title: { en: string; bn: string };
  subject: string;
  age_group: string | null;
  description: { en: string; bn: string };
  thumbnail_url: string | null;
  pdf_url: string | null;
  status: 'draft' | 'published';
}

interface ActivitySheetForm {
  title: { en: string; bn: string };
  subject: string;
  age_group: string;
  description: { en: string; bn: string };
  thumbnail_url: string;
  pdf_url: string;
  status: 'draft' | 'published';
}

const EMPTY_FORM: ActivitySheetForm = {
  title: { en: '', bn: '' },
  subject: 'Math',
  age_group: '',
  description: { en: '', bn: '' },
  thumbnail_url: '',
  pdf_url: '',
  status: 'draft',
};

const COMMON_SUBJECTS = ['Math', 'English', 'Bangla', 'Science'];

async function activitySheetRequest<T>(
  token: string | null,
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(apiUrl(path), {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) {
    const message = payload && typeof payload === 'object' && 'message' in payload
      ? String(payload.message)
      : 'Activity sheet request failed.';
    throw new Error(message);
  }
  return payload as T;
}

export function AdminActivitySheetsTab() {
  const { token } = useAuth();
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [sheets, setSheets] = useState<ActivitySheet[]>([]);
  const [form, setForm] = useState<ActivitySheetForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState<'pdf' | 'thumbnail' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSheets = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await activitySheetRequest<{ activitySheets: ActivitySheet[] }>(
        token,
        '/api/admin/activity-sheets',
      );
      setSheets(result.activitySheets);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load activity sheets.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSheets();
  }, [loadSheets]);

  const openNewForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, title: { ...EMPTY_FORM.title }, description: { ...EMPTY_FORM.description } });
    setError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (sheet: ActivitySheet) => {
    setEditingId(sheet.id);
    setForm({
      title: { ...sheet.title },
      subject: sheet.subject,
      age_group: sheet.age_group ?? '',
      description: { ...sheet.description },
      thumbnail_url: sheet.thumbnail_url ?? '',
      pdf_url: sheet.pdf_url ?? '',
      status: sheet.status,
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    field: 'pdf_url' | 'thumbnail_url',
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const type = field === 'pdf_url' ? 'pdf' : 'thumbnail';
    setUploading(type);
    setError(null);
    try {
      const uploaded = await uploadAdminMediaFile(token, file);
      setForm((current) => ({ ...current, [field]: uploaded.url }));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'File upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.en.trim() && !form.title.bn.trim()) {
      setError(isBn ? 'ইংরেজি বা বাংলা শিরোনাম লিখুন।' : 'Enter an English or Bangla title.');
      return;
    }
    if (!form.subject.trim()) {
      setError(isBn ? 'একটি বিষয় নির্বাচন বা লিখুন।' : 'Choose or enter a subject.');
      return;
    }
    if (form.status === 'published' && !form.pdf_url.trim()) {
      setError(isBn ? 'প্রকাশের আগে PDF আপলোড করুন।' : 'Upload a PDF before publishing.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await activitySheetRequest<{ activitySheet: ActivitySheet }>(
        token,
        editingId
          ? `/api/admin/activity-sheets/${encodeURIComponent(editingId)}`
          : '/api/admin/activity-sheets',
        { method: editingId ? 'PUT' : 'POST', body: { ...form, subject: form.subject.trim() } },
      );
      setIsFormOpen(false);
      setEditingId(null);
      await loadSheets();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save activity sheet.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (sheet: ActivitySheet) => {
    const title = sheet.title[lang] || sheet.title.en || sheet.title.bn;
    if (!window.confirm(isBn ? `“${title}” মুছে ফেলবেন?` : `Delete “${title}”?`)) return;
    setError(null);
    try {
      await activitySheetRequest<{ ok: boolean }>(
        token,
        `/api/admin/activity-sheets/${encodeURIComponent(sheet.id)}`,
        { method: 'DELETE' },
      );
      setSheets((current) => current.filter((item) => item.id !== sheet.id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete activity sheet.');
    }
  };

  const customSubjects = sheets.map((sheet) => sheet.subject).filter(
    (subject) => !COMMON_SUBJECTS.some((common) => common.toLowerCase() === subject.toLowerCase()),
  );
  const subjectOptions = [...COMMON_SUBJECTS, ...new Set(customSubjects)];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div>
          <h2 className="text-lg font-bold text-[var(--zippy-text)]">
            {isBn ? 'Activity Sheets' : 'Activity Sheets'}
          </h2>
          <p className="mt-1 text-sm text-[var(--zippy-text-muted)]">
            {isBn ? 'শিশুদের অনুশীলনের শিট তৈরি ও পরিচালনা করুন।' : 'Create and manage printable learning activities.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--zippy-button-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--zippy-button-text)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {isBn ? 'নতুন শিট যোগ করুন' : 'Add Activity Sheet'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[var(--zippy-primary)]/40 bg-[var(--zippy-card-bg)] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--zippy-border)] pb-3">
            <h3 className="font-bold text-[var(--zippy-text)]">
              {editingId ? (isBn ? 'শিট এডিট করুন' : 'Edit Activity Sheet') : (isBn ? 'নতুন Activity Sheet' : 'New Activity Sheet')}
            </h3>
            <button type="button" onClick={() => setIsFormOpen(false)} aria-label={isBn ? 'বন্ধ করুন' : 'Close'} className="rounded-lg p-1.5 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)]">
              {isBn ? 'Title (English)' : 'Title (English)'}
              <input required={!form.title.bn.trim()} value={form.title.en} onChange={(event) => setForm((current) => ({ ...current, title: { ...current.title, en: event.target.value } }))} className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)]">
              শিরোনাম (বাংলা)
              <input required={!form.title.en.trim()} value={form.title.bn} onChange={(event) => setForm((current) => ({ ...current, title: { ...current.title, bn: event.target.value } }))} className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)]">
              {isBn ? 'বিষয়' : 'Subject'}
              <input list="activity-sheet-subjects" required value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
              <datalist id="activity-sheet-subjects">
                {subjectOptions.map((subject) => <option key={subject} value={subject} />)}
              </datalist>
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)]">
              {isBn ? 'বয়স / শ্রেণি' : 'Age Group / Grade'}
              <input value={form.age_group} onChange={(event) => setForm((current) => ({ ...current, age_group: event.target.value }))} placeholder="Age 4-6 / Class 1" className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)] md:col-span-2">
              {isBn ? 'বিবরণ (English)' : 'Description (English)'}
              <textarea rows={2} value={form.description.en} onChange={(event) => setForm((current) => ({ ...current, description: { ...current.description, en: event.target.value } }))} className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)] md:col-span-2">
              বিবরণ (বাংলা)
              <textarea rows={2} value={form.description.bn} onChange={(event) => setForm((current) => ({ ...current, description: { ...current.description, bn: event.target.value } }))} className="w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]" />
            </label>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
                {isBn ? 'PDF ফাইল' : 'PDF File'}
                <input type="file" accept="application/pdf,.pdf" onChange={(event) => void handleUpload(event, 'pdf_url')} className="mt-1.5 block w-full text-sm text-[var(--zippy-text)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--zippy-surface-bg)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--zippy-text)]" />
              </label>
              {uploading === 'pdf' && <p className="text-xs text-[var(--zippy-text-muted)]">{isBn ? 'আপলোড হচ্ছে...' : 'Uploading...'}</p>}
              {form.pdf_url && <a href={form.pdf_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[var(--zippy-primary)]"><Download className="h-3.5 w-3.5" />{isBn ? 'PDF দেখুন' : 'View uploaded PDF'}</a>}
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
                {isBn ? 'Thumbnail ছবি' : 'Thumbnail Image'}
                <input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => void handleUpload(event, 'thumbnail_url')} className="mt-1.5 block w-full text-sm text-[var(--zippy-text)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--zippy-surface-bg)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--zippy-text)]" />
              </label>
              {uploading === 'thumbnail' && <p className="text-xs text-[var(--zippy-text-muted)]">{isBn ? 'আপলোড হচ্ছে...' : 'Uploading...'}</p>}
              <input aria-label={isBn ? 'Thumbnail URL' : 'Thumbnail URL'} value={form.thumbnail_url} onChange={(event) => setForm((current) => ({ ...current, thumbnail_url: event.target.value }))} placeholder="https://..." className="w-full rounded-lg border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3 py-2 text-xs text-[var(--zippy-text)]" />
            </div>

            <label className="space-y-1.5 text-xs font-semibold text-[var(--zippy-text-muted)] md:col-span-2">
              {isBn ? 'স্ট্যাটাস' : 'Status'}
              <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as ActivitySheetForm['status'] }))} className="block w-full rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] px-3.5 py-2.5 text-sm text-[var(--zippy-text)]">
                <option value="draft">{isBn ? 'Draft / ড্রাফট' : 'Draft'}</option>
                <option value="published">{isBn ? 'Published / প্রকাশিত' : 'Published'}</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--zippy-border)] pt-4">
            <button type="button" onClick={() => setIsFormOpen(false)} className="rounded-xl border border-[var(--zippy-border)] px-4 py-2 text-sm font-semibold text-[var(--zippy-text)]">{isBn ? 'বাতিল' : 'Cancel'}</button>
            <button type="submit" disabled={isSaving || uploading !== null} className="inline-flex items-center gap-2 rounded-xl bg-[var(--zippy-button-bg)] px-4 py-2 text-sm font-semibold text-[var(--zippy-button-text)] disabled:opacity-50">
              <Save className="h-4 w-4" />
              {isSaving ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBn ? 'সংরক্ষণ করুন' : 'Save Activity Sheet')}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        {isLoading ? (
          <p className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 text-center text-sm text-[var(--zippy-text-muted)]">{isBn ? 'লোড হচ্ছে...' : 'Loading activity sheets...'}</p>
        ) : sheets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-10 text-center">
            <ClipboardList className="mx-auto h-8 w-8 text-[var(--zippy-text-muted)]" />
            <p className="mt-3 text-sm text-[var(--zippy-text-muted)]">{isBn ? 'এখনো কোনো Activity Sheet নেই।' : 'No activity sheets yet.'}</p>
          </div>
        ) : (
          sheets.map((sheet) => (
            <article key={sheet.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-4">
              {sheet.thumbnail_url ? (
                <img src={sheet.thumbnail_url} alt="" className="h-16 w-20 rounded-xl border border-[var(--zippy-border)] object-cover" />
              ) : (
                <div className="flex h-16 w-20 items-center justify-center rounded-xl bg-[var(--zippy-surface-bg)] text-[var(--zippy-text-muted)]"><ClipboardList className="h-6 w-6" /></div>
              )}
              <div className="min-w-[180px] flex-1">
                <h3 className="font-bold text-[var(--zippy-text)]">{sheet.title[lang] || sheet.title.en || sheet.title.bn}</h3>
                <p className="mt-1 text-xs text-[var(--zippy-text-muted)]">{sheet.subject}{sheet.age_group ? ` · ${sheet.age_group}` : ''}</p>
                <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${sheet.status === 'published' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                  {sheet.status === 'published' ? (isBn ? 'প্রকাশিত' : 'Published') : (isBn ? 'ড্রাফট' : 'Draft')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => openEditForm(sheet)} aria-label={isBn ? 'এডিট করুন' : 'Edit'} className="rounded-lg border border-[var(--zippy-border)] p-2 text-[var(--zippy-text)] hover:text-[var(--zippy-primary)]"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => void handleDelete(sheet)} aria-label={isBn ? 'মুছে ফেলুন' : 'Delete'} className="rounded-lg border border-[var(--zippy-border)] p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"><Trash2 className="h-4 w-4" /></button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

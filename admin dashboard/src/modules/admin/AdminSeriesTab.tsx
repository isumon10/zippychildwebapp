import React, { useState } from 'react';
import { Layers, Plus, Upload, Pencil, Trash2, CheckCircle2, X } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { Series } from '../../types/book';
import { createEmptySeriesDraft, validateSeriesInput, slugify } from './bookEditorSchema';
import { getRolePermissions } from './rbac';
import { useAuth } from '../../context/AuthContext';
import { uploadAdminMediaFile } from './cmsApi';

export function AdminSeriesTab() {
  const { series, books, currentRole, upsertSeries, toggleSeriesPublish, deleteSeries } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createEmptySeriesDraft());
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(null);
    setForm(createEmptySeriesDraft());
    setError(null);
    setIsFormOpen(true);
  };

  const openEdit = (item: Series) => {
    setEditingId(item.id);
    setForm({
      slug: item.slug,
      title: { ...item.title },
      description: { ...item.description },
      coverUrl: item.coverUrl,
      ageGroup: item.ageGroup,
      status: item.status,
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadAdminMediaFile(token, file);
      setForm((p) => ({ ...p, coverUrl: url }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSeriesInput(form);
    if (err) {
      setError(err);
      return;
    }
    const finalSlug = form.slug.trim() || slugify(form.title.en || form.title.bn || `series-${Date.now()}`);
    const saved = await upsertSeries({ ...form, slug: finalSlug }, editingId || undefined);
    if (!saved) {
      setError('Unable to save the series. Check the server connection and try again.');
      return;
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div>
          <h2 className="text-lg font-bold text-[var(--zippy-text)]">
            {lang === 'bn' ? 'স্টোরি সিরিজ কালেকশন' : 'Story Series Collections'}
          </h2>
          <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
            {lang === 'bn'
              ? 'সিরিজ তৈরি, এডিট, পাবলিশ এবং বই সংযুক্ত করুন'
              : 'Create, edit, publish, and organize multi-book story series'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'নতুন সিরিজ' : 'Add Series'}</span>
        </button>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--zippy-primary)]/40 bg-[var(--zippy-card-bg)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--zippy-border)]">
            <h3 className="text-base font-bold text-[var(--zippy-text)]">
              {editingId
                ? lang === 'bn'
                  ? 'সিরিজ এডিট করুন'
                  : 'Edit Series'
                : lang === 'bn'
                  ? 'নতুন সিরিজ তৈরি করুন'
                  : 'Create Series'}
            </h3>
            <button type="button" onClick={() => setIsFormOpen(false)}>
              <X className="w-4 h-4 text-[var(--zippy-text-muted)]" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                Series Title (English)
              </label>
              <input
                type="text"
                value={form.title.en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: { ...p.title, en: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                সিরিজের নাম (বাংলা)
              </label>
              <input
                type="text"
                value={form.title.bn}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: { ...p.title, bn: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                Description (English)
              </label>
              <textarea
                rows={2}
                value={form.description.en}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    description: { ...p.description, en: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                বিবরণ (বাংলা)
              </label>
              <textarea
                rows={2}
                value={form.description.bn}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    description: { ...p.description, bn: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                Slug
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated"
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn' ? 'বয়স সীমা' : 'Age Group'}
              </label>
              <input
                type="text"
                value={form.ageGroup}
                onChange={(e) => setForm((p) => ({ ...p, ageGroup: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}
              </label>
              <select
                value={perms.canPublishContent ? form.status : 'draft'}
                disabled={!perms.canPublishContent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] disabled:opacity-60"
              >
                <option value="draft">{lang === 'bn' ? 'ড্রাফট' : 'Draft'}</option>
                {perms.canPublishContent && (
                  <option value="published">{lang === 'bn' ? 'পাবলিশড' : 'Published'}</option>
                )}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
              {lang === 'bn' ? 'সিরিজ কভার (URL বা আপলোড)' : 'Series Cover (URL or Upload)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.coverUrl}
                onChange={(e) => setForm((p) => ({ ...p, coverUrl: e.target.value }))}
                placeholder="https://... or upload"
                className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
              {form.coverUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, coverUrl: '' }))}
                  className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200"
                >
                  {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--zippy-border)]">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              {lang === 'bn' ? 'সেভ করুন' : 'Save Series'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {series.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Layers className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'এখনো কোনো সিরিজ নেই' : 'No series created yet'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'সম্পর্কিত গল্পের বইগুলো একসাথে সাজাতে নতুন সিরিজ তৈরি করুন।'
                : 'Group related storybooks into curated bilingual collections.'}
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'প্রথম সিরিজ তৈরি করুন' : 'Create First Series'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--zippy-border)]">
            {series.map((item) => {
              const linkedCount = books.filter((b) => b.seriesId === item.id).length;
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[var(--zippy-surface-bg)]/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title.en}
                        referrerPolicy="no-referrer"
                        className="w-14 h-10 rounded-lg object-cover border border-[var(--zippy-border)]"
                      />
                    ) : (
                      <div className="w-14 h-10 rounded-lg bg-[var(--zippy-surface-bg)] flex items-center justify-center">
                        <Layers className="w-4 h-4 text-[var(--zippy-text-muted)]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[var(--zippy-text)] truncate">
                        {item.title[lang] || item.title.en || item.title.bn}
                      </div>
                      <div className="text-xs text-[var(--zippy-text-muted)] tabular-nums">
                        /{item.slug} · {linkedCount} {lang === 'bn' ? 'টি বই' : 'books'} · Ages {item.ageGroup}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {perms.canPublishContent ? (
                      <button
                        type="button"
                        onClick={() => toggleSeriesPublish(item.id)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                          item.status === 'published'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {item.status === 'published'
                            ? lang === 'bn'
                              ? 'পাবলিশড'
                              : 'Published'
                            : lang === 'bn'
                              ? 'ড্রাফট'
                              : 'Draft'}
                        </span>
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                          item.status === 'published'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {item.status === 'published'
                            ? lang === 'bn'
                              ? 'পাবলিশড'
                              : 'Published'
                            : lang === 'bn'
                              ? 'ড্রাফট'
                              : 'Draft'}
                        </span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {perms.canDeleteContent && (
                      <button
                        type="button"
                        onClick={() => deleteSeries(item.id)}
                        className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

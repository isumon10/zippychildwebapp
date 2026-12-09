import React, { useState } from 'react';
import { FileText, Plus, Upload, Pencil, Trash2, CheckCircle2, X } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { Article } from '../../types/book';
import { createEmptyArticleDraft, validateArticleInput, slugify } from './bookEditorSchema';
import { getRolePermissions } from './rbac';
import { useAuth } from '../../context/AuthContext';
import { uploadAdminMediaFile } from './cmsApi';

export function AdminArticlesTab() {
  const { articles, currentRole, upsertArticle, toggleArticlePublish, deleteArticle } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createEmptyArticleDraft());
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(null);
    setForm(createEmptyArticleDraft());
    setError(null);
    setIsFormOpen(true);
  };

  const openEdit = (item: Article) => {
    setEditingId(item.id);
    setForm({
      slug: item.slug,
      title: { ...item.title },
      excerpt: { ...item.excerpt },
      content: { ...item.content },
      coverUrl: item.coverUrl,
      author: item.author,
      category: item.category,
      readMinutes: item.readMinutes,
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
    const err = validateArticleInput(form);
    if (err) {
      setError(err);
      return;
    }
    const finalSlug =
      form.slug.trim() || slugify(form.title.en || form.title.bn || `article-${Date.now()}`);
    const saved = await upsertArticle({ ...form, slug: finalSlug }, editingId || undefined);
    if (!saved) {
      setError('Unable to save the article. Check the server connection and try again.');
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
            {lang === 'bn' ? 'আর্টিকেল ও ব্লগ পোস্ট' : 'Articles & Editorial Blog'}
          </h2>
          <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
            {lang === 'bn'
              ? 'বাংলা ও ইংরেজিতে অভিভাবক ও শিক্ষামূলক আর্টিকেল প্রকাশ করুন'
              : 'Create, edit, publish, and manage bilingual editorial articles'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'নতুন আর্টিকেল' : 'Write Article'}</span>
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
                  ? 'আর্টিকেল এডিট'
                  : 'Edit Article'
                : lang === 'bn'
                  ? 'নতুন আর্টিকেল'
                  : 'New Article'}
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
                Title (English)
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
                শিরোনাম (বাংলা)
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
                Excerpt (English)
              </label>
              <textarea
                rows={2}
                value={form.excerpt.en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, excerpt: { ...p.excerpt, en: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                সারসংক্ষেপ (বাংলা)
              </label>
              <textarea
                rows={2}
                value={form.excerpt.bn}
                onChange={(e) =>
                  setForm((p) => ({ ...p, excerpt: { ...p.excerpt, bn: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                Content (English Markdown/Text)
              </label>
              <textarea
                rows={5}
                value={form.content.en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, content: { ...p.content, en: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                মূল লেখা (বাংলা)
              </label>
              <textarea
                rows={5}
                value={form.content.bn}
                onChange={(e) =>
                  setForm((p) => ({ ...p, content: { ...p.content, bn: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              type="text"
              value={form.author}
              onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
              placeholder={lang === 'bn' ? 'লেখকের নাম' : 'Author name'}
              className="px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              placeholder={lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
              className="px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <input
              type="number"
              min={1}
              value={form.readMinutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, readMinutes: Number(e.target.value) || 1 }))
              }
              className="px-3.5 py-2 rounded-xl text-sm tabular-nums border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <select
              value={perms.canPublishContent ? form.status : 'draft'}
              disabled={!perms.canPublishContent}
              onChange={(e) =>
                setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))
              }
              className="px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] disabled:opacity-60"
            >
              <option value="draft">{lang === 'bn' ? 'ড্রাফট' : 'Draft'}</option>
              {perms.canPublishContent && (
                <option value="published">{lang === 'bn' ? 'পাবলিশড' : 'Published'}</option>
              )}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={form.coverUrl}
              onChange={(e) => setForm((p) => ({ ...p, coverUrl: e.target.value }))}
              placeholder={lang === 'bn' ? 'কভার ইমেজ URL বা আপলোড' : 'Cover image URL or upload'}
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
              {lang === 'bn' ? 'আর্টিকেল সেভ' : 'Save Article'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {articles.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <FileText className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'এখনো কোনো আর্টিকেল নেই' : 'No articles written yet'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'প্রথম ব্লগ পোস্ট বা অভিভাবক গাইড লিখুন।'
                : 'Publish editorial stories, reading guides, and announcements.'}
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'প্রথম আর্টিকেল লিখুন' : 'Write First Article'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--zippy-border)]">
            {articles.map((art) => (
              <div
                key={art.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[var(--zippy-surface-bg)]/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {art.coverUrl ? (
                    <img
                      src={art.coverUrl}
                      alt={art.title.en}
                      referrerPolicy="no-referrer"
                      className="w-14 h-10 rounded-lg object-cover border border-[var(--zippy-border)]"
                    />
                  ) : (
                    <div className="w-14 h-10 rounded-lg bg-[var(--zippy-surface-bg)] flex items-center justify-center">
                      <FileText className="w-4 h-4 text-[var(--zippy-text-muted)]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--zippy-text)] truncate">
                      {art.title[lang] || art.title.en || art.title.bn}
                    </div>
                    <div className="text-xs text-[var(--zippy-text-muted)]">
                      {art.category} · {art.readMinutes} min · {art.author || 'Editorial'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {perms.canPublishContent ? (
                    <button
                      type="button"
                      onClick={() => toggleArticlePublish(art.id)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        art.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {art.status === 'published'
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
                        art.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {art.status === 'published'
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
                    onClick={() => openEdit(art)}
                    className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {perms.canDeleteContent && (
                    <button
                      type="button"
                      onClick={() => deleteArticle(art.id)}
                      className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

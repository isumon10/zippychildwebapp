import React, { useState } from 'react';
import { BookOpen, Plus, Upload, Pencil, Trash2, CheckCircle2, FileText, X } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { Book } from '../../types/book';
import { createEmptyBookDraft, validateBookInput, slugify } from './bookEditorSchema';
import { getRolePermissions } from './rbac';
import { useAuth } from '../../context/AuthContext';
import { uploadAdminMediaFile } from './cmsApi';

export function AdminBooksTab() {
  const { books, series, currentRole, upsertBook, toggleBookPublish, deleteBook, getCmsSyncError } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState(createEmptyBookDraft());
  const [error, setError] = useState<string | null>(null);

  const openNewForm = () => {
    setEditingId(null);
    setForm(createEmptyBookDraft());
    setError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (book: Book) => {
    setEditingId(book.id);
    setForm({
      slug: book.slug,
      title: { ...book.title },
      subtitle: book.subtitle ? { ...book.subtitle } : { en: '', bn: '' },
      description: { ...book.description },
      author: { ...book.author },
      illustrator: book.illustrator ? { ...book.illustrator } : { en: '', bn: '' },
      coverUrl: book.coverUrl,
      pdfUrl: book.pdfUrl || '',
      pageCount: book.pageCount,
      ageGroup: book.ageGroup,
      category: book.category,
      seriesId: book.seriesId || '',
      status: book.status,
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadAdminMediaFile(token, file);
      setForm((prev) => ({ ...prev, coverUrl: url }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover upload failed');
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadAdminMediaFile(token, file);
      setForm((prev) => ({ ...prev, pdfUrl: url }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateBookInput(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    const finalSlug = form.slug.trim() || slugify(form.title.en || form.title.bn || `book-${Date.now()}`);
    const saved = await upsertBook({ ...form, slug: finalSlug }, editingId || undefined);
    if (!saved) {
      setError(getCmsSyncError() || 'Unable to save the book. Check the server connection and try again.');
      return;
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const filteredBooks = books.filter((b) => {
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.title.en.toLowerCase().includes(q) ||
      b.title.bn.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'bn' ? 'বই খুঁজুন...' : 'Search books...'}
            className="px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)] w-56"
          />
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--zippy-surface-bg)]">
            {(['all', 'published', 'draft'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-[var(--zippy-card-bg)] text-[var(--zippy-text)] shadow-xs'
                    : 'text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]'
                }`}
              >
                {status === 'all'
                  ? lang === 'bn'
                    ? 'সব'
                    : 'All'
                  : status === 'published'
                    ? lang === 'bn'
                      ? 'পাবলিশড'
                      : 'Published'
                    : lang === 'bn'
                      ? 'ড্রাফট'
                      : 'Draft'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] hover:opacity-95 transition-opacity whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'নতুন বই যোগ করুন' : 'Add Book'}</span>
        </button>
      </div>

      {/* Editor Modal / Panel */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--zippy-primary)]/40 bg-[var(--zippy-card-bg)] p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--zippy-border)]">
            <h3 className="text-base font-bold text-[var(--zippy-text)]">
              {editingId
                ? lang === 'bn'
                  ? 'বই এডিট করুন'
                  : 'Edit Book'
                : lang === 'bn'
                  ? 'নতুন বই আপলোড / তৈরি করুন'
                  : 'Upload / Create New Book'}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                Title (English)
              </label>
              <input
                type="text"
                value={form.title.en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: { ...p.title, en: e.target.value } }))
                }
                placeholder="e.g. The Moonlit Boat"
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                শিরোনাম (বাংলা)
              </label>
              <input
                type="text"
                value={form.title.bn}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: { ...p.title, bn: e.target.value } }))
                }
                placeholder="যেমন: চাঁদের আলোর নৌকা"
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                Author (English)
              </label>
              <input
                type="text"
                value={form.author.en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, author: { ...p.author, en: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                লেখক (বাংলা)
              </label>
              <input
                type="text"
                value={form.author.bn}
                onChange={(e) =>
                  setForm((p) => ({ ...p, author: { ...p.author, bn: e.target.value } }))
                }
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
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
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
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
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                Slug
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated"
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                {lang === 'bn' ? 'বয়স সীমা' : 'Age Group'}
              </label>
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={form.ageGroup}
                  onChange={(e) => setForm((p) => ({ ...p, ageGroup: e.target.value }))}
                  placeholder={lang === 'bn' ? 'যেমন ২–৪, ৫–৮' : 'e.g. 2–4, 5–8'}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['2–4', '3–6', '5–8', '6–10', 'none'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, ageGroup: preset }))}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                        form.ageGroup === preset
                          ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)]/10 text-[var(--zippy-primary)]'
                          : 'border-[var(--zippy-border)] text-[var(--zippy-text-muted)]'
                      }`}
                    >
                      {preset === 'none'
                        ? lang === 'bn'
                          ? 'প্রযোজ্য নয়'
                          : 'None'
                        : preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1.5">
                {lang === 'bn' ? 'সিরিজ' : 'Series'}
              </label>
              <select
                value={form.seriesId}
                onChange={(e) => setForm((p) => ({ ...p, seriesId: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
              >
                <option value="">{lang === 'bn' ? 'কোনো সিরিজ নেই' : 'Standalone'}</option>
                {series.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title[lang] || s.title.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cover & PDF Upload / URL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--zippy-border)]">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
                {lang === 'bn' ? 'বইয়ের কভার (URL বা আপলোড)' : 'Book Cover (URL or Upload)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.coverUrl}
                  onChange={(e) => setForm((p) => ({ ...p, coverUrl: e.target.value }))}
                  placeholder="https://... or upload image"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                  <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                </label>
                {form.coverUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, coverUrl: '' }))}
                    className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200 hover:bg-red-50"
                  >
                    {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                  </button>
                )}
              </div>
              {form.coverUrl && (
                <img
                  src={form.coverUrl}
                  alt="Cover preview"
                  referrerPolicy="no-referrer"
                  className="h-24 w-20 object-cover rounded-lg border border-[var(--zippy-border)]"
                />
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
                {lang === 'bn' ? 'স্টোরি PDF ফাইল ও পৃষ্ঠা সংখ্যা' : 'Story PDF File & Page Count'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.pdfUrl}
                  onChange={(e) => setForm((p) => ({ ...p, pdfUrl: e.target.value }))}
                  placeholder="PDF URL or upload .pdf"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                  <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.pageCount}
                  onChange={(e) => setForm((p) => ({ ...p, pageCount: Number(e.target.value) || 0 }))}
                  placeholder="Pages"
                  className="w-20 px-2.5 py-2 rounded-xl text-xs tabular-nums border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]"
                />
              </div>
              <div className="flex items-center gap-4 pt-2">
                <select
                  value={perms.canPublishContent ? form.status : 'draft'}
                  disabled={!perms.canPublishContent}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))
                  }
                  className="px-3 py-1.5 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] disabled:opacity-60"
                >
                  <option value="draft">{lang === 'bn' ? 'ড্রাফট' : 'Draft'}</option>
                  {perms.canPublishContent && (
                    <option value="published">{lang === 'bn' ? 'পাবলিশড' : 'Published'}</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--zippy-border)]">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text)]"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              {editingId
                ? lang === 'bn'
                  ? 'আপডেট সেভ করুন'
                  : 'Save Changes'
                : lang === 'bn'
                  ? 'বই সংরক্ষণ করুন'
                  : 'Save Book'}
            </button>
          </div>
        </form>
      )}

      {/* Books Table / Empty State */}
      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {filteredBooks.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <BookOpen className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {books.length === 0
                ? lang === 'bn'
                  ? 'এখনো কোনো বই যোগ করা হয়নি'
                  : 'No books added yet'
                : lang === 'bn'
                  ? 'ফিল্টারের সাথে কোনো বই মেলেনি'
                  : 'No books match your search'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'কভার ও পিডিএফ আপলোড করে আপনার প্রথম দ্বিভাষিক গল্পের বই যোগ করুন।'
                : 'Upload a cover and story PDF to publish your first bilingual picture book.'}
            </p>
            {books.length === 0 && (
              <button
                type="button"
                onClick={openNewForm}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'প্রথম বই যোগ করুন' : 'Add First Book'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--zippy-surface-bg)] text-xs text-[var(--zippy-text-muted)]">
                <tr>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'বই' : 'Book'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'বয়স ও ধরন' : 'Category'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'পৃষ্ঠা' : 'Pages'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                  <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--zippy-border)]">
                {filteredBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-[var(--zippy-surface-bg)]/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {book.coverUrl ? (
                          <img
                            src={book.coverUrl}
                            alt={book.title.en || book.title.bn}
                            referrerPolicy="no-referrer"
                            className="w-10 h-12 rounded-lg object-cover border border-[var(--zippy-border)] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-12 rounded-lg bg-[var(--zippy-surface-bg)] flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4 text-[var(--zippy-text-muted)]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--zippy-text)] truncate">
                            {book.title[lang] || book.title.en || book.title.bn}
                          </div>
                          <div className="text-xs text-[var(--zippy-text-muted)] truncate">
                            {book.author[lang] || book.author.en || '—'} · /{book.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--zippy-text-muted)]">
                      {book.category} · {book.ageGroup}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">{book.pageCount}</td>
                    <td className="py-3 px-4 text-xs">
                      {perms.canPublishContent ? (
                        <button
                          type="button"
                          onClick={() => toggleBookPublish(book.id)}
                          className={`inline-flex items-center gap-1 font-semibold ${
                            book.status === 'published'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {book.status === 'published'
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
                          className={`inline-flex items-center gap-1 font-semibold ${
                            book.status === 'published'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {book.status === 'published'
                              ? lang === 'bn'
                                ? 'পাবলিশড'
                                : 'Published'
                              : lang === 'bn'
                                ? 'ড্রাফট'
                                : 'Draft'}
                          </span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(book)}
                          className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)]"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {perms.canDeleteContent && (
                          <button
                            type="button"
                            onClick={() => deleteBook(book.id)}
                            className="p-2 rounded-lg text-[var(--zippy-text-muted)] hover:text-red-600"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

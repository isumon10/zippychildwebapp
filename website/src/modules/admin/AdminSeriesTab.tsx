import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { broadcastCmsUpdate, sortBooksBySeriesOrder } from '../../context/ContentContext';
import { formatNum } from '../../data/translations';
import { Book, ContentWorkflowStatus, Language, Series } from '../../types/book';
import { PreviewTarget } from './AdminLivePreviewModal';
import { adminFetch, uploadAdminCmsImage } from './api';
import { slugifyText } from './bookEditorSchema';
import { AdminRole, getWorkflowStatusLabel, hasAnyAdminPermission } from './rbac';

interface AdminSeriesTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  effectiveRoles: AdminRole[];
  currentUserEmail?: string;
  seriesList: Series[];
  books: Book[];
  onSyncSeriesAndBooks: (nextSeries: Series[], nextBooks?: Book[]) => void;
  onPreview: (target: PreviewTarget) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

interface SeriesDraft {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  ageRange: string;
  accentColor: string;
  coverPreview: string;
  bookOrder: string[];
  status: ContentWorkflowStatus;
  reviewNote: string | null;
}

function createSeriesDraft(series?: Series | null, allBooks: Book[] = []): SeriesDraft {
  if (!series) {
    return {
      id: `series-${Date.now()}`,
      slug: '',
      nameEn: '',
      nameBn: '',
      descriptionEn: '',
      descriptionBn: '',
      ageRange: '2–4',
      accentColor: '#0D6E66',
      coverPreview: '',
      bookOrder: [],
      status: 'draft',
      reviewNote: null,
    };
  }

  const assignedBooks = sortBooksBySeriesOrder(
    allBooks.filter((b) => b.seriesId === series.id || series.bookOrder?.includes(b.id)),
    series
  );

  return {
    id: series.id,
    slug: series.slug,
    nameEn: series.name.en,
    nameBn: series.name.bn,
    descriptionEn: series.description.en,
    descriptionBn: series.description.bn,
    ageRange: series.ageRange || '2–4',
    accentColor: series.accentColor || '#0D6E66',
    coverPreview: series.coverPreview,
    bookOrder:
      series.bookOrder && series.bookOrder.length > 0
        ? series.bookOrder
        : assignedBooks.map((b) => b.id),
    status: series.status || 'published',
    reviewNote: series.reviewNote ?? null,
  };
}

export function AdminSeriesTab({
  language,
  token,
  previewRole,
  effectiveRoles,
  currentUserEmail,
  seriesList,
  books,
  onSyncSeriesAndBooks,
  onPreview,
  onFeedback,
  onUnauthorized,
}: AdminSeriesTabProps) {
  const isBn = language === 'bn';
  const canPublish = hasAnyAdminPermission(effectiveRoles, 'series:publish');

  const [selectedId, setSelectedId] = useState<string | 'new'>(seriesList[0]?.id || 'new');
  const [draft, setDraft] = useState<SeriesDraft>(() =>
    createSeriesDraft(seriesList[0] || null, books)
  );
  const [bookToAddId, setBookToAddId] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSeries =
    selectedId === 'new' ? null : seriesList.find((s) => s.id === selectedId) || null;

  useEffect(() => {
    if (selectedId !== 'new' && !seriesList.some((s) => s.id === selectedId)) {
      if (seriesList[0]) {
        setSelectedId(seriesList[0].id);
        setDraft(createSeriesDraft(seriesList[0], books));
      } else {
        setSelectedId('new');
        setDraft(createSeriesDraft(null, books));
      }
    }
  }, [seriesList, selectedId, books]);

  const handleSelectSeries = (item: Series) => {
    setSelectedId(item.id);
    setDraft(createSeriesDraft(item, books));
  };

  const handleNewSeries = () => {
    setSelectedId('new');
    setDraft(createSeriesDraft(null, books));
  };

  const handleUploadCover = async (file?: File) => {
    if (!file) return;
    setBusyAction('upload-cover');
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      setDraft((p) => ({ ...p, coverPreview: url }));
      onFeedback('success', isBn ? 'সিরিজ কভার আপলোড হয়েছে।' : 'Series cover uploaded.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const orderedBooks = draft.bookOrder
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is Book => Boolean(b));

  const availableBooksToAdd = books.filter((b) => !draft.bookOrder.includes(b.id));

  const moveBook = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.bookOrder.length) return;
    setDraft((prev) => {
      const next = [...prev.bookOrder];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, bookOrder: next };
    });
  };

  const removeBookFromOrder = (bookId: string) => {
    setDraft((prev) => ({
      ...prev,
      bookOrder: prev.bookOrder.filter((id) => id !== bookId),
    }));
  };

  const handleAddBookToSeries = () => {
    const targetId = bookToAddId || availableBooksToAdd[0]?.id;
    if (!targetId) return;
    setDraft((prev) => ({
      ...prev,
      bookOrder: [...prev.bookOrder, targetId],
    }));
    setBookToAddId('');
  };

  const handleSave = async (intendedStatus: ContentWorkflowStatus) => {
    if (!draft.nameEn.trim() && !draft.nameBn.trim()) {
      onFeedback(
        'error',
        isBn ? 'ইংরেজি বা বাংলায় সিরিজের নাম লিখুন।' : 'Series title (EN or BN) is required.'
      );
      return;
    }
    setBusyAction(`save-${intendedStatus}`);
    try {
      const data = await adminFetch<{ seriesItem: Series; series: Series[]; books: Book[] }>(
        '/api/admin/cms/series',
        {
          method: 'POST',
          token,
          previewRole,
          onUnauthorized,
          body: JSON.stringify({
            id: selectedId === 'new' ? draft.id : selectedId,
            slug: draft.slug.trim() || slugifyText(draft.nameEn || draft.nameBn, 'series'),
            name: { en: draft.nameEn.trim(), bn: draft.nameBn.trim() },
            description: { en: draft.descriptionEn.trim(), bn: draft.descriptionBn.trim() },
            ageRange: draft.ageRange,
            accentColor: draft.accentColor,
            coverPreview: draft.coverPreview,
            bookOrder: draft.bookOrder,
            intendedStatus,
          }),
        }
      );
      onSyncSeriesAndBooks(data.series, data.books);
      setSelectedId(data.seriesItem.id);
      setDraft(createSeriesDraft(data.seriesItem, data.books));
      broadcastCmsUpdate();

      onFeedback(
        'success',
        intendedStatus === 'published'
          ? isBn
            ? 'সিরিজটি প্রকাশিত হয়েছে!'
            : 'Series published live!'
          : intendedStatus === 'pending_review'
            ? isBn
              ? 'রিভিউর জন্য পাঠানো হয়েছে।'
              : 'Submitted for Super Admin review.'
            : isBn
              ? 'খসড়া সেভ হয়েছে।'
              : 'Series saved as draft.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Failed to save series.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedSeries) return;
    setBusyAction('delete');
    try {
      const data = await adminFetch<{ series: Series[] }>(
        `/api/admin/cms/series/${encodeURIComponent(selectedSeries.id)}`,
        {
          method: 'DELETE',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onSyncSeriesAndBooks(data.series);
      broadcastCmsUpdate();
      if (data.series[0]) handleSelectSeries(data.series[0]);
      else handleNewSeries();
      onFeedback('success', isBn ? 'সিরিজ মুছে ফেলা হয়েছে।' : 'Series deleted.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestDelete = async () => {
    if (!selectedSeries) return;
    setBusyAction('request-delete');
    try {
      const data = await adminFetch<{ seriesItem: Series; series: Series[] }>(
        `/api/admin/cms/series/${encodeURIComponent(selectedSeries.id)}/request-delete`,
        {
          method: 'POST',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onSyncSeriesAndBooks(data.series);
      setDraft(createSeriesDraft(data.seriesItem, books));
      broadcastCmsUpdate();
      onFeedback(
        'success',
        isBn ? 'মুছে ফেলার অনুরোধ পাঠানো হয়েছে।' : 'Delete request sent to Super Admin.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const isDraftLike =
    selectedSeries &&
    (selectedSeries.status === 'draft' || selectedSeries.status === 'changes_requested');
  const isOwner =
    !selectedSeries?.createdByEmail ||
    selectedSeries.createdByEmail.toLowerCase() === (currentUserEmail || '').toLowerCase();
  const canDelete = Boolean(selectedSeries) && (canPublish || (isDraftLike && isOwner));
  const canRequestDelete =
    Boolean(selectedSeries) &&
    !canPublish &&
    (selectedSeries?.status || 'published') === 'published';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'গল্পের সিরিজ ও বইয়ের ক্রম' : 'Story Series & Ordering'}
          </h2>
          <p className="mt-0.5 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'দ্বিভাষিক সিরিজ তৈরি করুন এবং সিরিজ পেজে বইগুলোর প্রদর্শন ক্রম সাজান।'
              : 'Create bilingual series and arrange exact Part 1, Part 2, Part 3 book order.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewSeries}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-4 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? 'নতুন সিরিজ' : 'New Series'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        {/* Series Sidebar List */}
        <div className="space-y-2 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4 h-fit">
          {seriesList.map((s) => {
            const isSelected = selectedId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSeries(s)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#FF5D1E] bg-[#FF5D1E]/10'
                    : 'border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/50 hover:border-[#FF5D1E]/60'
                }`}
              >
                <img
                  src={s.coverPreview}
                  alt={s.name[language] || s.name.en}
                  className="h-11 w-14 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#331103] dark:text-slate-100">
                    {s.name[language] || s.name.en}
                  </p>
                  <span className="mt-0.5 inline-block rounded bg-[#331103]/8 dark:bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold text-[#331103]/70 dark:text-slate-300">
                    {getWorkflowStatusLabel(s.status, language)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Series Editor */}
        <div className="space-y-6 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#331103]/10 dark:border-slate-700 pb-4">
            <span className="rounded-full bg-[#331103]/8 dark:bg-slate-700 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-200">
              {selectedId === 'new'
                ? isBn
                  ? 'নতুন খসড়া'
                  : 'New Draft'
                : getWorkflowStatusLabel(draft.status, language)}
            </span>
            <button
              type="button"
              onClick={() =>
                onPreview({
                  kind: 'series',
                  data: {
                    id: selectedId === 'new' ? draft.id : selectedId,
                    slug: draft.slug || slugifyText(draft.nameEn || 'preview', 'series'),
                    name: { en: draft.nameEn || 'Untitled Series', bn: draft.nameBn || 'নতুন সিরিজ' },
                    description: { en: draft.descriptionEn, bn: draft.descriptionBn },
                    ageRange: draft.ageRange,
                    accentColor: draft.accentColor,
                    coverPreview: draft.coverPreview,
                    bookOrder: draft.bookOrder,
                    status: draft.status,
                  },
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}</span>
            </button>
          </div>

          {draft.status === 'changes_requested' && draft.reviewNote && (
            <div className="flex items-start gap-3 rounded-xl border border-[#D97706]/30 bg-[#FFF2BF]/60 dark:bg-amber-950/40 p-4 text-sm text-[#92400E] dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  {isBn ? 'সুপার অ্যাডমিনের রিভিউ নোট:' : 'Super Admin Review Feedback:'}
                </p>
                <p className="mt-0.5">{draft.reviewNote}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                Series Name (English)
              </label>
              <input
                type="text"
                value={draft.nameEn}
                onChange={(e) => setDraft((p) => ({ ...p, nameEn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                সিরিজের নাম (বাংলা)
              </label>
              <input
                type="text"
                value={draft.nameBn}
                onChange={(e) => setDraft((p) => ({ ...p, nameBn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={3}
                value={draft.descriptionEn}
                onChange={(e) => setDraft((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                বিবরণ (বাংলা)
              </label>
              <textarea
                rows={3}
                value={draft.descriptionBn}
                onChange={(e) => setDraft((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                URL Slug
              </label>
              <input
                type="text"
                disabled={selectedId !== 'new'}
                value={draft.slug}
                onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated"
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                {isBn ? 'বয়স সীমা' : 'Age Range'}
              </label>
              <input
                type="text"
                value={draft.ageRange}
                onChange={(e) => setDraft((p) => ({ ...p, ageRange: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                {isBn ? 'অ্যাকসেন্ট রঙ' : 'Accent Color'}
              </label>
              <input
                type="color"
                value={draft.accentColor}
                onChange={(e) => setDraft((p) => ({ ...p, accentColor: e.target.value }))}
                className="mt-1 h-9.5 w-full cursor-pointer rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-transparent p-1"
              />
            </div>
          </div>

          {/* Series Cover Uploader */}
          <div className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#331103] dark:text-slate-200">
                {isBn ? 'সিরিজ কভার / ব্যানার ছবি' : 'Series Cover / Banner Image'}
              </span>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleUploadCover(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#331103]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'ছবি আপলোড' : 'Upload Cover'}</span>
              </button>
            </div>
            <div className="flex items-center gap-3">
              <img
                src={draft.coverPreview}
                alt="Series cover"
                className="h-16 w-24 shrink-0 rounded-lg object-cover bg-white"
              />
              <input
                type="text"
                value={draft.coverPreview}
                onChange={(e) => setDraft((p) => ({ ...p, coverPreview: e.target.value }))}
                className="flex-1 rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
              />
            </div>
          </div>

          {/* Ordered Book Arranger */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#331103] dark:text-slate-100">
                {isBn
                  ? `সিরিজের বইগুলোর ক্রম (${formatNum(orderedBooks.length, 'bn')}টি বই)`
                  : `Series Book Order (${orderedBooks.length} books)`}
              </h3>

              {availableBooksToAdd.length > 0 && (
                <div className="flex items-center gap-2">
                  <select
                    value={bookToAddId || availableBooksToAdd[0]?.id}
                    onChange={(e) => setBookToAddId(e.target.value)}
                    className="rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                  >
                    {availableBooksToAdd.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title[language] || b.title.en}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddBookToSeries}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#331103]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'যুক্ত করুন' : 'Add Book'}</span>
                  </button>
                </div>
              )}
            </div>

            {orderedBooks.length === 0 ? (
              <p className="text-xs text-[#331103]/60 dark:text-slate-400">
                {isBn
                  ? 'এই সিরিজে এখনো কোনো বই যুক্ত হয়নি। উপরের ড্রপডাউন থেকে বই যুক্ত করুন।'
                  : 'No books ordered in this series yet. Pick a storybook above to assign.'}
              </p>
            ) : (
              <div className="space-y-2">
                {orderedBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF5D1E]/15 text-xs font-bold text-[#FF5D1E] tabular-nums">
                        {idx + 1}
                      </span>
                      <img
                        src={book.covers[language] || book.covers.en}
                        alt={book.title[language] || book.title.en}
                        className="h-10 w-8 shrink-0 rounded object-cover"
                      />
                      <span className="truncate text-sm font-semibold text-[#331103] dark:text-slate-100">
                        {book.title[language] || book.title.en}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBook(idx, -1)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 disabled:opacity-35"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedBooks.length - 1}
                        onClick={() => moveBook(idx, 1)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 disabled:opacity-35"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBookFromOrder(book.id)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        aria-label="Remove from series"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Workflow Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#331103]/10 dark:border-slate-700 pt-4">
            <div className="flex items-center gap-2">
              {canDelete && (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleDelete()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'মুছে ফেলুন' : 'Delete'}</span>
                </button>
              )}
              {canRequestDelete && (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleRequestDelete()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'মুছে ফেলার অনুরোধ করুন' : 'Request Delete'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleSave('draft')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'খসড়া সেভ করুন' : 'Save Draft'}</span>
              </button>

              {!canPublish ? (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleSave('pending_review')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-5 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'রিভিউর জন্য পাঠান' : 'Submit for Review'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleSave('published')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0D6E66] px-5 py-2 text-xs font-bold text-white hover:opacity-90"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'প্রকাশ করুন (Publish)' : 'Approve & Publish'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

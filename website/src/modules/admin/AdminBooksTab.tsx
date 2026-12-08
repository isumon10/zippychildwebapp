import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Headphones,
  Music,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { PdfPageCanvas } from '../../components/PdfPageCanvas';
import { broadcastCmsUpdate } from '../../context/ContentContext';
import { STORY_TOPICS } from '../../data/mockData';
import { formatNum } from '../../data/translations';
import {
  Book,
  ContentWorkflowStatus,
  Language,
  Series,
  StoryTopicId,
  resolveTopicLabel,
} from '../../types/book';
import { inspectPdfFile, inspectPdfUrl } from '../../utils/pdfReader';
import { PreviewTarget } from './AdminLivePreviewModal';
import {
  adminFetch,
  uploadAdminCmsAudio,
  uploadAdminCmsImage,
  uploadAdminCmsPdf,
} from './api';
import {
  AdminBookEditorDraft,
  ENABLE_ADMIN_COMMERCE_FIELDS,
  createAdminBookEditorDraft,
  slugifyText,
} from './bookEditorSchema';
import { AdminRole, getWorkflowStatusLabel, hasAnyAdminPermission } from './rbac';

interface AdminBooksTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  effectiveRoles: AdminRole[];
  currentUserEmail?: string;
  books: Book[];
  seriesList: Series[];
  onBooksUpdated: (nextBooks: Book[]) => void;
  onPreview: (target: PreviewTarget) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

export function AdminBooksTab({
  language,
  token,
  previewRole,
  effectiveRoles,
  currentUserEmail,
  books,
  seriesList,
  onBooksUpdated,
  onPreview,
  onFeedback,
  onUnauthorized,
}: AdminBooksTabProps) {
  const isBn = language === 'bn';

  const canPublish = hasAnyAdminPermission(effectiveRoles, 'books:publish');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string | 'new'>(books[0]?.id || 'new');
  const [draft, setDraft] = useState<AdminBookEditorDraft>(() =>
    createAdminBookEditorDraft(books[0] || null)
  );
  const [previewPdfPageEn, setPreviewPdfPageEn] = useState(1);
  const [previewPdfPageBn, setPreviewPdfPageBn] = useState(1);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const coverEnInputRef = useRef<HTMLInputElement | null>(null);
  const coverBnInputRef = useRef<HTMLInputElement | null>(null);
  const audioEnInputRef = useRef<HTMLInputElement | null>(null);
  const audioBnInputRef = useRef<HTMLInputElement | null>(null);
  const pdfEnInputRef = useRef<HTMLInputElement | null>(null);
  const pdfBnInputRef = useRef<HTMLInputElement | null>(null);

  const selectedBook =
    selectedBookId === 'new' ? null : books.find((b) => b.id === selectedBookId) || null;

  useEffect(() => {
    if (selectedBookId !== 'new' && !books.some((b) => b.id === selectedBookId)) {
      if (books[0]) {
        setSelectedBookId(books[0].id);
        setDraft(createAdminBookEditorDraft(books[0]));
      } else {
        setSelectedBookId('new');
        setDraft(createAdminBookEditorDraft(null));
      }
      setPreviewPdfPageEn(1);
      setPreviewPdfPageBn(1);
    }
  }, [books, selectedBookId]);

  const handleSelectBook = (book: Book) => {
    setSelectedBookId(book.id);
    setDraft(createAdminBookEditorDraft(book));
    setPreviewPdfPageEn(1);
    setPreviewPdfPageBn(1);
  };

  const handleNewBook = () => {
    setSelectedBookId('new');
    const fresh = createAdminBookEditorDraft(null);
    if (seriesList[0]) {
      fresh.seriesId = seriesList[0].id;
    }
    setDraft(fresh);
    setPreviewPdfPageEn(1);
    setPreviewPdfPageBn(1);
  };

  const filteredBooks = books.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.en.toLowerCase().includes(q) ||
      b.title.bn.toLowerCase().includes(q) ||
      b.slug.toLowerCase().includes(q)
    );
  });

  const handleImageUpload = async (
    target: 'coverEn' | 'coverBn',
    file: File | undefined
  ) => {
    if (!file) return;
    setBusyAction(`upload-${target}`);
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      if (target === 'coverEn') {
        setDraft((prev) => ({
          ...prev,
          coverEn: url,
          coverBn: prev.coverBn === prev.coverEn ? url : prev.coverBn,
        }));
      } else {
        setDraft((prev) => ({ ...prev, coverBn: url }));
      }
      onFeedback('success', isBn ? 'ছবি আপলোড সম্পন্ন হয়েছে।' : 'Image uploaded cleanly.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePdfUpload = async (pdfLang: 'bn' | 'en', file: File | undefined) => {
    if (!file) return;
    setBusyAction(`upload-pdf-${pdfLang}`);
    try {
      const { pageCount } = await inspectPdfFile(file);
      const url = await uploadAdminCmsPdf(file, token, previewRole, onUnauthorized);
      if (pdfLang === 'bn') {
        setDraft((prev) => ({
          ...prev,
          pdfUrlBn: url,
          pdfPageCountBn: pageCount,
        }));
        setPreviewPdfPageBn(1);
      } else {
        setDraft((prev) => ({
          ...prev,
          pdfUrlEn: url,
          pdfPageCountEn: pageCount,
        }));
        setPreviewPdfPageEn(1);
      }
      onFeedback(
        'success',
        isBn
          ? `${pdfLang === 'bn' ? 'বাংলা' : 'ইংরেজি'} PDF আপলোড হয়েছে (${formatNum(pageCount, 'bn')}টি পৃষ্ঠা শনাক্ত হয়েছে)।`
          : `${pdfLang === 'bn' ? 'Bangla' : 'English'} PDF uploaded (${pageCount} pages detected).`
      );
    } catch (err) {
      onFeedback(
        'error',
        err instanceof Error
          ? err.message
          : isBn
            ? 'PDF আপলোড বা পৃষ্ঠা শনাক্ত করা যায়নি।'
            : 'Failed to inspect or upload PDF file.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleDetectPdfUrlPages = async (pdfLang: 'bn' | 'en', urlValue: string) => {
    const cleanUrl = urlValue.trim();
    if (!cleanUrl) return;
    setBusyAction(`detect-pdf-${pdfLang}`);
    try {
      const { pageCount } = await inspectPdfUrl(cleanUrl);
      if (pdfLang === 'bn') {
        setDraft((prev) => ({ ...prev, pdfPageCountBn: pageCount }));
        setPreviewPdfPageBn(1);
      } else {
        setDraft((prev) => ({ ...prev, pdfPageCountEn: pageCount }));
        setPreviewPdfPageEn(1);
      }
      onFeedback(
        'success',
        isBn
          ? `${formatNum(pageCount, 'bn')}টি পৃষ্ঠা শনাক্ত হয়েছে।`
          : `Detected ${pageCount} sequential pages.`
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Unable to inspect PDF URL.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemovePdf = (pdfLang: 'bn' | 'en') => {
    if (pdfLang === 'bn') {
      setDraft((prev) => ({ ...prev, pdfUrlBn: '', pdfPageCountBn: 0 }));
      setPreviewPdfPageBn(1);
    } else {
      setDraft((prev) => ({ ...prev, pdfUrlEn: '', pdfPageCountEn: 0 }));
      setPreviewPdfPageEn(1);
    }
  };

  const handleAudioUpload = async (audioLang: 'bn' | 'en', file: File | undefined) => {
    if (!file) return;
    setBusyAction(`upload-audio-${audioLang}`);
    try {
      const url = await uploadAdminCmsAudio(file, token, previewRole, onUnauthorized);
      setDraft((prev) => ({
        ...prev,
        ...(audioLang === 'bn' ? { audioUrlBn: url } : { audioUrlEn: url, audioUrl: url }),
        hasAudio: true,
        audioDurationEn: prev.audioDurationEn || '3 min read-aloud',
        audioDurationBn: prev.audioDurationBn || '৩ মিনিটের অডিও গল্প',
      }));
      onFeedback(
        'success',
        isBn
          ? `${audioLang === 'bn' ? 'বাংলা' : 'ইংরেজি'} অডিও আপলোড হয়েছে এবং বইটি "অডিওসহ" হিসেবে ট্যাগ হয়েছে।`
          : `${audioLang === 'bn' ? 'Bangla' : 'English'} audio uploaded and book tagged as Audio Included.`
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveAudio = (audioLang: 'bn' | 'en') => {
    setDraft((prev) => {
      const nextEn = audioLang === 'en' ? '' : prev.audioUrlEn;
      const nextBn = audioLang === 'bn' ? '' : prev.audioUrlBn;
      const nextLegacy = audioLang === 'en' ? nextBn : prev.audioUrl || nextEn;
      const stillHasAudio = Boolean(nextEn.trim() || nextBn.trim() || nextLegacy.trim());
      return {
        ...prev,
        audioUrlEn: nextEn,
        audioUrlBn: nextBn,
        audioUrl: nextLegacy,
        hasAudio: stillHasAudio,
        ...(stillHasAudio ? {} : { audioDurationEn: '', audioDurationBn: '' }),
      };
    });
  };

  const toggleTopic = (topicId: StoryTopicId) => {
    setDraft((prev) => {
      const exists = prev.topics.includes(topicId);
      const next = exists ? prev.topics.filter((t) => t !== topicId) : [...prev.topics, topicId];
      return { ...prev, topics: next.length > 0 ? next : [topicId] };
    });
  };

  const buildBookPayload = (
    intendedStatus: ContentWorkflowStatus
  ): Partial<Book> & { intendedStatus: ContentWorkflowStatus } => {
    const cleanAudioEn = draft.audioUrlEn.trim();
    const cleanAudioBn = draft.audioUrlBn.trim();
    const cleanAudioLegacy = cleanAudioEn || cleanAudioBn || draft.audioUrl.trim();
    const resolvedHasAudio =
      Boolean(cleanAudioEn || cleanAudioBn || cleanAudioLegacy) || draft.hasAudio;
    const cleanPdfEn = draft.pdfUrlEn.trim();
    const cleanPdfBn = draft.pdfUrlBn.trim();
    const resolvedSlug =
      draft.slug.trim() || slugifyText(draft.titleEn || draft.titleBn || 'storybook', 'book');
    const resolvedPageCount =
      Math.max(draft.pdfPageCountEn || 0, draft.pdfPageCountBn || 0, draft.pages.length || 0) ||
      12;

    return {
      id: selectedBookId === 'new' ? draft.id : selectedBookId,
      slug: resolvedSlug,
      title: { en: draft.titleEn.trim(), bn: draft.titleBn.trim() },
      subtitle: { en: draft.subtitleEn.trim(), bn: draft.subtitleBn.trim() },
      description: { en: draft.descriptionEn.trim(), bn: draft.descriptionBn.trim() },
      author: { en: draft.authorEn.trim(), bn: draft.authorBn.trim() },
      illustrator: { en: draft.illustratorEn.trim(), bn: draft.illustratorBn.trim() },
      seriesId: draft.seriesId,
      topics: draft.topics,
      ageGroup: draft.ageGroup,
      pageCount: resolvedPageCount,
      covers: { en: draft.coverEn.trim(), bn: draft.coverBn.trim() || draft.coverEn.trim() },
      pages: draft.pages.map((p, idx) => ({
        pageNumber: idx + 1,
        illustration: p.illustration || draft.coverEn,
        text: { en: p.text.en, bn: p.text.bn },
        soundCue: { en: p.soundCue.en, bn: p.soundCue.bn },
      })),
      pdfUrls: {
        ...(cleanPdfEn ? { en: cleanPdfEn } : {}),
        ...(cleanPdfBn ? { bn: cleanPdfBn } : {}),
      },
      pdfPageCounts: {
        ...(cleanPdfEn && draft.pdfPageCountEn > 0 ? { en: draft.pdfPageCountEn } : {}),
        ...(cleanPdfBn && draft.pdfPageCountBn > 0 ? { bn: draft.pdfPageCountBn } : {}),
      },
      hasAudio: resolvedHasAudio,
      audioUrl: cleanAudioLegacy,
      audioUrls: {
        ...(cleanAudioEn ? { en: cleanAudioEn } : {}),
        ...(cleanAudioBn ? { bn: cleanAudioBn } : {}),
      },
      audioDuration: resolvedHasAudio
        ? { en: draft.audioDurationEn.trim(), bn: draft.audioDurationBn.trim() }
        : undefined,
      accessType: draft.isFree ? 'free' : 'paid',
      productFormat: draft.productFormat,
      isPurchasable: draft.isFree ? false : true,
      priceBDT: draft.isFree ? 0 : Math.max(0, draft.priceBDT),
      discountPriceBDT: draft.discountPriceBDT,
      sku: draft.sku,
      isFree: draft.isFree,
      intendedStatus,
    };
  };

  const handleSaveBook = async (intendedStatus: ContentWorkflowStatus) => {
    if (!draft.titleEn.trim() && !draft.titleBn.trim()) {
      onFeedback(
        'error',
        isBn ? 'ইংরেজি অথবা বাংলায় বইয়ের শিরোনাম লিখুন।' : 'Please enter a book title (English or Bangla).'
      );
      return;
    }

    setBusyAction(`save-${intendedStatus}`);
    try {
      const payload = buildBookPayload(intendedStatus);
      const data = await adminFetch<{ book: Book; books: Book[] }>('/api/admin/cms/books', {
        method: 'POST',
        token,
        previewRole,
        onUnauthorized,
        body: JSON.stringify(payload),
      });
      onBooksUpdated(data.books);
      setSelectedBookId(data.book.id);
      setDraft(createAdminBookEditorDraft(data.book));
      broadcastCmsUpdate();

      const msg =
        intendedStatus === 'published'
          ? isBn
            ? 'বইটি সরাসরি প্রকাশিত হয়েছে!'
            : 'Storybook published live!'
          : intendedStatus === 'pending_review'
            ? isBn
              ? 'রিভিউর জন্য সুপার অ্যাডমিনের কাছে পাঠানো হয়েছে।'
              : 'Submitted to Super Admin review queue.'
            : isBn
              ? 'খসড়া হিসেবে সংরক্ষিত হয়েছে।'
              : 'Saved as draft.';
      onFeedback('success', msg);
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Failed to save storybook.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteBook = async () => {
    if (!selectedBook) return;
    setBusyAction('delete-book');
    try {
      const data = await adminFetch<{ books: Book[] }>(
        `/api/admin/cms/books/${encodeURIComponent(selectedBook.id)}`,
        {
          method: 'DELETE',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onBooksUpdated(data.books);
      broadcastCmsUpdate();
      if (data.books[0]) {
        handleSelectBook(data.books[0]);
      } else {
        handleNewBook();
      }
      onFeedback('success', isBn ? 'বইটি মুছে ফেলা হয়েছে।' : 'Storybook deleted.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Could not delete storybook.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestDeleteBook = async () => {
    if (!selectedBook) return;
    setBusyAction('request-delete-book');
    try {
      const data = await adminFetch<{ book: Book; books: Book[] }>(
        `/api/admin/cms/books/${encodeURIComponent(selectedBook.id)}/request-delete`,
        {
          method: 'POST',
          token,
          previewRole,
          onUnauthorized,
          body: JSON.stringify({ note: 'Deletion requested by Book Manager' }),
        }
      );
      onBooksUpdated(data.books);
      setDraft(createAdminBookEditorDraft(data.book));
      broadcastCmsUpdate();
      onFeedback(
        'success',
        isBn
          ? 'মুছে ফেলার অনুরোধ সুপার অ্যাডমিনের কাছে পাঠানো হয়েছে।'
          : 'Delete request submitted to Super Admin.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Could not request deletion.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePreviewDraft = () => {
    const cleanAudioEn = draft.audioUrlEn.trim();
    const cleanAudioBn = draft.audioUrlBn.trim();
    const cleanAudioLegacy = cleanAudioEn || cleanAudioBn || draft.audioUrl.trim();
    const resolvedHasAudio =
      Boolean(cleanAudioEn || cleanAudioBn || cleanAudioLegacy) || draft.hasAudio;
    const cleanPdfEn = draft.pdfUrlEn.trim();
    const cleanPdfBn = draft.pdfUrlBn.trim();

    const previewBook: Book = {
      id: selectedBookId === 'new' ? draft.id : selectedBookId,
      slug: draft.slug || slugifyText(draft.titleEn || 'preview', 'book'),
      title: { en: draft.titleEn || 'Untitled Story', bn: draft.titleBn || 'শিরোনামহীন গল্প' },
      subtitle: { en: draft.subtitleEn, bn: draft.subtitleBn },
      description: { en: draft.descriptionEn, bn: draft.descriptionBn },
      author: { en: draft.authorEn, bn: draft.authorBn },
      illustrator: { en: draft.illustratorEn, bn: draft.illustratorBn },
      seriesId: draft.seriesId,
      topics: draft.topics,
      ageGroup: draft.ageGroup,
      pageCount:
        Math.max(draft.pdfPageCountEn || 0, draft.pdfPageCountBn || 0, draft.pages.length || 0) ||
        12,
      hasAudio: resolvedHasAudio,
      ...(cleanAudioLegacy ? { audioUrl: cleanAudioLegacy } : {}),
      ...(cleanAudioEn || cleanAudioBn
        ? {
            audioUrls: {
              ...(cleanAudioEn ? { en: cleanAudioEn } : {}),
              ...(cleanAudioBn ? { bn: cleanAudioBn } : {}),
            },
          }
        : {}),
      audioDuration: resolvedHasAudio
        ? { en: draft.audioDurationEn, bn: draft.audioDurationBn }
        : undefined,
      ...(cleanPdfEn || cleanPdfBn
        ? {
            pdfUrls: {
              ...(cleanPdfEn ? { en: cleanPdfEn } : {}),
              ...(cleanPdfBn ? { bn: cleanPdfBn } : {}),
            },
            pdfPageCounts: {
              ...(cleanPdfEn && draft.pdfPageCountEn > 0 ? { en: draft.pdfPageCountEn } : {}),
              ...(cleanPdfBn && draft.pdfPageCountBn > 0 ? { bn: draft.pdfPageCountBn } : {}),
            },
          }
        : {}),
      publishedAt: new Date().toISOString().slice(0, 10),
      covers: { en: draft.coverEn, bn: draft.coverBn || draft.coverEn },
      pages: draft.pages,
      status: draft.status,
    };
    onPreview({ kind: 'book', data: previewBook });
  };

  const effectiveHasAudio =
    Boolean(draft.audioUrlBn.trim() || draft.audioUrlEn.trim() || draft.audioUrl.trim()) ||
    draft.hasAudio;
  const isSelectedDraftLike =
    selectedBook &&
    (selectedBook.status === 'draft' || selectedBook.status === 'changes_requested');
  const isOwner =
    !selectedBook?.createdByEmail ||
    selectedBook.createdByEmail.toLowerCase() === (currentUserEmail || '').toLowerCase();
  const canDeleteSelected =
    Boolean(selectedBook) && (canPublish || (isSelectedDraftLike && isOwner));
  const canRequestDelete =
    Boolean(selectedBook) &&
    !canPublish &&
    (selectedBook?.status || 'published') === 'published';

  return (
    <div className="space-y-6">
      {/* Header + New Book */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'গল্পের বই ও অডিও স্টুডিও' : 'Storybooks & Audio CMS'}
          </h2>
          <p className="mt-0.5 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'বাংলা ও ইংরেজি গল্পের PDF আপলোড করুন (স্বয়ংক্রিয় পৃষ্ঠা গণনা · ১৫০০×১০১৪ ক্যানভাস) এবং ঐচ্ছিক বাংলা/ইংরেজি MP3 অডিও যুক্ত করুন।'
              : 'Upload separate Bangla & English Story PDFs (auto page detection · 1500×1014 canvas) and attach optional Bangla/English MP3 audio.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewBook}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-4 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? 'নতুন বই' : 'New Storybook'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_1fr]">
          {/* Left Book List */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4 space-y-3 h-fit">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#331103]/45 dark:text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? 'বই খুঁজুন...' : 'Search books...'}
                className="w-full rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/70 dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:outline-none"
              />
            </div>

            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {filteredBooks.map((book) => {
                const isSelected = selectedBookId === book.id;
                const status = book.status || 'published';
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => handleSelectBook(book)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#FF5D1E] bg-[#FF5D1E]/10'
                        : 'border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/50 hover:border-[#FF5D1E]/60'
                    }`}
                  >
                    <img
                      src={book.covers[language] || book.covers.en}
                      alt={book.title[language] || book.title.en}
                      className="h-12 w-9 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#331103] dark:text-slate-100">
                        {book.title[language] || book.title.en}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#331103]/65 dark:text-slate-400">
                        <span className="rounded bg-[#331103]/8 dark:bg-slate-700 px-1.5 py-0.5 font-semibold">
                          {getWorkflowStatusLabel(status, language)}
                        </span>
                        {book.hasAudio || book.audioUrl ? (
                          <Headphones className="h-3 w-3 text-[#0D6E66] dark:text-teal-300" />
                        ) : (
                          <BookOpen className="h-3 w-3 text-[#FF5D1E]" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Book Editor */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-6 space-y-6">
            {/* Status + Review Feedback Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#331103]/10 dark:border-slate-700 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#331103]/8 dark:bg-slate-700 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-200">
                  {selectedBookId === 'new'
                    ? isBn
                      ? 'নতুন খসড়া'
                      : 'New Draft'
                    : getWorkflowStatusLabel(draft.status, language)}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    effectiveHasAudio
                      ? 'bg-[#0D6E66]/12 text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-300'
                      : 'bg-[#FF5D1E]/12 text-[#FF5D1E]'
                  }`}
                >
                  {effectiveHasAudio ? (
                    <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {effectiveHasAudio
                      ? isBn
                        ? 'অডিওসহ / Audio Included'
                        : 'Audio Included'
                      : isBn
                        ? 'সচিত্র গল্প / Illustrated Story'
                        : 'Illustrated Story'}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={handlePreviewDraft}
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

            {/* Bilingual Title & Subtitle */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  Title (English)
                </label>
                <input
                  type="text"
                  value={draft.titleEn}
                  onChange={(e) => setDraft((p) => ({ ...p, titleEn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={draft.titleBn}
                  onChange={(e) => setDraft((p) => ({ ...p, titleBn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  Subtitle (English)
                </label>
                <input
                  type="text"
                  value={draft.subtitleEn}
                  onChange={(e) => setDraft((p) => ({ ...p, subtitleEn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  উপ-শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={draft.subtitleBn}
                  onChange={(e) => setDraft((p) => ({ ...p, subtitleBn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
                />
              </div>
            </div>

            {/* Descriptions */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

            {/* Slug, Series, Age Group, Author */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={draft.slug}
                  disabled={selectedBookId !== 'new'}
                  onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-from-title"
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  {isBn ? 'গল্পের সিরিজ' : 'Story Series'}
                </label>
                <select
                  value={draft.seriesId}
                  onChange={(e) => setDraft((p) => ({ ...p, seriesId: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-sm text-[#331103] dark:text-slate-100"
                >
                  <option value="">{isBn ? '— কোন সিরিজ নেই (Standalone) —' : '— None (Standalone) —'}</option>
                  {seriesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name[language] || s.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                  {isBn ? 'বয়স গ্রুপ' : 'Age Group'}
                </label>
                <div className="mt-1 space-y-1.5">
                  <input
                    type="text"
                    value={draft.ageGroup}
                    onChange={(e) => setDraft((p) => ({ ...p, ageGroup: e.target.value }))}
                    placeholder="e.g. 2–4, 3–6, 5–8, none"
                    className="w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                  />
                  <div className="flex flex-wrap gap-1">
                    {['2–4', '3–6', '5–8', '6–10', 'none'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, ageGroup: preset }))}
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          draft.ageGroup === preset
                            ? 'border-[#FF5D1E] bg-[#FF5D1E]/15 text-[#331103] dark:text-[#FF5D1E]'
                            : 'border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#331103]/75 dark:text-slate-300 hover:border-[#FF5D1E]'
                        }`}
                      >
                        {preset === 'none' ? (isBn ? 'প্রযোজ্য নয় (None)' : 'None') : preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Topics Multi-select */}
            <div>
              <span className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                {isBn ? 'গল্পের বিষয়সমূহ' : 'Story Topics'}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {STORY_TOPICS.map((topic) => {
                  const active = draft.topics.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleTopic(topic.id)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#FF5D1E] bg-[#FF5D1E]/15 text-[#331103] dark:text-[#FF5D1E]'
                          : 'border-[#331103]/15 dark:border-slate-600 bg-transparent text-[#331103]/70 dark:text-slate-300'
                      }`}
                    >
                      {resolveTopicLabel(topic.name, language)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pricing & Access (Free vs Paid) */}
            <div className="rounded-2xl border border-[#FF5D1E]/20 bg-[#FFF3EB]/50 dark:bg-amber-950/20 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#331103] dark:text-slate-100">
                  {isBn ? 'মূল্য ও অ্যাক্সেস (Pricing & Access)' : 'Pricing & Access'}
                </span>
                <span className="text-xs font-medium text-[#331103]/70 dark:text-slate-300">
                  {isBn
                    ? 'বইটি ফ্রি নাকি মূল্য নির্ধারণ করা হবে তা নির্বাচন করুন'
                    : 'Select whether book is Free or Paid'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="bookPricingMode"
                      checked={draft.isFree}
                      onChange={() => setDraft((p) => ({ ...p, isFree: true, priceBDT: 0 }))}
                      className="h-4 w-4 text-[#FF5D1E] focus:ring-[#FF5D1E]"
                    />
                    <span className="text-sm font-semibold text-[#331103] dark:text-slate-100">
                      {isBn ? 'ফ্রি (Free - ৳০)' : 'Free (৳0)'}
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer ml-4">
                    <input
                      type="radio"
                      name="bookPricingMode"
                      checked={!draft.isFree}
                      onChange={() => setDraft((p) => ({ ...p, isFree: false, priceBDT: p.priceBDT || 150 }))}
                      className="h-4 w-4 text-[#FF5D1E] focus:ring-[#FF5D1E]"
                    />
                    <span className="text-sm font-semibold text-[#331103] dark:text-slate-100">
                      {isBn ? 'মূল্য নির্ধারণ (Paid)' : 'Paid'}
                    </span>
                  </label>
                </div>

                {!draft.isFree && (
                  <div>
                    <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                      {isBn ? 'মূল্য (BDT ৳)' : 'Price (BDT ৳)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceBDT}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          priceBDT: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="150"
                      className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#331103] dark:text-slate-100"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Cover Uploaders (EN & BN) */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                {
                  key: 'coverEn' as const,
                  label: isBn ? 'ইংরেজি কভার (EN Cover)' : 'English Cover',
                  value: draft.coverEn,
                  refObj: coverEnInputRef,
                  onChangeVal: (val: string) => setDraft((p) => ({ ...p, coverEn: val })),
                },
                {
                  key: 'coverBn' as const,
                  label: isBn ? 'বাংলা কভার (BN Cover)' : 'Bangla Cover',
                  value: draft.coverBn,
                  refObj: coverBnInputRef,
                  onChangeVal: (val: string) => setDraft((p) => ({ ...p, coverBn: val })),
                },
              ].map((cov) => (
                <div
                  key={cov.key}
                  className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/40 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#331103] dark:text-slate-200">
                      {cov.label}
                    </span>
                    <input
                      ref={cov.refObj}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        void handleImageUpload(cov.key, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => cov.refObj.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1 text-[11px] font-semibold text-white dark:text-[#331103]"
                    >
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      <span>{isBn ? 'আপলোড' : 'Upload'}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg border border-[#331103]/10 bg-white">
                      <img
                        src={cov.value}
                        alt={cov.label}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <input
                      type="text"
                      value={cov.value}
                      onChange={(e) => cov.onChangeVal(e.target.value)}
                      className="flex-1 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Bangla & English MP3 Audio Narration */}
            <div className="rounded-2xl border border-[#0D6E66]/20 bg-[#E3F5F3]/50 dark:bg-teal-950/25 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#331103] dark:text-slate-100">
                    {isBn
                      ? 'ঐচ্ছিক বাংলা ও ইংরেজি অডিও ফাইল (MP3 / WAV / OGG)'
                      : 'Optional Bangla & English Audio Narration (MP3 / WAV / OGG)'}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#331103]/70 dark:text-slate-300">
                  {effectiveHasAudio
                    ? isBn
                      ? 'ট্যাগ: অডিওসহ / Audio Included'
                      : 'Tag: Audio Included'
                    : isBn
                      ? 'অডিও না দিলে স্বয়ংক্রিয়ভাবে "সচিত্র গল্প / Illustrated Story" ট্যাগ হবে'
                      : 'Auto-tagged "সচিত্র গল্প / Illustrated Story" when no audio is added'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  {
                    lang: 'bn' as const,
                    title: isBn ? 'বাংলা অডিও (Bangla MP3)' : 'Bangla Audio (MP3)',
                    value: draft.audioUrlBn,
                    refObj: audioBnInputRef,
                    onChangeVal: (val: string) =>
                      setDraft((p) => ({
                        ...p,
                        audioUrlBn: val,
                        hasAudio: Boolean(val.trim() || p.audioUrlEn.trim() || p.audioUrl.trim()),
                      })),
                  },
                  {
                    lang: 'en' as const,
                    title: isBn ? 'ইংরেজি অডিও (English MP3)' : 'English Audio (MP3)',
                    value: draft.audioUrlEn,
                    refObj: audioEnInputRef,
                    onChangeVal: (val: string) =>
                      setDraft((p) => ({
                        ...p,
                        audioUrlEn: val,
                        audioUrl: val,
                        hasAudio: Boolean(val.trim() || p.audioUrlBn.trim()),
                      })),
                  },
                ].map((aud) => (
                  <div
                    key={aud.lang}
                    className="rounded-xl border border-[#0D6E66]/20 bg-white/85 dark:bg-slate-900/60 p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#331103] dark:text-slate-100">
                        {aud.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={aud.refObj}
                          type="file"
                          accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,.mp3,.wav,.ogg"
                          className="hidden"
                          onChange={(e) => {
                            void handleAudioUpload(aud.lang, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => aud.refObj.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D6E66] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {busyAction === `upload-audio-${aud.lang}`
                              ? isBn
                                ? 'আপলোড হচ্ছে...'
                                : 'Uploading...'
                              : isBn
                                ? 'MP3 আপলোড'
                                : 'Upload MP3'}
                          </span>
                        </button>
                        {aud.value.trim() && (
                          <button
                            type="button"
                            onClick={() => handleRemoveAudio(aud.lang)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-300 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>{isBn ? 'সরান' : 'Remove'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={aud.value}
                      onChange={(e) => aud.onChangeVal(e.target.value)}
                      placeholder="/api/media/audio/... or https://..."
                      className="w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />

                    {aud.value.trim() && (
                      <audio controls src={aud.value} className="h-8 w-full" />
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={draft.audioDurationEn}
                  onChange={(e) => setDraft((p) => ({ ...p, audioDurationEn: e.target.value }))}
                  placeholder="Audio duration EN (e.g. 3 min read-aloud)"
                  className="rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
                />
                <input
                  type="text"
                  value={draft.audioDurationBn}
                  onChange={(e) => setDraft((p) => ({ ...p, audioDurationBn: e.target.value }))}
                  placeholder="অডিওর সময়কাল বাংলা (যেমন: ৩ মিনিটের অডিও)"
                  className="rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bangla text-[#331103] dark:text-slate-100"
                />
              </div>
            </div>

            {/* Separate Bangla & English Story PDF Uploaders + Sequential 1500x1014 Page Detection */}
            <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
                    <FileText className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
                    <span>
                      {isBn
                        ? 'গল্পের PDF আপলোড ও স্বয়ংক্রিয় পৃষ্ঠা শনাক্তকরণ (১৫০০×১০১৪)'
                        : 'Bangla & English Story PDFs (Auto Page Detection · 1500×1014)'}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-xs text-[#331103]/65 dark:text-slate-400">
                    {isBn
                      ? 'প্রতিটি PDF থেকে পৃষ্ঠা ১, ২, ৩... ক্রম অনুযায়ী স্বয়ংক্রিয়ভাবে শনাক্ত ও রেন্ডার করা হবে।'
                      : 'Each uploaded PDF automatically detects total pages and renders pages sequentially (Page 1, Page 2, Page 3...) inside a 1500×1014 canvas.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {[
                  {
                    lang: 'bn' as const,
                    label: isBn ? 'বাংলা গল্পের PDF (Bangla Story PDF)' : 'Bangla Story PDF',
                    url: draft.pdfUrlBn,
                    pageCount: draft.pdfPageCountBn,
                    previewPage: previewPdfPageBn,
                    setPreviewPage: setPreviewPdfPageBn,
                    refObj: pdfBnInputRef,
                    onUrlChange: (val: string) =>
                      setDraft((p) => ({
                        ...p,
                        pdfUrlBn: val,
                        ...(val.trim() ? {} : { pdfPageCountBn: 0 }),
                      })),
                    onDetectedCount: (n: number) =>
                      setDraft((p) => (p.pdfPageCountBn === n ? p : { ...p, pdfPageCountBn: n })),
                  },
                  {
                    lang: 'en' as const,
                    label: isBn ? 'ইংরেজি গল্পের PDF (English Story PDF)' : 'English Story PDF',
                    url: draft.pdfUrlEn,
                    pageCount: draft.pdfPageCountEn,
                    previewPage: previewPdfPageEn,
                    setPreviewPage: setPreviewPdfPageEn,
                    refObj: pdfEnInputRef,
                    onUrlChange: (val: string) =>
                      setDraft((p) => ({
                        ...p,
                        pdfUrlEn: val,
                        ...(val.trim() ? {} : { pdfPageCountEn: 0 }),
                      })),
                    onDetectedCount: (n: number) =>
                      setDraft((p) => (p.pdfPageCountEn === n ? p : { ...p, pdfPageCountEn: n })),
                  },
                ].map((pdfSlot) => {
                  const totalPagesForSlot = Math.max(0, pdfSlot.pageCount);
                  const safePreviewPage =
                    totalPagesForSlot > 0
                      ? Math.min(pdfSlot.previewPage, totalPagesForSlot)
                      : 1;

                  return (
                    <div
                      key={pdfSlot.lang}
                      className="rounded-xl border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#331103] dark:text-slate-100">
                            {pdfSlot.label}
                          </span>
                          {totalPagesForSlot > 0 && (
                            <span className="rounded-full bg-[#0D6E66]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-300 tabular-nums">
                              {isBn
                                ? `${formatNum(totalPagesForSlot, 'bn')} পৃষ্ঠা`
                                : `${totalPagesForSlot} pages`}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            ref={pdfSlot.refObj}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              void handlePdfUpload(pdfSlot.lang, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => pdfSlot.refObj.current?.click()}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-3.5 py-1.5 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {busyAction === `upload-pdf-${pdfSlot.lang}`
                                ? isBn
                                  ? 'প্রসেস হচ্ছে...'
                                  : 'Processing...'
                                : isBn
                                  ? 'PDF আপলোড'
                                  : 'Upload PDF'}
                            </span>
                          </button>

                          {pdfSlot.url.trim() && (
                            <button
                              type="button"
                              onClick={() => handleRemovePdf(pdfSlot.lang)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-red-600"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>{isBn ? 'সরান' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={pdfSlot.url}
                          onChange={(e) => pdfSlot.onUrlChange(e.target.value)}
                          placeholder="/api/media/pdf/... or https://..."
                          className="flex-1 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                        />
                        {pdfSlot.url.trim() && (
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void handleDetectPdfUrlPages(pdfSlot.lang, pdfSlot.url)}
                            title={isBn ? 'পৃষ্ঠা সংখ্যা যাচাই করুন' : 'Detect page count'}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>{isBn ? 'যাচাই' : 'Detect'}</span>
                          </button>
                        )}
                      </div>

                      {pdfSlot.url.trim() ? (
                        <div className="space-y-2.5">
                          <div className="aspect-[1500/1014] w-full overflow-hidden rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-white">
                            <PdfPageCanvas
                              pdfUrl={pdfSlot.url.trim()}
                              pageNumber={safePreviewPage}
                              title={pdfSlot.label}
                              onDocumentLoaded={pdfSlot.onDetectedCount}
                            />
                          </div>

                          {totalPagesForSlot > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              {Array.from({ length: totalPagesForSlot }, (_, idx) => {
                                const pageNum = idx + 1;
                                const active = pageNum === safePreviewPage;
                                return (
                                  <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => pdfSlot.setPreviewPage(pageNum)}
                                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums transition-colors ${
                                      active
                                        ? 'bg-[#FF5D1E] text-[#331103]'
                                        : 'border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 text-[#331103]/75 dark:text-slate-300'
                                    }`}
                                  >
                                    {isBn ? `পৃ. ${formatNum(pageNum, 'bn')}` : `P${pageNum}`}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex aspect-[1500/1014] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900/50 p-4 text-center">
                          <FileText
                            className="h-7 w-7 text-[#331103]/35 dark:text-slate-500"
                            aria-hidden="true"
                          />
                          <p className="mt-2 text-xs font-medium text-[#331103]/65 dark:text-slate-400">
                            {isBn
                              ? 'এখনো কোনো PDF আপলোড করা হয়নি। একটি .pdf ফাইল নির্বাচন করুন।'
                              : 'No PDF uploaded yet. Select a .pdf file to detect all pages automatically.'}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reserved Commerce Metadata Structure (disabled/hidden in free mode) */}
            {ENABLE_ADMIN_COMMERCE_FIELDS &&
              hasAnyAdminPermission(effectiveRoles, 'commerce:configure') && (
                <fieldset
                  disabled
                  className="grid grid-cols-1 gap-4 rounded-2xl border border-[#331103]/12 dark:border-slate-700 p-4 opacity-70"
                >
                  <legend className="px-2 text-xs font-semibold">
                    {isBn ? 'ভবিষ্যৎ ই-কমার্স তথ্য' : 'Reserved Commerce Fields'}
                  </legend>
                </fieldset>
              )}

            {/* Workflow Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#331103]/10 dark:border-slate-700 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {canDeleteSelected && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleDeleteBook()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'মুছে ফেলুন' : 'Delete'}</span>
                  </button>
                )}
                {canRequestDelete && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleRequestDeleteBook()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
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
                  onClick={() => void handleSaveBook('draft')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'খসড়া সেভ করুন' : 'Save Draft'}</span>
                </button>

                {!canPublish ? (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleSaveBook('pending_review')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-5 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'রিভিউর জন্য পাঠান' : 'Submit for Review'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleSaveBook('published')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0D6E66] px-5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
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

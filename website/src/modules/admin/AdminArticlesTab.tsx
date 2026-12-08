import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { broadcastCmsUpdate } from '../../context/ContentContext';
import {
  ArticleCategory,
  BlogArticleSection,
  BlogFaqItem,
  BlogPost,
  Book,
  ContentWorkflowStatus,
  Language,
} from '../../types/book';
import { PreviewTarget } from './AdminLivePreviewModal';
import { adminFetch, uploadAdminCmsImage } from './api';
import { slugifyText } from './bookEditorSchema';
import { AdminRole, getWorkflowStatusLabel, hasAnyAdminPermission } from './rbac';

interface AdminArticlesTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  effectiveRoles: AdminRole[];
  currentUserEmail?: string;
  articles: BlogPost[];
  categories: ArticleCategory[];
  books: Book[];
  onArticlesUpdated: (nextArticles: BlogPost[]) => void;
  onPreview: (target: PreviewTarget) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

interface ArticleDraft {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  excerptEn: string;
  excerptBn: string;
  contentEn: string;
  contentBn: string;
  categoryId: string;
  authorEn: string;
  authorBn: string;
  readTimeEn: string;
  readTimeBn: string;
  publishedDateEn: string;
  publishedDateBn: string;
  image: string;
  summaryEn: string[];
  summaryBn: string[];
  sections: BlogArticleSection[];
  faqs: BlogFaqItem[];
  recommendedBookSlugs: string[];
  status: ContentWorkflowStatus;
  reviewNote: string | null;
}

function createArticleDraft(
  post?: BlogPost | null,
  categories: ArticleCategory[] = []
): ArticleDraft {
  if (!post) {
    return {
      id: `post-${Date.now()}`,
      slug: '',
      titleEn: '',
      titleBn: '',
      excerptEn: '',
      excerptBn: '',
      contentEn: '',
      contentBn: '',
      categoryId: categories[0]?.id || 'bedtime-habits',
      authorEn: 'Zippy Editorial Desk',
      authorBn: 'জিপি সম্পাদকীয় দল',
      readTimeEn: '4 min read',
      readTimeBn: '৪ মিনিট পাঠ',
      publishedDateEn: 'Nov 2026',
      publishedDateBn: 'নভেম্বর, ২০২৬',
      image: '',
      summaryEn: [''],
      summaryBn: [''],
      sections: [
        {
          heading: { en: '', bn: '' },
          paragraphs: [{ en: '', bn: '' }],
        },
      ],
      faqs: [{ question: { en: '', bn: '' }, answer: { en: '', bn: '' } }],
      recommendedBookSlugs: [],
      status: 'draft',
      reviewNote: null,
    };
  }

  return {
    id: post.id,
    slug: post.slug,
    titleEn: post.title.en,
    titleBn: post.title.bn,
    excerptEn: post.excerpt.en,
    excerptBn: post.excerpt.bn,
    contentEn: post.content.en,
    contentBn: post.content.bn,
    categoryId: post.categoryId || categories[0]?.id || 'bedtime-habits',
    authorEn: post.author.en,
    authorBn: post.author.bn,
    readTimeEn: post.readTime.en,
    readTimeBn: post.readTime.bn,
    publishedDateEn: post.publishedDate.en,
    publishedDateBn: post.publishedDate.bn,
    image: post.image || '',
    summaryEn: post.summary90s?.en?.length ? [...post.summary90s.en] : [''],
    summaryBn: post.summary90s?.bn?.length ? [...post.summary90s.bn] : [''],
    sections:
      post.sections && post.sections.length > 0
        ? post.sections.map((s) => ({
            heading: { ...s.heading },
            paragraphs: s.paragraphs.map((p) => ({ ...p })),
          }))
        : [{ heading: { en: '', bn: '' }, paragraphs: [{ en: '', bn: '' }] }],
    faqs:
      post.faqs && post.faqs.length > 0
        ? post.faqs.map((f) => ({ question: { ...f.question }, answer: { ...f.answer } }))
        : [{ question: { en: '', bn: '' }, answer: { en: '', bn: '' } }],
    recommendedBookSlugs: [...(post.recommendedBookSlugs || [])],
    status: post.status || 'published',
    reviewNote: post.reviewNote ?? null,
  };
}

export function AdminArticlesTab({
  language,
  token,
  previewRole,
  effectiveRoles,
  currentUserEmail,
  articles,
  categories,
  books,
  onArticlesUpdated,
  onPreview,
  onFeedback,
  onUnauthorized,
}: AdminArticlesTabProps) {
  const isBn = language === 'bn';
  const canPublish = hasAnyAdminPermission(effectiveRoles, 'articles:publish');

  const [selectedId, setSelectedId] = useState<string | 'new'>(articles[0]?.id || 'new');
  const [draft, setDraft] = useState<ArticleDraft>(() =>
    createArticleDraft(articles[0] || null, categories)
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const selectedArticle =
    selectedId === 'new' ? null : articles.find((a) => a.id === selectedId) || null;

  useEffect(() => {
    if (selectedId !== 'new' && !articles.some((a) => a.id === selectedId)) {
      if (articles[0]) {
        setSelectedId(articles[0].id);
        setDraft(createArticleDraft(articles[0], categories));
      } else {
        setSelectedId('new');
        setDraft(createArticleDraft(null, categories));
      }
    }
  }, [articles, selectedId, categories]);

  const handleSelectArticle = (post: BlogPost) => {
    setSelectedId(post.id);
    setDraft(createArticleDraft(post, categories));
  };

  const handleNewArticle = () => {
    setSelectedId('new');
    setDraft(createArticleDraft(null, categories));
  };

  const handleUploadImage = async (file?: File) => {
    if (!file) return;
    setBusyAction('upload-cover');
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      setDraft((p) => ({ ...p, image: url }));
      onFeedback('success', isBn ? 'আর্টিকেল কভার আপলোড হয়েছে।' : 'Article image uploaded.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleRecommendedBook = (slug: string) => {
    setDraft((prev) => {
      const exists = prev.recommendedBookSlugs.includes(slug);
      return {
        ...prev,
        recommendedBookSlugs: exists
          ? prev.recommendedBookSlugs.filter((s) => s !== slug)
          : [...prev.recommendedBookSlugs, slug],
      };
    });
  };

  const buildPayload = (intendedStatus: ContentWorkflowStatus) => {
    const cleanSections = draft.sections
      .filter((s) => s.heading.en.trim() || s.heading.bn.trim())
      .map((s) => ({
        heading: { en: s.heading.en.trim(), bn: s.heading.bn.trim() },
        paragraphs: s.paragraphs
          .map((p) => ({ en: p.en.trim(), bn: p.bn.trim() }))
          .filter((p) => p.en || p.bn),
      }));

    const cleanFaqs = draft.faqs
      .filter((f) => f.question.en.trim() || f.question.bn.trim())
      .map((f) => ({
        question: { en: f.question.en.trim(), bn: f.question.bn.trim() },
        answer: { en: f.answer.en.trim(), bn: f.answer.bn.trim() },
      }));

    return {
      id: selectedId === 'new' ? draft.id : selectedId,
      slug: draft.slug.trim() || slugifyText(draft.titleEn || draft.titleBn, 'article'),
      title: { en: draft.titleEn.trim(), bn: draft.titleBn.trim() },
      excerpt: { en: draft.excerptEn.trim(), bn: draft.excerptBn.trim() },
      content: {
        en:
          draft.contentEn.trim() ||
          cleanSections.map((s) => s.paragraphs.map((p) => p.en).join('\n')).join('\n\n'),
        bn:
          draft.contentBn.trim() ||
          cleanSections.map((s) => s.paragraphs.map((p) => p.bn).join('\n')).join('\n\n'),
      },
      categoryId: draft.categoryId,
      author: { en: draft.authorEn.trim(), bn: draft.authorBn.trim() },
      readTime: { en: draft.readTimeEn.trim(), bn: draft.readTimeBn.trim() },
      publishedDate: { en: draft.publishedDateEn.trim(), bn: draft.publishedDateBn.trim() },
      image: draft.image.trim(),
      summary90s: {
        en: draft.summaryEn.map((s) => s.trim()).filter(Boolean),
        bn: draft.summaryBn.map((s) => s.trim()).filter(Boolean),
      },
      sections: cleanSections,
      faqs: cleanFaqs,
      recommendedBookSlugs: draft.recommendedBookSlugs,
      intendedStatus,
    };
  };

  const handleSave = async (intendedStatus: ContentWorkflowStatus) => {
    if (!draft.titleEn.trim() && !draft.titleBn.trim()) {
      onFeedback(
        'error',
        isBn ? 'ইংরেজি বা বাংলায় আর্টিকেলের শিরোনাম দিন।' : 'Article title (EN or BN) is required.'
      );
      return;
    }

    setBusyAction(`save-${intendedStatus}`);
    try {
      const data = await adminFetch<{ article: BlogPost; articles: BlogPost[] }>(
        '/api/admin/cms/articles',
        {
          method: 'POST',
          token,
          previewRole,
          onUnauthorized,
          body: JSON.stringify(buildPayload(intendedStatus)),
        }
      );
      onArticlesUpdated(data.articles);
      setSelectedId(data.article.id);
      setDraft(createArticleDraft(data.article, categories));
      broadcastCmsUpdate();
      onFeedback(
        'success',
        intendedStatus === 'published'
          ? isBn
            ? 'আর্টিকেল প্রকাশিত হয়েছে!'
            : 'Article published live!'
          : intendedStatus === 'pending_review'
            ? isBn
              ? 'রিভিউর জন্য পাঠানো হয়েছে।'
              : 'Submitted for Super Admin review.'
            : isBn
              ? 'খসড়া সেভ হয়েছে।'
              : 'Article saved as draft.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedArticle) return;
    setBusyAction('delete');
    try {
      const data = await adminFetch<{ articles: BlogPost[] }>(
        `/api/admin/cms/articles/${encodeURIComponent(selectedArticle.id)}`,
        {
          method: 'DELETE',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onArticlesUpdated(data.articles);
      broadcastCmsUpdate();
      if (data.articles[0]) handleSelectArticle(data.articles[0]);
      else handleNewArticle();
      onFeedback('success', isBn ? 'আর্টিকেল মুছে ফেলা হয়েছে।' : 'Article deleted.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestDelete = async () => {
    if (!selectedArticle) return;
    setBusyAction('request-delete');
    try {
      const data = await adminFetch<{ article: BlogPost; articles: BlogPost[] }>(
        `/api/admin/cms/articles/${encodeURIComponent(selectedArticle.id)}/request-delete`,
        {
          method: 'POST',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onArticlesUpdated(data.articles);
      setDraft(createArticleDraft(data.article, categories));
      broadcastCmsUpdate();
      onFeedback(
        'success',
        isBn ? 'মুছে ফেলার অনুরোধ পাঠানো হয়েছে।' : 'Delete request submitted to Super Admin.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const isDraftLike =
    selectedArticle &&
    (selectedArticle.status === 'draft' || selectedArticle.status === 'changes_requested');
  const isOwner =
    !selectedArticle?.createdByEmail ||
    selectedArticle.createdByEmail.toLowerCase() === (currentUserEmail || '').toLowerCase();
  const canDelete = Boolean(selectedArticle) && (canPublish || (isDraftLike && isOwner));
  const canRequestDelete =
    Boolean(selectedArticle) &&
    !canPublish &&
    (selectedArticle?.status || 'published') === 'published';

  const activeCategory =
    categories.find((c) => c.id === draft.categoryId) || categories[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'অভিভাবক ব্লগ ও আর্টিকেল স্টুডিও' : 'Bilingual Articles Studio'}
          </h2>
          <p className="mt-0.5 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? '৯০ সেকেন্ডে সারকথা, অধ্যায়, FAQ এবং সংযুক্ত গল্পের বইসহ পূর্ণাঙ্গ আর্টিকেল লিখুন।'
              : 'Write bilingual parenting guides with 90-Second Summaries, FAQs, and linked storybooks.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewArticle}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-4 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? 'নতুন আর্টিকেল' : 'New Article'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        {/* Articles List */}
        <div className="space-y-2 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4 h-fit">
          {articles.map((post) => {
            const isSelected = selectedId === post.id;
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => handleSelectArticle(post)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#FF5D1E] bg-[#FF5D1E]/10'
                    : 'border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/50 hover:border-[#FF5D1E]/60'
                }`}
              >
                {post.image && (
                  <img
                    src={post.image}
                    alt={post.title[language] || post.title.en}
                    className="h-11 w-14 shrink-0 rounded-lg object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#331103] dark:text-slate-100">
                    {post.title[language] || post.title.en}
                  </p>
                  <span className="mt-0.5 inline-block rounded bg-[#331103]/8 dark:bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold text-[#331103]/70 dark:text-slate-300">
                    {getWorkflowStatusLabel(post.status, language)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Article Editor */}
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
              onClick={() => {
                const payload = buildPayload(draft.status);
                onPreview({
                  kind: 'article',
                  data: {
                    ...payload,
                    category: activeCategory?.name || { en: 'Reading', bn: 'পাঠাভ্যাস' },
                    status: draft.status,
                  } as BlogPost,
                });
              }}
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

          {/* Titles & Excerpts */}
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
                Excerpt / Intro (English)
              </label>
              <textarea
                rows={2}
                value={draft.excerptEn}
                onChange={(e) => setDraft((p) => ({ ...p, excerptEn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                সংক্ষিপ্ত ভূমিকা (বাংলা)
              </label>
              <textarea
                rows={2}
                value={draft.excerptBn}
                onChange={(e) => setDraft((p) => ({ ...p, excerptBn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
              />
            </div>
          </div>

          {/* Metadata & Image */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                {isBn ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                value={draft.categoryId}
                onChange={(e) => setDraft((p) => ({ ...p, categoryId: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-sm text-[#331103] dark:text-slate-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[language] || c.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                Read Time (EN)
              </label>
              <input
                type="text"
                value={draft.readTimeEn}
                onChange={(e) => setDraft((p) => ({ ...p, readTimeEn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-sm text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                পাঠের সময় (বাংলা)
              </label>
              <input
                type="text"
                value={draft.readTimeBn}
                onChange={(e) => setDraft((p) => ({ ...p, readTimeBn: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
                Slug
              </label>
              <input
                type="text"
                disabled={selectedId !== 'new'}
                value={draft.slug}
                onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated"
                className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-sm text-[#331103] dark:text-slate-100 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Cover Uploader */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/50 dark:bg-slate-900/40 p-3.5">
            <img
              src={draft.image}
              alt="Article cover"
              className="h-14 w-20 shrink-0 rounded-lg object-cover bg-white"
            />
            <input
              type="text"
              value={draft.image}
              onChange={(e) => setDraft((p) => ({ ...p, image: e.target.value }))}
              className="flex-1 rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
            />
            <input
              ref={coverInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#331103]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'কভার আপলোড' : 'Upload Cover'}</span>
            </button>
          </div>

          {/* 90-Second Summary Builder */}
          <div className="rounded-2xl border border-[#0D6E66]/20 bg-[#E3F5F3]/50 dark:bg-teal-950/25 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0D6E66] dark:text-teal-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? '৯০ সেকেন্ডে সারকথা (বুলেট পয়েন্ট)' : '90-Second Summary Bullets'}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    summaryEn: [...p.summaryEn, ''],
                    summaryBn: [...p.summaryBn, ''],
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D6E66] px-3 py-1 text-xs font-semibold text-white"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{isBn ? 'পয়েন্ট যোগ করুন' : 'Add Point'}</span>
              </button>
            </div>

            <div className="space-y-2">
              {draft.summaryEn.map((pointEn, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_auto]">
                  <input
                    type="text"
                    value={pointEn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        summaryEn: p.summaryEn.map((v, i) => (i === idx ? e.target.value : v)),
                      }))
                    }
                    placeholder={`Summary point ${idx + 1} (EN)`}
                    className="rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={draft.summaryBn[idx] || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        summaryBn: p.summaryBn.map((v, i) => (i === idx ? e.target.value : v)),
                      }))
                    }
                    placeholder={`সারকথা পয়েন্ট ${idx + 1} (বাংলা)`}
                    className="rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                  />
                  {draft.summaryEn.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          summaryEn: p.summaryEn.filter((_, i) => i !== idx),
                          summaryBn: p.summaryBn.filter((_, i) => i !== idx),
                        }))
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600"
                      aria-label="Remove summary point"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Body Sections Builder */}
          <div className="space-y-3 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/40 dark:bg-slate-900/30 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#331103] dark:text-slate-100">
                {isBn ? 'মূল অধ্যায়সমূহ (Body Sections)' : 'Article Body Sections'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    sections: [
                      ...p.sections,
                      { heading: { en: '', bn: '' }, paragraphs: [{ en: '', bn: '' }] },
                    ],
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1 text-xs font-semibold text-white dark:text-[#331103]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{isBn ? 'অধ্যায় যোগ' : 'Add Section'}</span>
              </button>
            </div>

            {draft.sections.map((sec, sIdx) => (
              <div
                key={sIdx}
                className="space-y-2.5 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#FF5D1E]">
                    {isBn ? `অধ্যায় ${sIdx + 1}` : `Section ${sIdx + 1}`}
                  </span>
                  {draft.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          sections: p.sections.filter((_, i) => i !== sIdx),
                        }))
                      }
                      className="text-xs font-semibold text-red-600 cursor-pointer"
                    >
                      {isBn ? 'মুছুন' : 'Remove'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <input
                    type="text"
                    value={sec.heading.en}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        sections: p.sections.map((item, i) =>
                          i === sIdx
                            ? { ...item, heading: { ...item.heading, en: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="Section Heading (English)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={sec.heading.bn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        sections: p.sections.map((item, i) =>
                          i === sIdx
                            ? { ...item, heading: { ...item.heading, bn: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="অধ্যায়ের শিরোনাম (বাংলা)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <textarea
                    rows={3}
                    value={sec.paragraphs[0]?.en || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        sections: p.sections.map((item, i) =>
                          i === sIdx
                            ? {
                                ...item,
                                paragraphs: [
                                  {
                                    en: e.target.value,
                                    bn: item.paragraphs[0]?.bn || '',
                                  },
                                ],
                              }
                            : item
                        ),
                      }))
                    }
                    placeholder="Paragraph content (English)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                  />
                  <textarea
                    rows={3}
                    value={sec.paragraphs[0]?.bn || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        sections: p.sections.map((item, i) =>
                          i === sIdx
                            ? {
                                ...item,
                                paragraphs: [
                                  {
                                    en: item.paragraphs[0]?.en || '',
                                    bn: e.target.value,
                                  },
                                ],
                              }
                            : item
                        ),
                      }))
                    }
                    placeholder="অধ্যায়ের বিস্তারিত লেখা (বাংলা)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* FAQ Builder */}
          <div className="space-y-3 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/40 dark:bg-slate-900/30 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#331103] dark:text-slate-100">
                {isBn ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'FAQ Accordion Builder'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    faqs: [...p.faqs, { question: { en: '', bn: '' }, answer: { en: '', bn: '' } }],
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1 text-xs font-semibold text-white dark:text-[#331103]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{isBn ? 'FAQ যোগ' : 'Add FAQ'}</span>
              </button>
            </div>

            {draft.faqs.map((faq, fIdx) => (
              <div
                key={fIdx}
                className="space-y-2 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-800 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0D6E66] dark:text-teal-300">
                    FAQ #{fIdx + 1}
                  </span>
                  {draft.faqs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          faqs: p.faqs.filter((_, i) => i !== fIdx),
                        }))
                      }
                      className="text-xs font-semibold text-red-600 cursor-pointer"
                    >
                      {isBn ? 'মুছুন' : 'Remove'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <input
                    type="text"
                    value={faq.question.en}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        faqs: p.faqs.map((item, i) =>
                          i === fIdx
                            ? { ...item, question: { ...item.question, en: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="Question (English)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={faq.question.bn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        faqs: p.faqs.map((item, i) =>
                          i === fIdx
                            ? { ...item, question: { ...item.question, bn: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="প্রশ্ন (বাংলা)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer.en}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        faqs: p.faqs.map((item, i) =>
                          i === fIdx
                            ? { ...item, answer: { ...item.answer, en: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="Answer (English)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer.bn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        faqs: p.faqs.map((item, i) =>
                          i === fIdx
                            ? { ...item, answer: { ...item.answer, bn: e.target.value } }
                            : item
                        ),
                      }))
                    }
                    placeholder="উত্তর (বাংলা)"
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/50 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Linked Recommended Storybooks */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#331103]/80 dark:text-slate-300">
              {isBn ? 'সংযুক্ত প্রস্তাবিত গল্পের বই' : 'Linked Recommended Storybooks'}
            </span>
            <div className="flex flex-wrap gap-2">
              {books.map((book) => {
                const checked = draft.recommendedBookSlugs.includes(book.slug);
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => toggleRecommendedBook(book.slug)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      checked
                        ? 'border-[#0D6E66] bg-[#0D6E66]/12 text-[#0D6E66] dark:text-teal-300'
                        : 'border-[#331103]/15 dark:border-slate-600 text-[#331103]/70 dark:text-slate-300'
                    }`}
                  >
                    {book.title[language] || book.title.en}
                  </button>
                );
              })}
            </div>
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

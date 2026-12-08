import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  MessageSquareWarning,
  Trash2,
  XCircle,
} from 'lucide-react';
import { broadcastCmsUpdate, useContent } from '../../context/ContentContext';
import { BlogPost, Book, ContentWorkflowStatus, Language, Series } from '../../types/book';
import { SiteConfig } from '../../types/siteConfig';
import { PreviewTarget } from './AdminLivePreviewModal';
import { adminFetch } from './api';
import { AdminRole, getWorkflowStatusLabel } from './rbac';

interface AdminReviewQueueTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  books: Book[];
  series: Series[];
  articles: BlogPost[];
  siteConfigDraft?: SiteConfig | null;
  onSyncCms: (data: {
    books: Book[];
    series: Series[];
    articles: BlogPost[];
    siteConfig?: SiteConfig;
    siteConfigDraft?: SiteConfig | null;
  }) => void;
  onPreview: (target: PreviewTarget) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

type QueueKind = 'book' | 'series' | 'article' | 'site';
type FilterMode = 'actionable' | 'all';

interface QueueRow {
  kind: QueueKind;
  id: string;
  title: string;
  subtitle: string;
  status: ContentWorkflowStatus;
  reviewNote?: string | null;
  authorLabel: string;
  updatedAt?: string;
  item: Book | Series | BlogPost | SiteConfig;
}

export function AdminReviewQueueTab({
  language,
  token,
  previewRole,
  books,
  series,
  articles,
  siteConfigDraft,
  onSyncCms,
  onPreview,
  onFeedback,
  onUnauthorized,
}: AdminReviewQueueTabProps) {
  const isBn = language === 'bn';
  const { applyPublishedSiteConfig } = useContent();
  const [filterMode, setFilterMode] = useState<FilterMode>('actionable');
  const [noteOpenKey, setNoteOpenKey] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const allQueueRows: QueueRow[] = [
    ...(siteConfigDraft &&
    siteConfigDraft.status &&
    siteConfigDraft.status !== 'published' &&
    siteConfigDraft.status !== 'draft'
      ? [
          {
            kind: 'site' as const,
            id: siteConfigDraft.id || 'site-config',
            title: isBn
              ? 'সাইট ব্র্যান্ডিং, নেভিগেশন ও থিম আপডেট'
              : 'Site Branding, Navigation & Theme Update',
            subtitle: `${siteConfigDraft.branding.siteName[language] || siteConfigDraft.branding.siteName.en} · ${siteConfigDraft.theme.typography.enDisplayFont} / ${siteConfigDraft.theme.typography.bnFont}`,
            status: siteConfigDraft.status,
            reviewNote: siteConfigDraft.reviewNote,
            authorLabel:
              siteConfigDraft.createdByName ||
              siteConfigDraft.createdByEmail ||
              'Site & Theme Manager',
            updatedAt: siteConfigDraft.updatedAt,
            item: siteConfigDraft,
          },
        ]
      : []),
    ...books
      .filter((b) => b.status && b.status !== 'published' && b.status !== 'draft')
      .map((b) => ({
        kind: 'book' as const,
        id: b.id,
        title: b.title[language] || b.title.en || b.slug,
        subtitle: b.subtitle[language] || b.subtitle.en || '',
        status: b.status || 'pending_review',
        reviewNote: b.reviewNote,
        authorLabel: b.createdByName || b.createdByEmail || b.author[language] || b.author.en,
        updatedAt: b.updatedAt,
        item: b,
      })),
    ...series
      .filter((s) => s.status && s.status !== 'published' && s.status !== 'draft')
      .map((s) => ({
        kind: 'series' as const,
        id: s.id,
        title: s.name[language] || s.name.en || s.slug,
        subtitle: s.description[language] || s.description.en || '',
        status: s.status || 'pending_review',
        reviewNote: s.reviewNote,
        authorLabel: s.createdByName || s.createdByEmail || 'Series Manager',
        updatedAt: s.updatedAt,
        item: s,
      })),
    ...articles
      .filter((a) => a.status && a.status !== 'published' && a.status !== 'draft')
      .map((a) => ({
        kind: 'article' as const,
        id: a.id,
        title: a.title[language] || a.title.en || a.slug,
        subtitle: a.excerpt[language] || a.excerpt.en || '',
        status: a.status || 'pending_review',
        reviewNote: a.reviewNote,
        authorLabel: a.createdByName || a.createdByEmail || a.author[language] || a.author.en,
        updatedAt: a.updatedAt,
        item: a,
      })),
  ];

  const rows =
    filterMode === 'actionable'
      ? allQueueRows.filter(
          (r) => r.status === 'pending_review' || r.status === 'delete_requested'
        )
      : allQueueRows;

  const handleReviewAction = async (
    row: QueueRow,
    action: 'approve_publish' | 'request_changes' | 'approve_delete' | 'reject_delete',
    reviewNote?: string
  ) => {
    const key = `${row.kind}:${row.id}`;
    if (action === 'request_changes' && !reviewNote?.trim()) {
      onFeedback(
        'error',
        isBn
          ? 'সংশোধনের কারণ উল্লেখ করে একটি রিভিউ নোট লিখুন।'
          : 'Please write a review note explaining what changes are needed.'
      );
      return;
    }

    setBusyKey(key);
    try {
      const data = await adminFetch<{
        books: Book[];
        series: Series[];
        articles: BlogPost[];
        siteConfig?: SiteConfig;
        siteConfigDraft?: SiteConfig | null;
      }>(`/api/admin/review/${row.kind}/${encodeURIComponent(row.id)}`, {
        method: 'POST',
        token,
        previewRole,
        onUnauthorized,
        body: JSON.stringify({
          action,
          ...(reviewNote?.trim() ? { reviewNote: reviewNote.trim() } : {}),
        }),
      });
      if (data.siteConfig) {
        applyPublishedSiteConfig(data.siteConfig);
      }
      onSyncCms(data);
      broadcastCmsUpdate();
      setNoteOpenKey(null);
      setNoteText('');

      const msgMap: Record<typeof action, string> = {
        approve_publish: isBn ? 'অনুমোদিত ও প্রকাশিত হয়েছে।' : 'Approved and published live.',
        request_changes: isBn
          ? 'সংশোধন নোটসহ ফেরত পাঠানো হয়েছে।'
          : 'Sent back with revision note.',
        approve_delete: isBn ? 'কন্টেন্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।' : 'Deletion approved and removed.',
        reject_delete: isBn
          ? 'মুছে ফেলার অনুরোধ বাতিল করে প্রকাশিত রাখা হয়েছে।'
          : 'Deletion request rejected; item remains published.',
      };
      onFeedback('success', msgMap[action]);
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Review action failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const getKindLabel = (kind: QueueKind) => {
    if (kind === 'book') return isBn ? 'গল্পের বই' : 'Storybook';
    if (kind === 'series') return isBn ? 'সিরিজ' : 'Series';
    if (kind === 'site') return isBn ? 'সাইট ও থিম' : 'Site & Theme';
    return isBn ? 'আর্টিকেল' : 'Article';
  };

  const getStatusChipClass = (status: ContentWorkflowStatus) => {
    if (status === 'pending_review')
      return 'bg-[#FFF2BF] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300';
    if (status === 'delete_requested')
      return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300';
    if (status === 'changes_requested')
      return 'bg-[#FFE4D8] text-[#B45309] dark:bg-orange-950/60 dark:text-orange-300';
    return 'bg-[#0D6E66]/12 text-[#0D6E66] dark:text-teal-300';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'সম্পাদনা পর্যালোচনা কিউ' : 'Editorial Review Queue'}
          </h2>
          <p className="mt-1 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'লাইভ প্রিভিউ দেখে সাবমিট করা কন্টেন্ট অনুমোদন করুন অথবা নোটসহ সংশোধনের জন্য ফেরত পাঠান।'
              : 'Inspect submissions in Live Preview, approve to publish live, or request changes with feedback.'}
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFilterMode('actionable')}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-colors ${
              filterMode === 'actionable'
                ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                : 'text-[#331103]/70 dark:text-slate-300'
            }`}
          >
            {isBn ? 'অপেক্ষমাণ' : 'Pending & Delete Requests'}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-colors ${
              filterMode === 'all'
                ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                : 'text-[#331103]/70 dark:text-slate-300'
            }`}
          >
            {isBn ? 'সব নন-পাবলিশড' : 'All In-Workflow'}
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#331103]/20 dark:border-slate-700 bg-white dark:bg-slate-800/40 px-6 py-12 text-center">
          <ClipboardCheck className="h-10 w-10 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-[#331103] dark:text-slate-100">
            {isBn ? 'পর্যালোচনার জন্য কিছু বাকি নেই' : 'Review queue is clear'}
          </h3>
          <p className="mt-1 max-w-md text-sm text-[#331103]/65 dark:text-slate-400">
            {isBn
              ? 'সাব-অ্যাডমিনরা নতুন বই, সিরিজ বা আর্টিকেল রিভিউর জন্য পাঠালে এখানে দেখতে পাবেন।'
              : 'Submissions from Book, Series, and Article Managers will appear here for approval.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const key = `${row.kind}:${row.id}`;
            const isNoteOpen = noteOpenKey === key;
            const isBusy = busyKey === key;

            return (
              <div
                key={key}
                className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#331103]/8 dark:bg-slate-700 px-2.5 py-0.5 text-xs font-semibold text-[#331103] dark:text-slate-200">
                        {getKindLabel(row.kind)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusChipClass(
                          row.status
                        )}`}
                      >
                        {getWorkflowStatusLabel(row.status, language)}
                      </span>
                      <span className="text-xs text-[#331103]/60 dark:text-slate-400">
                        {isBn ? 'প্রেরক:' : 'By:'} {row.authorLabel}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
                      {row.title}
                    </h3>
                    {row.subtitle && (
                      <p className="line-clamp-2 text-sm text-[#331103]/70 dark:text-slate-300">
                        {row.subtitle}
                      </p>
                    )}
                    {row.reviewNote && (
                      <p className="rounded-lg bg-[#FFF2BF]/60 dark:bg-amber-950/40 px-3 py-1.5 text-xs text-[#92400E] dark:text-amber-300">
                        <strong>{isBn ? 'নোট:' : 'Note:'}</strong> {row.reviewNote}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (row.kind === 'book') onPreview({ kind: 'book', data: row.item as Book });
                        else if (row.kind === 'series')
                          onPreview({ kind: 'series', data: row.item as Series });
                        else if (row.kind === 'site')
                          onPreview({ kind: 'site', data: row.item as SiteConfig });
                        else onPreview({ kind: 'article', data: row.item as BlogPost });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}</span>
                    </button>

                    {row.status === 'delete_requested' ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReviewAction(row, 'approve_delete')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isBn ? 'মুছে ফেলা অনুমোদন করুন' : 'Approve Delete'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReviewAction(row, 'reject_delete')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#0D6E66]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isBn ? 'বাতিল করুন' : 'Reject Delete'}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReviewAction(row, 'approve_publish')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0D6E66] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isBn ? 'অনুমোদন ও প্রকাশ করুন' : 'Approve & Publish'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setNoteOpenKey(isNoteOpen ? null : key);
                            setNoteText(row.reviewNote || '');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D97706]/40 bg-[#FFF2BF]/50 dark:bg-amber-950/40 px-4 py-2 text-xs font-semibold text-[#92400E] dark:text-amber-300 hover:bg-[#FFF2BF]"
                        >
                          <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isBn ? 'সংশোধন চান' : 'Request Changes'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isNoteOpen && (
                  <div className="flex flex-col gap-2 border-t border-[#331103]/10 dark:border-slate-700 pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder={
                        isBn
                          ? 'কী কী পরিবর্তন করতে হবে তা স্পষ্টভাবে লিখুন...'
                          : 'Explain clearly what needs to be revised...'
                      }
                      className="flex-1 rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleReviewAction(row, 'request_changes', noteText)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#FF5D1E] px-4 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
                    >
                      {isBn ? 'নোটসহ পাঠান' : 'Send Feedback'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

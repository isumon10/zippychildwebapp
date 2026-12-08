import React, { useState } from 'react';
import { ClipboardCheck, Check, X, Trash2, Plus } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { getRolePermissions } from './rbac';

export function AdminReviewQueueTab() {
  const { reviewQueue, books, articles, currentRole, addReviewItem, resolveReviewItem, deleteReviewItem } =
    useContent();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedBookId, setSelectedBookId] = useState('');

  const draftBooks = books.filter((b) => b.status === 'draft');
  const draftArticles = articles.filter((a) => a.status === 'draft');

  const handleQueueDraft = () => {
    if (!selectedBookId) return;
    const book = books.find((b) => b.id === selectedBookId);
    if (book) {
      addReviewItem({
        entityType: 'book',
        entityId: book.id,
        title: book.title,
        submittedBy: book.author[lang] || book.author.en || 'Editor',
      });
      setSelectedBookId('');
      return;
    }
    const article = articles.find((a) => a.id === selectedBookId);
    if (article) {
      addReviewItem({
        entityType: 'article',
        entityId: article.id,
        title: article.title,
        submittedBy: article.author || 'Editor',
      });
      setSelectedBookId('');
    }
  };

  const filtered = reviewQueue.filter((item) => filter === 'all' || item.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--zippy-surface-bg)]">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === status
                  ? 'bg-[var(--zippy-card-bg)] text-[var(--zippy-text)]'
                  : 'text-[var(--zippy-text-muted)]'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {(draftBooks.length > 0 || draftArticles.length > 0) && (
          <div className="flex items-center gap-2">
            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              <option value="">
                {lang === 'bn' ? 'রিভিউতে পাঠাতে ড্রাফট বাছুন' : 'Select draft to queue...'}
              </option>
              {draftBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  Book: {b.title[lang] || b.title.en}
                </option>
              ))}
              {draftArticles.map((a) => (
                <option key={a.id} value={a.id}>
                  Article: {a.title[lang] || a.title.en}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleQueueDraft}
              disabled={!selectedBookId}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'কিউতে যোগ' : 'Submit'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <ClipboardCheck className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'রিভিউ কিউ খালি' : 'Review queue is clear'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'কোনো ড্রাফট বই বা আর্টিকেল অনুমোদনের জন্য জমা দিলে এখানে দেখা যাবে।'
                : 'Submitted draft books or articles awaiting editorial sign-off appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--zippy-border)]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[var(--zippy-surface-bg)]/40"
              >
                <div>
                  <div className="font-semibold text-sm text-[var(--zippy-text)]">
                    {item.title[lang] || item.title.en || item.title.bn}
                  </div>
                  <div className="text-xs text-[var(--zippy-text-muted)]">
                    {item.entityType.toUpperCase()} · {item.submittedBy} ·{' '}
                    {item.submittedAt.slice(0, 10)} · {item.status}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.status === 'pending' && (perms.canModerateQueue || perms.canPublishContent) && (
                    <>
                      <button
                        type="button"
                        onClick={() => resolveReviewItem(item.id, 'approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'অনুমোদন' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveReviewItem(item.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ফেরত পাঠান' : 'Reject'}</span>
                      </button>
                    </>
                  )}
                  {(perms.canDeleteContent || perms.canModerateQueue) && (
                    <button
                      type="button"
                      onClick={() => deleteReviewItem(item.id)}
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

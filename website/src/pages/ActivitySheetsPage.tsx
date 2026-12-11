import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ClipboardList, Download, LoaderCircle, Sparkles } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useLanguage } from '../context/LanguageContext';
import { apiUrl } from '../utils/api';

interface ActivitySheet {
  id: string;
  title: { en: string; bn: string };
  subject: string;
  age_group: string | null;
  description: { en: string; bn: string };
  thumbnail_url: string | null;
  pdf_url: string | null;
}

const COMMON_SUBJECTS = ['Math', 'English', 'Bangla', 'Science'];

function getDownloadUrl(url: string, title: string): string {
  try {
    const downloadUrl = new URL(url);
    downloadUrl.searchParams.set('download', `${title || 'activity-sheet'}.pdf`);
    return downloadUrl.toString();
  } catch {
    return url;
  }
}

export function ActivitySheetsPage() {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [sheets, setSheets] = useState<ActivitySheet[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const loadSheets = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(apiUrl('/api/activity-sheets'), {
          signal: controller.signal,
          cache: 'no-store',
        });
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error(isBn ? 'সার্ভার থেকে সঠিক তথ্য পাওয়া যায়নি।' : 'The server returned an invalid response.');
        }
        if (!response.ok) {
          const message = payload && typeof payload === 'object' && 'message' in payload
            ? String(payload.message)
            : isBn
              ? 'Activity Sheet লোড করা যায়নি।'
              : 'Unable to load activity sheets.';
          throw new Error(message);
        }
        if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { activitySheets?: unknown }).activitySheets)) {
          throw new Error(isBn ? 'Activity Sheet-এর তথ্য সঠিক নয়।' : 'The activity sheet response is malformed.');
        }
        setSheets((payload as { activitySheets: ActivitySheet[] }).activitySheets);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(loadError instanceof Error ? loadError.message : (isBn ? 'Activity Sheet লোড করা যায়নি।' : 'Unable to load activity sheets.'));
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    void loadSheets();
    return () => controller.abort();
  }, [isBn]);

  const subjects = useMemo(() => {
    const unique = new Map<string, string>();
    for (const subject of [...COMMON_SUBJECTS, ...sheets.map((sheet) => sheet.subject)]) {
      const key = subject.trim().toLocaleLowerCase();
      if (key && !unique.has(key)) unique.set(key, subject.trim());
    }
    return [...unique.values()];
  }, [sheets]);

  const filteredSheets = selectedSubject === 'all'
    ? sheets
    : sheets.filter((sheet) => sheet.subject.toLocaleLowerCase() === selectedSubject.toLocaleLowerCase());

  const getText = (value: { en: string; bn: string }) => value[language] || value.en || value.bn;
  const pageTitle = isBn ? 'Activity Sheet' : 'Activity Sheets';
  const pageSubtitle = isBn
    ? 'খেলার ছলে শিখি—প্রিন্ট করে অনুশীলন করুন, নতুন কিছু আবিষ্কার করুন!'
    : 'Learn through play—print an activity, practice, and discover something new!';
  const allLabel = isBn ? 'সব বিষয়' : 'All';

  return (
    <main lang={language} className="py-10 transition-colors duration-300 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="rounded-[28px] border-2 border-[#331103]/10 bg-[var(--zippy-card-bg)] p-6 shadow-[0_8px_0_0_rgba(51,17,3,0.06)] dark:border-slate-700 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3EB] text-[var(--zippy-primary)] dark:bg-slate-800">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[var(--zippy-text)] sm:text-4xl">{pageTitle}</h1>
              <p className="zippy-subtitle mt-2 max-w-[65ch] text-base leading-relaxed text-[var(--zippy-text)]/85">{pageSubtitle}</p>
            </div>
          </div>

          <div role="tablist" aria-label={isBn ? 'বিষয় অনুযায়ী ফিল্টার' : 'Filter by subject'} className="mt-6 flex flex-wrap gap-2 border-t border-[#331103]/10 pt-5 dark:border-slate-700">
            <button
              type="button"
              role="tab"
              aria-selected={selectedSubject === 'all'}
              onClick={() => setSelectedSubject('all')}
              className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${selectedSubject === 'all' ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)]' : 'border-[#331103]/20 bg-[var(--zippy-card-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] dark:border-slate-600'}`}
            >
              {allLabel}
            </button>
            {subjects.map((subject) => (
              <button
                key={subject}
                type="button"
                role="tab"
                aria-selected={selectedSubject.toLocaleLowerCase() === subject.toLocaleLowerCase()}
                onClick={() => setSelectedSubject(subject)}
                className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${selectedSubject.toLocaleLowerCase() === subject.toLocaleLowerCase() ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)]' : 'border-[#331103]/20 bg-[var(--zippy-card-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] dark:border-slate-600'}`}
              >
                {subject}
              </button>
            ))}
          </div>
        </header>

        {error && (
          <div role="alert" className="mt-7 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-[var(--zippy-text-muted)]">
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>{isBn ? 'Activity Sheet লোড হচ্ছে...' : 'Loading activity sheets...'}</span>
          </div>
        ) : !error && filteredSheets.length === 0 ? (
          <div className="mt-8 rounded-[28px] border-2 border-dashed border-[#331103]/15 bg-[var(--zippy-card-bg)] px-6 py-14 text-center dark:border-slate-700">
            <ClipboardList className="mx-auto h-10 w-10 text-[var(--zippy-text-muted)]" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-bold text-[var(--zippy-text)]">
              {sheets.length === 0
                ? (isBn ? 'এখনো কোনো Activity Sheet নেই' : 'No activity sheets yet')
                : (isBn ? 'এই বিষয়ে কোনো শিট নেই' : 'No sheets in this subject')}
            </h2>
            <p className="mt-2 text-sm text-[var(--zippy-text-muted)]">
              {isBn ? 'নতুন শিট প্রকাশিত হলে এখানে দেখতে পাবেন।' : 'Published activity sheets will appear here.'}
            </p>
          </div>
        ) : !error ? (
          <section aria-label={pageTitle} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSheets.map((sheet) => {
              const title = getText(sheet.title);
              const description = getText(sheet.description);
              return (
                <article key={sheet.id} className="flex h-full flex-col overflow-hidden rounded-[24px] border-2 border-[#331103]/10 bg-[var(--zippy-card-bg)] shadow-[0_6px_0_0_rgba(51,17,3,0.05)] transition-transform hover:-translate-y-0.5 dark:border-slate-700">
                  <div className="aspect-[16/10] overflow-hidden bg-[#F0F6FC] dark:bg-slate-800">
                    <SafeImage
                      src={sheet.thumbnail_url || ''}
                      alt={title}
                      fallbackTitle={title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#E3F5F3] px-3 py-1 text-xs font-bold text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-200">{sheet.subject}</span>
                      {sheet.age_group && <span className="rounded-full bg-[#FFF3EB] px-3 py-1 text-xs font-semibold text-[#9A3D12] dark:bg-orange-950/40 dark:text-orange-200">{sheet.age_group}</span>}
                    </div>
                    <h2 className="mt-3 text-lg font-bold leading-snug text-[var(--zippy-text)]">{title}</h2>
                    {description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--zippy-text)]/80">{description}</p>}
                    <div className="mt-auto pt-5">
                      {sheet.pdf_url ? (
                        <a
                          href={getDownloadUrl(sheet.pdf_url, title)}
                          download={`${title || 'activity-sheet'}.pdf`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--zippy-button-bg)] px-4 py-3 text-sm font-bold text-[var(--zippy-button-text)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          {isBn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
                        </a>
                      ) : (
                        <p className="text-center text-xs text-[var(--zippy-text-muted)]">{isBn ? 'PDF শিগগিরই আসছে' : 'PDF coming soon'}</p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}
      </div>
    </main>
  );
}

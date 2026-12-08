import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  HelpCircle,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { SafeImage } from '../components/SafeImage';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';

interface BlogPageProps {
  slug?: string;
}

export function BlogPage({ slug }: BlogPageProps) {
  const { language, setLanguage, t } = useLanguage();
  const { publishedArticles, articleCategories, publishedBooks, effectiveSiteConfig } =
    useContent();
  const { navigate } = useRouter();
  const isBn = language === 'bn';

  const blogCfg = effectiveSiteConfig.pageSections.blog;
  const pageTitle = blogCfg.header.title[language] || blogCfg.header.title.en || t.blog.title;
  const pageSubtitle =
    blogCfg.header.subtitle[language] || blogCfg.header.subtitle.en || t.blog.subtitle;
  const allCategoriesLabel =
    blogCfg.header.allCategoriesBadge[language] ||
    blogCfg.header.allCategoriesBadge.en ||
    t.blog.allCategories;
  const readArticleLabel =
    blogCfg.header.readArticleBtn[language] ||
    blogCfg.header.readArticleBtn.en ||
    t.blog.readArticle;
  const backToBlogLabel =
    blogCfg.detail.backToBlogBtn[language] ||
    blogCfg.detail.backToBlogBtn.en ||
    t.blog.backToBlog;
  const summaryHeading =
    blogCfg.detail.summaryHeading[language] ||
    blogCfg.detail.summaryHeading.en ||
    (isBn ? '৯০ সেকেন্ডে সারকথা' : '90-Second Summary');
  const recommendedHeading =
    blogCfg.detail.recommendedBooksHeading[language] ||
    blogCfg.detail.recommendedBooksHeading.en ||
    (isBn ? 'এই লেখার সাথে মিল রেখে পড়ার মতো বই' : 'Recommended Storybooks to Read Together');
  const faqHeading =
    blogCfg.detail.faqHeading[language] ||
    blogCfg.detail.faqHeading.en ||
    (isBn ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions');

  const [selectedCategoryId, setSelectedCategoryId] = useState<'all' | string>('all');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeCategories = articleCategories.filter((cat) =>
    publishedArticles.some((post) => post.categoryId === cat.id)
  );
  const filteredPosts =
    selectedCategoryId === 'all'
      ? publishedArticles
      : publishedArticles.filter((post) => post.categoryId === selectedCategoryId);

  if (slug) {
    const post = publishedArticles.find((p) => p.slug === slug);
    if (!post) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-2xl font-bold text-[var(--zippy-text)]">{pageTitle}</h1>
          <button
            type="button"
            onClick={() => navigate('/blog')}
            className="zippy-btn-secondary mt-6 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2.5 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer"
          >
            {backToBlogLabel}
          </button>
        </div>
      );
    }

    const summaryBullets = post.summary90s?.[language] || [post.excerpt[language]];
    const sections = post.sections || [];
    const recommendedBooks = (post.recommendedBookSlugs || [])
      .map((bookSlug) => publishedBooks.find((b) => b.slug === bookSlug))
      .filter((b): b is (typeof publishedBooks)[number] => Boolean(b));
    const faqs = post.faqs || [];

    return (
      <article lang={language} className="py-10 sm:py-14 transition-colors duration-300">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {blogCfg.detail.visible && (
            <>
              <header className="mt-7">
                <div className="flex flex-wrap items-center gap-2 text-sm sm:text-[15px] text-[var(--zippy-text)]/80">
                  <span className="font-semibold text-[var(--zippy-teal)]">
                    {post.category[language]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{post.publishedDate[language]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{post.readTime[language]}</span>
                  </span>
                </div>

                <h1 className="mt-3 text-3xl font-bold leading-[1.22] text-balance text-[var(--zippy-text)] sm:text-4xl lg:text-[2.625rem]">
                  {post.title[language]}
                </h1>

                <p className="mt-3 text-base font-medium text-[var(--zippy-text)]/85">
                  {post.author[language]}
                </p>
              </header>

              <div className="mt-7 aspect-[16/10] w-full overflow-hidden rounded-[26px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[#F0F6FC] dark:bg-slate-800 shadow-sm">
                <SafeImage
                  src={post.image || ''}
                  alt={post.title[language]}
                  fallbackTitle={post.title[language]}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-8 rounded-[30px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-10 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
                <p className="mx-auto max-w-[68ch] text-lg sm:text-[1.2rem] font-medium leading-[1.7] text-[var(--zippy-text)]">
                  {post.excerpt[language]}
                </p>

                <aside
                  aria-labelledby="article-90s-summary-heading"
                  className="mx-auto mt-7 max-w-[68ch] rounded-[22px] border-2 border-[var(--zippy-primary)]/25 bg-[#FFF8F2] dark:bg-[#1D2845] p-5 sm:p-6"
                >
                  <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#331103] dark:text-slate-50">
                    <Sparkles className="h-5 w-5 shrink-0 text-[var(--zippy-primary)]" aria-hidden="true" />
                    <h2 id="article-90s-summary-heading">{summaryHeading}</h2>
                  </div>

                  <ul className="mt-3.5 space-y-2.5 text-base leading-[1.65] text-[#331103]/90 dark:text-slate-200">
                    {summaryBullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--zippy-primary)]"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </aside>

                <div className="prose-reading mx-auto mt-8 max-w-[68ch] space-y-7 text-base sm:text-[1.09375rem] font-normal leading-[1.75] text-[var(--zippy-text)]">
                  <p>{post.content[language]}</p>

                  {sections.map((section, idx) => (
                    <section key={idx} className="space-y-3 pt-2">
                      <h2 className="text-xl sm:text-2xl font-bold leading-snug text-[var(--zippy-text)]">
                        {section.heading[language]}
                      </h2>
                      {section.paragraphs.map((para, pIdx) => (
                        <p key={pIdx}>{para[language]}</p>
                      ))}
                    </section>
                  ))}
                </div>

                {recommendedBooks.length > 0 && (
                  <section
                    aria-labelledby="article-recommended-books-heading"
                    className="mx-auto mt-10 max-w-[68ch] border-t border-[#331103]/10 dark:border-slate-700 pt-8"
                  >
                    <h2
                      id="article-recommended-books-heading"
                      className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]"
                    >
                      {recommendedHeading}
                    </h2>

                    <div className="mt-5 grid grid-cols-1 gap-4">
                      {recommendedBooks.map((book) => {
                        const totalPages = book.pdfPageCounts?.[language] || book.pageCount || book.pages.length;
                        const estimatedMinutes = Math.max(3, Math.round(totalPages * 0.42));

                        return (
                          <div
                            key={book.id}
                            className="flex flex-col sm:flex-row items-stretch gap-4 sm:gap-5 rounded-[22px] border border-[#331103]/12 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-4 sm:p-5"
                          >
                            <a
                              href={`/books/${book.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/books/${book.slug}`);
                              }}
                              className="w-full sm:w-44 shrink-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900"
                            >
                              <SafeImage
                                src={book.covers[language]}
                                alt={book.title[language]}
                                fallbackTitle={book.title[language]}
                                className="aspect-[4/3] h-full w-full object-cover"
                              />
                            </a>

                            <div className="flex flex-1 flex-col justify-between min-w-0">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {book.hasAudio ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3 py-0.5 text-xs font-semibold text-[var(--zippy-teal)]">
                                      <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>{t.bookDetail.audioIncluded}</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EB] dark:bg-slate-900 px-3 py-0.5 text-xs font-semibold text-[#A83408] dark:text-[#FF8E5E]">
                                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>{t.bookDetail.illustratedStory}</span>
                                    </span>
                                  )}
                                  <span className="text-xs sm:text-sm font-medium text-[var(--zippy-text)]/70 tabular-nums">
                                    {formatNum(estimatedMinutes, language)} {t.bookDetail.minUnit}
                                  </span>
                                </div>

                                <h3 className="mt-2 text-lg sm:text-xl font-bold text-[var(--zippy-text)]">
                                  <a
                                    href={`/books/${book.slug}`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      navigate(`/books/${book.slug}`);
                                    }}
                                    className="hover:text-[var(--zippy-primary)] transition-colors"
                                  >
                                    {book.title[language]}
                                  </a>
                                </h3>

                                <p className="mt-1 text-sm sm:text-[15px] leading-[1.55] text-[var(--zippy-text)]/80">
                                  {book.subtitle[language]}
                                </p>
                              </div>

                              <div className="mt-4 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/books/${book.slug}`)}
                                  className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm sm:text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                                >
                                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                                  <span>{t.bookDetail.readStoryBtn}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {faqs.length > 0 && (
                  <section
                    aria-labelledby="article-faq-heading"
                    className="mx-auto mt-10 max-w-[68ch] border-t border-[#331103]/10 dark:border-slate-700 pt-8"
                  >
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-5 w-5 text-[var(--zippy-teal)] shrink-0" aria-hidden="true" />
                      <h2
                        id="article-faq-heading"
                        className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]"
                      >
                        {faqHeading}
                      </h2>
                    </div>

                    <div className="mt-5 space-y-3">
                      {faqs.map((faq, idx) => {
                        const isOpen = openFaqIndex === idx;
                        const panelId = `article-faq-panel-${idx}`;
                        return (
                          <div
                            key={idx}
                            className="overflow-hidden rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[var(--zippy-page-bg)]"
                          >
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base sm:text-lg font-semibold text-[var(--zippy-text)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer"
                            >
                              <span>{faq.question[language]}</span>
                              <ChevronDown
                                className={`h-5 w-5 shrink-0 text-[var(--zippy-text)]/65 transition-transform duration-200 ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>

                            {isOpen && (
                              <div
                                id={panelId}
                                className="border-t border-[#331103]/10 dark:border-slate-700 px-5 py-4 text-base leading-[1.65] text-[var(--zippy-text)]/85"
                              >
                                {faq.answer[language]}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            </>
          )}

          <CustomContentBlocks blocks={blogCfg.customBlocks} className="mt-10" />
        </div>
      </article>
    );
  }

  return (
    <div className="py-10 sm:py-14 transition-colors duration-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {blogCfg.header.visible && (
          <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div>
              <h1 className="text-3xl font-bold text-[var(--zippy-text)] sm:text-4xl">
                {pageTitle}
              </h1>
              <p className="zippy-subtitle mt-2 max-w-[60ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                {pageSubtitle}
              </p>
            </div>

            {activeCategories.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#331103]/10 dark:border-slate-700 pt-5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  aria-pressed={selectedCategoryId === 'all'}
                  className={`rounded-full px-4 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategoryId === 'all'
                      ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] text-[#331103] font-semibold dark:bg-[#2A1E1B] dark:text-slate-50'
                      : 'border border-[#331103]/15 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                  }`}
                >
                  {allCategoriesLabel}
                </button>
                {activeCategories.map((cat) => {
                  const isActive = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      aria-pressed={isActive}
                      className={`rounded-full px-4 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] text-[#331103] font-semibold dark:bg-[#2A1E1B] dark:text-slate-50'
                          : 'border border-[#331103]/15 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                      }`}
                    >
                      {cat.name[language]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.length > 0
            ? filteredPosts.map((post) => (
                <article key={post.id} className="flex flex-col min-w-0">
                  <a
                    href={`/blog/${post.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/blog/${post.slug}`);
                    }}
                    className="group flex flex-1 flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5 shadow-[0_6px_0_0_rgba(51,17,3,0.06)] transition-all hover:-translate-y-0.5 hover:border-[var(--zippy-primary)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                  >
                    <div>
                      <div className="mb-4 aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#EAF4FB] dark:bg-slate-800">
                        <SafeImage
                          src={post.image || ''}
                          alt={post.title[language]}
                          fallbackTitle={post.title[language]}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--zippy-text)]/80">
                        <span className="font-semibold text-[var(--zippy-teal)]">
                          {post.category[language]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.readTime[language]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.publishedDate[language]}</span>
                      </div>
                      <h2 className="mt-2.5 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)] group-hover:text-[var(--zippy-primary)] transition-colors">
                        {post.title[language]}
                      </h2>
                      <p className="mt-2 text-base font-normal leading-[1.6] text-[var(--zippy-text)]/85">
                        {post.excerpt[language]}
                      </p>
                    </div>

                    <span className="zippy-btn zippy-btn-secondary mt-5 inline-flex items-center gap-1.5 self-start rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-[15px] font-medium transition-colors group-hover:border-[var(--zippy-primary)] group-hover:text-[var(--zippy-primary)]">
                      <span>{readArticleLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </a>
                </article>
              ))
            : [0, 1, 2].map((slotIdx) => (
                <article key={`empty-blog-${slotIdx}`} className="flex flex-col min-w-0">
                  <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5">
                    <div>
                      <div className="mb-4 aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#EAF4FB] dark:bg-slate-800">
                        <SafeImage
                          src=""
                          alt={
                            language === 'bn'
                              ? 'প্রবন্ধ প্লেসহোল্ডার'
                              : 'Empty article placeholder'
                          }
                          fallbackTitle={
                            slotIdx === 0
                              ? language === 'bn'
                                ? 'এখনো কোনো প্রবন্ধ প্রকাশিত হয়নি'
                                : 'No articles published yet'
                              : undefined
                          }
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <h2 className="mt-2.5 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)]/80">
                        {language === 'bn' ? 'এখনো কোনো প্রবন্ধ নেই' : 'No articles yet'}
                      </h2>
                      <p className="mt-2 text-sm sm:text-base font-normal leading-[1.6] text-[var(--zippy-text)]/65">
                        {language === 'bn'
                          ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রবন্ধ প্রকাশ করলে এখানে দেখাবে।'
                          : 'Publish articles from Admin to feature them here.'}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center self-start rounded-full border-2 border-dashed border-[#331103]/15 dark:border-slate-600 px-5 py-2 text-sm font-medium text-[var(--zippy-text)]/45">
                      {language === 'bn' ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                    </span>
                  </div>
                </article>
              ))}
        </div>

        <CustomContentBlocks blocks={blogCfg.customBlocks} className="mt-10" />
      </div>
    </div>
  );
}

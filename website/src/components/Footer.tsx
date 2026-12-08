import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Globe } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { DEFAULT_FOOTER_LOGO_URL } from '../types/siteConfig';
import { SafeImage } from './SafeImage';
import { WaveDivider } from './WaveDivider';

function isExternalUrl(href: string) {
  return /^https?:\/\//i.test(href);
}

export function Footer() {
  const { language } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (isExternalUrl(href)) return;
    e.preventDefault();
    navigate(href);
  };

  const { branding, navigation, social, copy, pageSections } = effectiveSiteConfig;
  const [footerLogoFailed, setFooterLogoFailed] = useState(false);
  const footerBannerSrc = (branding?.footerBannerUrl || '').trim();
  const footerLogoSrc = (branding?.footerLogoUrl || '').trim();

  useEffect(() => {
    setFooterLogoFailed(false);
  }, [footerLogoSrc]);

  if (pageSections?.landing?.footer?.visible === false) {
    return null;
  }
  const useMaskedDefaultLogo = Boolean(footerLogoSrc) && footerLogoSrc === DEFAULT_FOOTER_LOGO_URL;
  const siteTitle = branding.siteName[language] || branding.siteName.en || 'Zippy';

  const bannerAlt =
    language === 'bn'
      ? 'চাঁদের আলোয় বিছানায় বসে গল্পের বই পড়ছে জিপি'
      : 'Zippy reading a cozy bedtime story under the moonlight';

  return (
    <footer className="relative overflow-hidden bg-[var(--zippy-footer-bg)] text-[var(--zippy-text)] dark:text-white transition-colors duration-300">
      {/* Top Cloud Wave Overlaid Directly on Top of the Footer Image */}
      <WaveDivider
        variant="cloud"
        flip
        fillClass="fill-[var(--zippy-page-bg)]"
        className="absolute inset-x-0 top-0 z-20 -mt-px"
      />

      {/* Desktop / Tablet Full-Bleed Footer Background Image */}
      <div className="hidden md:block absolute inset-x-0 -top-6 lg:-top-9 pointer-events-none">
        <SafeImage
          src={footerBannerSrc}
          alt={bannerAlt}
          className="block w-full h-auto min-h-[400px] lg:min-h-[460px] object-cover object-[70%_25%]"
        />
      </div>

      {/* Mobile Footer Scene Framed Cleanly Beneath Top Wave with Bottom-to-Top Fade */}
      <div className="relative md:hidden">
        <SafeImage
          src={footerBannerSrc}
          alt={bannerAlt}
          className="aspect-[4/3] w-full object-cover object-[76%_35%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background:
              'linear-gradient(to top, var(--zippy-footer-bg), color-mix(in srgb, var(--zippy-footer-bg) 80%, transparent), transparent)',
          }}
        />
      </div>

      {/* Desktop / Tablet Open Scene Window + Bottom-to-Top Gradient Transition Into Solid Brand Color */}
      <div aria-hidden="true" className="hidden md:block relative z-10 pointer-events-none">
        <div className="h-48 lg:h-60 xl:h-[17.5rem] min-[1400px]:h-[21rem]" />
        <div
          className="h-24 lg:h-28 transition-colors duration-300"
          style={{
            background:
              'linear-gradient(to top, var(--zippy-footer-bg), color-mix(in srgb, var(--zippy-footer-bg) 75%, transparent) 45%, transparent)',
          }}
        />
      </div>

      {/* Footer Content Placed Cleanly Over Solid Brand Color */}
      <div className="relative z-10 bg-[var(--zippy-footer-bg)] transition-colors duration-300">
        <div className="mx-auto max-w-6xl px-4 pt-4 pb-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="md:col-span-5 space-y-4">
              <a
                href="/"
                onClick={(e) => handleLink(e, '/')}
                aria-label={`${siteTitle} Home`}
                className="inline-flex items-center rounded-xl py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#331103] dark:focus-visible:outline-white"
              >
                {!footerLogoSrc || footerLogoFailed ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-[var(--zippy-text)]/35 dark:border-white/40 bg-white/15 px-3 text-base font-bold text-[var(--zippy-text)] dark:text-white">
                    <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{siteTitle}</span>
                  </span>
                ) : useMaskedDefaultLogo ? (
                  <span
                    className="inline-block bg-[var(--zippy-text)] dark:bg-white"
                    style={{
                      WebkitMaskImage: `url(${footerLogoSrc})`,
                      maskImage: `url(${footerLogoSrc})`,
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat',
                      WebkitMaskSize: 'contain',
                      maskSize: 'contain',
                      WebkitMaskPosition: 'left center',
                      maskPosition: 'left center',
                    }}
                  >
                    <img
                      src={footerLogoSrc}
                      alt={siteTitle}
                      referrerPolicy="no-referrer"
                      onError={() => setFooterLogoFailed(true)}
                      className="h-8 w-auto object-contain opacity-0"
                    />
                  </span>
                ) : (
                  <img
                    src={footerLogoSrc}
                    alt={siteTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setFooterLogoFailed(true)}
                    className="h-8 w-auto object-contain"
                  />
                )}
              </a>
              <p className="max-w-sm text-base font-normal leading-[1.6] text-[var(--zippy-text)] dark:text-white/95">
                {copy.footer.tagline[language] || copy.footer.tagline.en}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/books"
                  onClick={(e) => handleLink(e, '/books')}
                  className="zippy-btn inline-flex items-center justify-center rounded-full bg-[#331103] dark:bg-white px-5 py-2.5 text-[15px] font-semibold text-white dark:text-[#331103] shadow-xs hover:bg-[#1D0901] dark:hover:bg-[#FFFDD0] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331103] dark:focus-visible:outline-white"
                >
                  {copy.footer.ctaStorybooks[language] || copy.footer.ctaStorybooks.en}
                </a>
                <a
                  href="/blog"
                  onClick={(e) => handleLink(e, '/blog')}
                  className="zippy-btn inline-flex items-center justify-center rounded-full border-2 border-[#331103]/25 dark:border-white/40 bg-[var(--zippy-sec-btn-bg)] px-5 py-2.5 text-[15px] font-semibold text-[var(--zippy-sec-btn-text)] hover:opacity-90 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331103] dark:focus-visible:outline-white"
                >
                  {copy.footer.ctaArticles[language] || copy.footer.ctaArticles.en}
                </a>
              </div>
            </div>

            {/* Explore Links (Column 01) */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-base font-semibold text-[var(--zippy-text)] dark:text-white">
                {navigation.footerExploreHeading[language] || navigation.footerExploreHeading.en}
              </h3>
              <ul className="space-y-2.5 text-base font-medium text-[var(--zippy-text)] dark:text-white/95">
                {navigation.footerExploreLinks.map((link) => {
                  const external = isExternalUrl(link.href);
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
                        onClick={(e) => handleLink(e, link.href)}
                        className="zippy-nav underline-offset-4 hover:underline transition-colors"
                      >
                        {link.label[language] || link.label.en || link.href}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Information Links (Column 02) */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-base font-semibold text-[var(--zippy-text)] dark:text-white">
                {navigation.footerInfoHeading[language] || navigation.footerInfoHeading.en}
              </h3>
              <ul className="space-y-2.5 text-base font-medium text-[var(--zippy-text)] dark:text-white/95">
                {navigation.footerInfoLinks.map((link) => {
                  const external = isExternalUrl(link.href);
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
                        onClick={(e) => handleLink(e, link.href)}
                        className="zippy-nav underline-offset-4 hover:underline transition-colors"
                      >
                        {link.label[language] || link.label.en || link.href}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Community Links: YouTube, Facebook & Extra Links */}
            <div className="md:col-span-3 space-y-3">
              <h3 className="text-base font-semibold text-[var(--zippy-text)] dark:text-white">
                {social.communityHeading[language] || social.communityHeading.en}
              </h3>
              <ul className="space-y-3 text-base text-[var(--zippy-text)] dark:text-white">
                {social.youtube.enabled && social.youtube.url && (
                  <li>
                    <a
                      href={social.youtube.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="zippy-nav inline-flex items-center gap-2.5 font-medium text-[var(--zippy-text)] dark:text-white underline-offset-4 hover:underline transition-colors"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
                      </svg>
                      <span>{social.youtube.label[language] || social.youtube.label.en}</span>
                      <ExternalLink
                        className="h-4 w-4 text-[var(--zippy-text)] dark:text-white/90"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                )}

                {social.facebook.enabled && social.facebook.url && (
                  <li>
                    <a
                      href={social.facebook.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="zippy-nav inline-flex items-center gap-2.5 font-medium text-[var(--zippy-text)] dark:text-white underline-offset-4 hover:underline transition-colors"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                        <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
                      </svg>
                      <span>{social.facebook.label[language] || social.facebook.label.en}</span>
                      <ExternalLink
                        className="h-4 w-4 text-[var(--zippy-text)] dark:text-white/90"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                )}

                {social.extraLinks
                  .filter((item) => item.enabled !== false && item.url)
                  .map((item) => (
                    <li key={item.id}>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="zippy-nav inline-flex items-center gap-2.5 font-medium text-[var(--zippy-text)] dark:text-white underline-offset-4 hover:underline transition-colors"
                      >
                        <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label[language] || item.label.en || item.url}</span>
                        <ExternalLink
                          className="h-4 w-4 text-[var(--zippy-text)] dark:text-white/90"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--zippy-text)]/20 dark:border-white/25 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[15px] font-normal text-[var(--zippy-text)] dark:text-white">
            <p>{copy.footer.copyright[language] || copy.footer.copyright.en}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

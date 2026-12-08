import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Lock, ShoppingBag, ShoppingCart, X } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useContent } from '../../context/ContentContext';
import { AuthModalTab } from '../../context/LanguageContext';
import { UI_COPY } from '../../data/translations';
import { useAuthIllustration } from '../../hooks/useAuthIllustration';
import { Book, Language } from '../../types/book';
import { formatPrice, resolveBookCommerceMeta } from '../books/commerce';
import { ReaderGateMode } from './accessPolicy';

function GoogleGIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export interface ReaderAccessGateProps {
  isOpen: boolean;
  gateMode: ReaderGateMode;
  book: Book;
  storyLang: Language;
  onClose: () => void;
  onLogin: (
    email: string,
    name?: string,
    provider?: 'email' | 'google',
    password?: string
  ) => void;
  onSignup: (name: string, email: string, password?: string) => void;
  /** Future commerce callbacks when gateMode === 'purchase' */
  onAddToCart?: (book: Book) => void;
  onBuyNow?: (book: Book) => void;
  cancelLabel: string;
}

/**
 * Reusable 3-Tier Reader Access Gate:
 * - Guest ('auth'): Split-card Login / Sign Up prompt unlocking Page 7+.
 * - Logged in + Free ('none'): Never opens; full access granted automatically.
 * - Logged in + Paid unpurchased ('purchase'): Shows price + Add to Cart / Buy Now actions;
 *   automatically unlocks once book is in user.purchasedBookIds.
 */
export function ReaderAccessGate({
  isOpen,
  gateMode,
  book,
  storyLang,
  onClose,
  onLogin,
  onSignup,
  onAddToCart,
  onBuyNow,
  cancelLabel,
}: ReaderAccessGateProps) {
  const [gateAuthTab, setGateAuthTab] = useState<AuthModalTab>('login');
  const [gateName, setGateName] = useState('');
  const [gateEmail, setGateEmail] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateShowPassword, setGateShowPassword] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [gateLogoFailed, setGateLogoFailed] = useState(false);

  const { effectiveSiteConfig } = useContent();
  const gateLogoUrl = (effectiveSiteConfig.branding.logoUrl || '').trim();
  const gateSiteTitle =
    effectiveSiteConfig.branding.siteName[storyLang] ||
    effectiveSiteConfig.branding.siteName.en ||
    'Zippy';

  const {
    loginImage: gateLoginImage,
    signupImage: gateSignupImage,
    altText: gateAltText,
  } = useAuthIllustration();

  if (!isOpen || gateMode === 'none') {
    return null;
  }

  const gateCopy = UI_COPY[storyLang].reader;
  const gateAuthCopy = UI_COPY[storyLang].auth;
  const isBn = storyLang === 'bn';

  // Future Tier 3: Logged-in user encountering a paid book not yet purchased
  if (gateMode === 'purchase') {
    const commerce = resolveBookCommerceMeta(book);
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-purchase-gate-heading"
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          lang={storyLang}
          onClick={(e) => e.stopPropagation()}
          className="relative max-h-[92vh] w-full max-w-[780px] overflow-y-auto rounded-[28px] border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-4 sm:p-6 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={cancelLabel}
            className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/80 dark:bg-slate-800/80 text-[#331103]/75 dark:text-slate-200 hover:bg-[#F5F5F7] dark:hover:bg-slate-700 hover:text-[#331103] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
          >
            <X className="h-4.5 w-4.5" />
          </button>

          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="md:col-span-5 overflow-hidden rounded-[20px] border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900">
              <SafeImage
                src={book.covers[storyLang]}
                alt={book.title[storyLang]}
                fallbackTitle={book.title[storyLang]}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div className="md:col-span-7 flex flex-col items-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3EB] dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-[#A83408] dark:text-[#FF8E5E]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isBn ? 'সম্পূর্ণ বই আনলক করুন' : 'Unlock Full Storybook'}
                </span>
              </span>

              <h2
                id="reader-purchase-gate-heading"
                className="mt-3 text-xl sm:text-2xl font-bold text-[#331103] dark:text-slate-50"
              >
                {book.title[storyLang]}
              </h2>

              <p className="mt-2 text-sm sm:text-base leading-[1.6] text-[#331103]/75 dark:text-slate-300">
                {isBn
                  ? 'বইটির সব পৃষ্ঠা ও অডিও অফলাইনে ও অনলাইনে পড়তে এই ই-বুকটি সংগ্রহ করুন।'
                  : 'Purchase this digital edition to unlock all pages and read anytime.'}
              </p>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-extrabold text-[#0D6E66] dark:text-teal-300 tabular-nums">
                  {formatPrice(commerce.effectivePriceBDT, 'BDT', storyLang)}
                </span>
                {commerce.hasDiscount && (
                  <span className="text-base font-medium text-[#331103]/50 dark:text-slate-400 line-through tabular-nums">
                    {formatPrice(commerce.priceBDT, 'BDT', storyLang)}
                  </span>
                )}
              </div>

              <div className="mt-6 flex w-full flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => onBuyNow?.(book)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#FF5D1E] px-6 py-3 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12] transition-all cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'এখনই কিনুন' : 'Buy Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCart?.(book)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 px-5 py-3 text-[15px] font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'কার্টে রাখুন' : 'Add to Cart'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tier 1: Guest / Logged-out user split-card Login & Sign Up Gate
  const isGateLogin = gateAuthTab === 'login';
  const activeGateIllustrationSrc = isGateLogin ? gateLoginImage : gateSignupImage;

  const handleGateSwitchMode = (nextMode: AuthModalTab) => {
    setGateAuthTab(nextMode);
    setGateError(null);
  };

  const handleGateGoogleContinue = () => {
    setGateError(null);
    const googleName = storyLang === 'bn' ? 'মায়া রহমান' : 'Maya Rahman';
    onLogin('maya.rahman@gmail.com', googleName, 'google');
  };

  const handleGateAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);

    if (!isGateLogin && gateName.trim().length < 2) {
      setGateError(gateAuthCopy.errorName);
      return;
    }
    if (!gateEmail.includes('@') || !gateEmail.includes('.')) {
      setGateError(gateAuthCopy.errorEmail);
      return;
    }
    if (gatePassword.length < 6) {
      setGateError(gateAuthCopy.errorPassword);
      return;
    }

    if (isGateLogin) {
      onLogin(gateEmail, undefined, 'email', gatePassword);
    } else {
      onSignup(gateName, gateEmail, gatePassword);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-login-gate-heading"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        lang={storyLang}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-[860px] overflow-y-auto rounded-[28px] border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-3 sm:p-4 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={cancelLabel}
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/80 dark:bg-slate-800/80 text-[#331103]/75 dark:text-slate-200 hover:bg-[#F5F5F7] dark:hover:bg-slate-700 hover:text-[#331103] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="grid grid-cols-1 items-stretch gap-2 md:grid-cols-2 md:gap-4">
          {/* Left Panel: Backend-Driven Zippy Storybook Welcome Illustration */}
          <div className="relative min-h-[210px] sm:min-h-[250px] md:min-h-[500px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#FFF4D6] via-[#FFE8D6] to-[#DCEEFF]">
            <SafeImage
              src={activeGateIllustrationSrc}
              alt={gateAltText[storyLang]}
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Right Panel: Preserved Heading & Description + Clean Login / Sign Up Form */}
          <div className="flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-7">
            <div className="mx-auto w-full max-w-[340px]">
              {/* Top Brand Mark */}
              <div className="flex justify-center">
                {gateLogoUrl && !gateLogoFailed ? (
                  <img
                    src={gateLogoUrl}
                    alt={gateSiteTitle}
                    onError={() => setGateLogoFailed(true)}
                    className="h-6 w-auto object-contain"
                  />
                ) : (
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-lg border border-dashed border-[#331103]/25 dark:border-slate-500 bg-[#FFF3EB]/80 dark:bg-slate-800/80 px-2.5 text-sm font-bold text-[#331103] dark:text-slate-100">
                    <BookOpen className="h-3.5 w-3.5 text-[#FF5D1E]" aria-hidden="true" />
                    <span>{gateSiteTitle}</span>
                  </span>
                )}
              </div>

              <h2
                id="reader-login-gate-heading"
                className="mt-4 text-center text-xl sm:text-2xl font-extrabold leading-snug tracking-tight text-[#1C1D22] dark:text-slate-50"
              >
                {gateCopy.previewLimitTitle}
              </h2>
              <p className="mt-1.5 text-center text-sm font-normal leading-[1.6] text-[#331103]/70 dark:text-slate-300">
                {gateCopy.previewLimitDesc}
              </p>

              {/* Minimal Underline Inputs Form */}
              <form onSubmit={handleGateAuthSubmit} className="mt-5 space-y-4" noValidate>
                {!isGateLogin && (
                  <div>
                    <label
                      htmlFor="gate-auth-name"
                      className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                    >
                      {gateAuthCopy.nameLabel}
                    </label>
                    <input
                      id="gate-auth-name"
                      type="text"
                      value={gateName}
                      onChange={(e) => setGateName(e.target.value)}
                      placeholder={gateAuthCopy.namePlaceholder}
                      className="mt-1 w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="gate-auth-email"
                    className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                  >
                    {gateAuthCopy.emailLabel}
                  </label>
                  <input
                    id="gate-auth-email"
                    type="email"
                    value={gateEmail}
                    onChange={(e) => setGateEmail(e.target.value)}
                    placeholder={gateAuthCopy.emailPlaceholder}
                    className="mt-1 w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gate-auth-password"
                    className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                  >
                    {gateAuthCopy.passwordLabel}
                  </label>
                  <div className="relative mt-1 flex items-center">
                    <input
                      id="gate-auth-password"
                      type={gateShowPassword ? 'text' : 'password'}
                      value={gatePassword}
                      onChange={(e) => setGatePassword(e.target.value)}
                      placeholder={gateAuthCopy.passwordPlaceholder}
                      className="w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pr-9 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setGateShowPassword((prev) => !prev)}
                      aria-label={
                        gateShowPassword
                          ? gateAuthCopy.hidePasswordLabel
                          : gateAuthCopy.showPasswordLabel
                      }
                      className="absolute right-0 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#331103]/55 dark:text-slate-400 hover:text-[#1C1D22] dark:hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                    >
                      {gateShowPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {gateError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3.5 py-2 text-[13px] font-medium text-red-700 dark:text-red-200"
                  >
                    {gateError}
                  </p>
                )}

                <div className="space-y-3 pt-2">
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-full bg-[#1C1D22] px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#331103] dark:bg-[#FF5D1E] dark:text-[#331103] dark:hover:bg-[#FF733D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    {isGateLogin ? gateAuthCopy.loginSubmit : gateAuthCopy.signupSubmit}
                  </button>

                  <button
                    type="button"
                    onClick={handleGateGoogleContinue}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#331103]/10 dark:border-slate-600 bg-[#F5F5F7] dark:bg-slate-800 px-6 py-3 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 transition-colors hover:bg-[#EBEBEF] dark:hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <GoogleGIcon />
                    <span>
                      {isGateLogin
                        ? gateAuthCopy.googleLoginCta
                        : gateAuthCopy.googleSignupCta}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* Bottom Switch Link: Sign Up (in Login) / Log in (in Sign Up) */}
            <div className="mt-6 text-center text-sm text-[#331103]/65 dark:text-slate-300">
              <span>
                {isGateLogin ? gateAuthCopy.noAccountPrompt : gateAuthCopy.hasAccountPrompt}
              </span>{' '}
              <button
                type="button"
                onClick={() => handleGateSwitchMode(isGateLogin ? 'signup' : 'login')}
                className="cursor-pointer font-bold text-[#1C1D22] dark:text-white underline-offset-4 hover:text-[#FF5D1E] dark:hover:text-[#FF8E5E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
              >
                {isGateLogin ? gateAuthCopy.switchToSignup : gateAuthCopy.switchToLogin}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

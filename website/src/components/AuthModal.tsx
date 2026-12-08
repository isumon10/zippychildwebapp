import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, EyeOff, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { AuthModalTab, useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';
import { useAuthIllustration } from '../hooks/useAuthIllustration';

function GoogleIcon() {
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

export function AuthModal() {
  const {
    language,
    t,
    authModalOpen,
    authModalTab,
    authModalNotice,
    closeAuthModal,
    loginUser,
    signupUser,
  } = useLanguage();

  const { effectiveSiteConfig } = useContent();
  const { loginImage, signupImage, altText } = useAuthIllustration();
  const modalLogoUrl = (effectiveSiteConfig.branding.logoUrl || '').trim();
  const siteTitle =
    effectiveSiteConfig.branding.siteName[language] ||
    effectiveSiteConfig.branding.siteName.en ||
    'Zippy';
  const [tab, setTab] = useState<AuthModalTab>(authModalTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setTab(authModalTab);
    setError(null);
    setShowPassword(false);
    setLogoFailed(false);
  }, [authModalTab, authModalOpen, modalLogoUrl]);

  useEffect(() => {
    if (!authModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const isLogin = tab === 'login';
  const activeIllustrationSrc = isLogin ? loginImage : signupImage;

  const handleGoogleContinue = () => {
    setError(null);
    const googleName = language === 'bn' ? 'মায়া রহমান' : 'Maya Rahman';
    loginUser('maya.rahman@gmail.com', googleName, 'google');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isLogin && name.trim().length < 2) {
      setError(t.auth.errorName);
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError(t.auth.errorEmail);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.errorPassword);
      return;
    }

    if (isLogin) {
      loginUser(email, undefined, 'email', password);
    } else {
      signupUser(name, email, password);
    }
  };

  const handleSwitchMode = (nextMode: AuthModalTab) => {
    setTab(nextMode);
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
      onClick={closeAuthModal}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[860px] overflow-y-auto rounded-[28px] border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-3 sm:p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label={t.modal.cancel}
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/80 dark:bg-slate-800/80 text-[#331103]/75 dark:text-slate-200 hover:bg-[#F5F5F7] dark:hover:bg-slate-700 hover:text-[#331103] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="grid grid-cols-1 items-stretch gap-2 md:grid-cols-2 md:gap-4">
          {/* Left Panel: Backend-Driven Zippy Storybook Welcome Illustration */}
          <div className="relative min-h-[210px] sm:min-h-[250px] md:min-h-[500px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#FFF4D6] via-[#FFE8D6] to-[#DCEEFF]">
            <SafeImage
              src={activeIllustrationSrc}
              alt={altText[language]}
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Right Panel: Clean Minimal Email & Google Auth Form */}
          <div className="flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-8">
            <div className="mx-auto w-full max-w-[330px]">
              {/* Top Brand Mark */}
              <div className="flex justify-center">
                {modalLogoUrl && !logoFailed ? (
                  <img
                    src={modalLogoUrl}
                    alt={siteTitle}
                    onError={() => setLogoFailed(true)}
                    className="h-6 w-auto object-contain"
                  />
                ) : (
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-lg border border-dashed border-[#331103]/25 dark:border-slate-500 bg-[#FFF3EB]/80 dark:bg-slate-800/80 px-2.5 text-sm font-bold text-[#331103] dark:text-slate-100">
                    <BookOpen className="h-3.5 w-3.5 text-[#FF5D1E]" aria-hidden="true" />
                    <span>{siteTitle}</span>
                  </span>
                )}
              </div>

              {/* Heading + Subtitle */}
              <h2
                id="auth-modal-heading"
                className="mt-5 text-center text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#1C1D22] dark:text-slate-50"
              >
                {isLogin ? t.auth.loginTitle : t.auth.signupTitle}
              </h2>
              <p className="mt-1.5 text-center text-sm font-normal text-[#331103]/65 dark:text-slate-300">
                {isLogin ? t.auth.loginSubtitle : t.auth.signupSubtitle}
              </p>

              {authModalNotice && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[#FF5D1E]/30 bg-[#FFF5EE] dark:border-[#FF8E5E]/35 dark:bg-slate-800/90 px-3.5 py-2.5 text-center text-[13px] font-medium leading-[1.5] text-[#331103] dark:text-slate-100"
                >
                  {authModalNotice}
                </div>
              )}

              {/* Minimal Underline Inputs Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {!isLogin && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                    >
                      {t.auth.nameLabel}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.auth.namePlaceholder}
                      className="mt-1 w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="mt-1 w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-[#331103]/65 dark:text-slate-300"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  <div className="relative mt-1 flex items-center">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.auth.passwordPlaceholder}
                      className="w-full border-b border-[#331103]/25 dark:border-slate-600 bg-transparent pb-2 pr-9 pt-1 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 placeholder:font-normal placeholder:text-[#331103]/35 dark:placeholder:text-slate-500 focus:border-[#FF5D1E] dark:focus:border-[#FF8E5E] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? t.auth.hidePasswordLabel : t.auth.showPasswordLabel
                      }
                      className="absolute right-0 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#331103]/55 dark:text-slate-400 hover:text-[#1C1D22] dark:hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3.5 py-2 text-[13px] font-medium text-red-700 dark:text-red-200"
                  >
                    {error}
                  </p>
                )}

                <div className="space-y-3 pt-3">
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-full bg-[#1C1D22] px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#331103] dark:bg-[#FF5D1E] dark:text-[#331103] dark:hover:bg-[#FF733D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    {isLogin ? t.auth.loginSubmit : t.auth.signupSubmit}
                  </button>

                  <button
                    type="button"
                    onClick={handleGoogleContinue}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#331103]/10 dark:border-slate-600 bg-[#F5F5F7] dark:bg-slate-800 px-6 py-3 text-[15px] font-medium text-[#1C1D22] dark:text-slate-100 transition-colors hover:bg-[#EBEBEF] dark:hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <GoogleIcon />
                    <span>{isLogin ? t.auth.googleLoginCta : t.auth.googleSignupCta}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Bottom Switch Link: Sign Up (in Login) / Log in (in Sign Up) */}
            <div className="mt-7 text-center text-sm text-[#331103]/65 dark:text-slate-300">
              <span>{isLogin ? t.auth.noAccountPrompt : t.auth.hasAccountPrompt}</span>{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode(isLogin ? 'signup' : 'login')}
                className="cursor-pointer font-bold text-[#1C1D22] dark:text-white underline-offset-4 hover:text-[#FF5D1E] dark:hover:text-[#FF8E5E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
              >
                {isLogin ? t.auth.switchToSignup : t.auth.switchToLogin}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

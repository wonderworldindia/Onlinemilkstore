import React, { useState } from 'react';
import { KeyRound, Loader2, LogIn, MailCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Lang } from '../types/dairy';

interface Props {
  lang: Lang;
  mode: 'admin' | 'customer';
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

function mapFirebaseAuthError(err: unknown, lang: Lang): string {
  const raw = String((err as { code?: string })?.code || (err instanceof Error ? err.message : err));
  if (raw.includes('operation-not-allowed')) {
    return lang === 'hi'
      ? 'Firebase Console में Email/Password प्रोवाइडर अभी चालू नहीं है। कृपया Google साइन-इन उपयोग करें या Firebase Console > Authentication > Sign-in method में इसे सक्षम करें।'
      : 'Email/Password sign-in is not yet enabled in Firebase Console. Please use Google Sign-In, or enable Email/Password under Firebase Console > Authentication > Sign-in method.';
  }
  if (raw.includes('popup-closed-by-user')) {
    return lang === 'hi' ? 'साइन-इन विंडो बंद हो गई।' : 'Sign-in popup was closed before completing.';
  }
  if (raw.includes('invalid-credential') || raw.includes('wrong-password') || raw.includes('user-not-found')) {
    return lang === 'hi' ? 'ईमेल या पासवर्ड गलत है।' : 'Invalid email or password.';
  }
  if (raw.includes('email-already-in-use')) {
    return lang === 'hi' ? 'यह ईमेल पहले से पंजीकृत है।' : 'An account with this email already exists.';
  }
  if (raw.includes('weak-password')) {
    return lang === 'hi' ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : 'Password must be at least 6 characters.';
  }
  if (raw.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'wonderworldindia.github.io';
    return lang === 'hi'
      ? `यह डोमेन (${host}) Firebase Authorized Domains में जोड़ा नहीं गया है। Firebase Console > Authentication > Settings > Authorized domains > Add domain में "${host}" जोड़ें।`
      : `Domain "${host}" is not listed in Firebase Authorized Domains. Open Firebase Console > Authentication > Settings > Authorized domains > Add domain and add "${host}".`;
  }
  if (raw.includes('popup-blocked')) {
    return lang === 'hi'
      ? 'ब्राउज़र ने साइन-इन पॉपअप ब्लॉक किया। रीडायरेक्ट या ईमेल लॉगिन का उपयोग करें।'
      : 'Browser blocked the sign-in popup. Please allow popups or use Email sign-in.';
  }
  return raw;
}

export const AuthGatePanel: React.FC<Props> = ({ lang, mode, onNotify }) => {
  const { signInWithGoogle, signInEmail, registerCustomerEmail, sendResetEmail } = useAuth();
  const [subMode, setSubMode] = useState<'login' | 'register' | 'reset'>('login');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signInWithGoogle();
      onNotify(lang === 'hi' ? 'सफलतापूर्वक साइन इन हुआ' : 'Signed in successfully', 'success');
    } catch (err) {
      setError(mapFirebaseAuthError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError(lang === 'hi' ? 'ईमेल दर्ज करें' : 'Please enter your email address.');
      return;
    }
    setBusy(true);
    try {
      if (subMode === 'reset') {
        await sendResetEmail(email);
        setNotice(
          lang === 'hi'
            ? 'पासवर्ड रीसेट ईमेल भेज दिया गया है। अपना इनबॉक्स देखें।'
            : 'Password reset link sent. Please check your inbox.'
        );
      } else if (subMode === 'register' && mode === 'customer') {
        if (!name.trim() || password.length < 6) {
          setError(
            lang === 'hi'
              ? 'नाम और कम से कम 6 अक्षरों का पासवर्ड दर्ज करें।'
              : 'Enter your name and a password of at least 6 characters.'
          );
          setBusy(false);
          return;
        }
        await registerCustomerEmail(name, email, password);
        onNotify(
          lang === 'hi'
            ? 'खाता बन गया! ईमेल सत्यापन लिंक भेजा गया।'
            : 'Account created! Verification email sent.',
          'success'
        );
      } else {
        await signInEmail(email, password);
        onNotify(lang === 'hi' ? 'साइन इन सफल' : 'Signed in successfully', 'success');
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ak-card max-w-md mx-auto rounded-2xl p-6 sm:p-7 space-y-5">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[var(--ak-surface-alt)] border border-[var(--ak-border)] flex items-center justify-center mx-auto text-[var(--ak-brand)]">
          {mode === 'admin' ? <ShieldCheck className="w-6 h-6" /> : <LogIn className="w-6 h-6" />}
        </div>
        <h2 className="font-display text-xl font-bold text-[var(--ak-ink)]">
          {mode === 'admin'
            ? lang === 'hi' ? 'सुरक्षित एडमिन लॉगिन' : 'Secure Admin Login'
            : lang === 'hi' ? 'ग्राहक खाता साइन-इन' : 'Customer Sign In'}
        </h2>
        <p className="text-xs text-[var(--ak-ink-muted)] leading-relaxed">
          {mode === 'admin'
            ? lang === 'hi'
              ? 'एडमिन पैनल केवल सत्यापित Firebase अधिकृत खाते के लिए है। सार्वजनिक एडमिन पंजीकरण बंद है।'
              : 'Protected by Firebase Authentication and Firestore role-based access rules. Public admin registration is disabled.'
            : lang === 'hi'
              ? 'क्लाउड ऑर्डर, लाइव ट्रैकिंग, सेव्ड पते और पसंदीदा उत्पादों के लिए साइन इन करें।'
              : 'Sign in to place tracked cloud orders, save delivery addresses, view order history, and manage favorites.'}
        </p>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={handleGoogle}
        className="ak-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
        {lang === 'hi' ? 'Google से जारी रखें' : 'Continue with Google'}
      </button>

      <div className="border-t border-[var(--ak-border)] pt-3">
        <button
          type="button"
          onClick={() => {
            setShowEmailForm((v) => !v);
            setError('');
            setNotice('');
          }}
          className="w-full text-xs font-semibold text-[var(--ak-brand)] hover:underline inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <KeyRound className="w-3.5 h-3.5" />
          {showEmailForm
            ? lang === 'hi' ? 'ईमेल विकल्प छुपाएँ' : 'Hide Email / Password Option'
            : lang === 'hi' ? 'ईमेल व पासवर्ड / रीसेट उपयोग करें' : 'Use Email & Password / Reset'}
        </button>

        {showEmailForm && (
          <form onSubmit={handleSubmitEmail} className="mt-4 space-y-3">
            {mode === 'customer' && (
              <div className="flex items-center gap-1 bg-[var(--ak-surface-alt)] p-1 rounded-xl text-xs font-semibold">
                {(['login', 'register', 'reset'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSubMode(m);
                      setError('');
                      setNotice('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg cursor-pointer transition ${
                      subMode === m ? 'bg-[var(--ak-surface)] text-[var(--ak-ink)] shadow-sm' : 'text-[var(--ak-ink-muted)]'
                    }`}
                  >
                    {m === 'login'
                      ? lang === 'hi' ? 'लॉगिन' : 'Login'
                      : m === 'register'
                        ? lang === 'hi' ? 'रजिस्टर' : 'Register'
                        : lang === 'hi' ? 'रीसेट' : 'Reset'}
                  </button>
                ))}
              </div>
            )}
            {mode === 'admin' && (
              <div className="flex items-center gap-1 bg-[var(--ak-surface-alt)] p-1 rounded-xl text-xs font-semibold">
                {(['login', 'reset'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSubMode(m);
                      setError('');
                      setNotice('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg cursor-pointer transition ${
                      subMode === m ? 'bg-[var(--ak-surface)] text-[var(--ak-ink)] shadow-sm' : 'text-[var(--ak-ink-muted)]'
                    }`}
                  >
                    {m === 'login'
                      ? lang === 'hi' ? 'एडमिन लॉगिन' : 'Admin Login'
                      : lang === 'hi' ? 'पासवर्ड रीसेट' : 'Password Reset'}
                  </button>
                ))}
              </div>
            )}

            {subMode === 'register' && mode === 'customer' && (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'hi' ? 'पूरा नाम' : 'Full Name'}
                className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === 'hi' ? 'ईमेल पता' : 'Email address'}
              className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              required
            />
            {subMode !== 'reset' && (
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={lang === 'hi' ? 'पासवर्ड' : 'Password'}
                className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            )}

            <button
              type="submit"
              disabled={busy}
              className="ak-btn-purple w-full rounded-xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {subMode === 'reset'
                ? lang === 'hi' ? 'रीसेट लिंक भेजें' : 'Send Reset Link'
                : subMode === 'register'
                  ? lang === 'hi' ? 'ग्राहक खाता बनाएँ' : 'Create Customer Account'
                  : lang === 'hi' ? 'ईमेल से लॉगिन करें' : 'Sign In with Email'}
            </button>
          </form>
        )}
      </div>

      {notice && (
        <div className="rounded-xl bg-[var(--ak-ok-soft)] text-[var(--ak-ok)] px-3.5 py-2.5 text-xs font-medium flex items-start gap-2">
          <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[var(--ak-bad-soft)] text-[var(--ak-bad)] px-3.5 py-2.5 text-xs font-medium leading-relaxed">
          {error}
        </div>
      )}

      {mode === 'admin' && (
        <p className="text-[11px] text-center text-[var(--ak-ink-soft)]">
          {lang === 'hi'
            ? 'प्राथमिक अधिकृत ईमेल: wonderworldadmin@gmail.com (अतिरिक्त एडमिन केवल स्वामी द्वारा जोड़े जा सकते हैं)'
            : 'Initial owner account: wonderworldadmin@gmail.com (additional admins can only be granted by owner)'}
        </p>
      )}
    </div>
  );
};

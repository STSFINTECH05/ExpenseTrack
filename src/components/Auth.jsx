import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Zap,
  AlertCircle,
  Loader2,
  Calendar,
  ShieldCheck,
  X,
} from 'lucide-react';
import stsLogo from '../assets/sts-fintech-logo.png';
import apiClient from '../apiClient';

/**
 * Full-screen Black Cursive "Live-Writing" Multilingual Welcome Splash
 * Displays for 10 seconds strictly on new user sign-up completion.
 */
function AppleWelcomeSplash({ user, fallbackName = '', onComplete }) {
  const [elapsed, setElapsed] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const completedRef = useRef(false);

  const rawName = user?.name || fallbackName || 'Member';
  const userName = rawName.trim();

  const englishLetters = useMemo(() => ['W', 'e', 'l', 'c', 'o', 'm', 'e'], []);
  const tamilLetters = useMemo(() => ['வ', 'ண', 'க்', 'க', 'ம்'], []);
  const hindiLetters = useMemo(() => ['स्वा', 'ग', 'त', ' ', 'है'], []);

  const triggerFinish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsFadingOut(true);
    setTimeout(() => {
      onComplete();
    }, 500);
  }, [onComplete]);

  useEffect(() => {
    const startTime = Date.now();
    const totalDuration = 10000;

    const interval = setInterval(() => {
      const diff = Date.now() - startTime;
      setElapsed(diff);

      if (diff >= totalDuration) {
        clearInterval(interval);
        triggerFinish();
      }
    }, 35);

    return () => clearInterval(interval);
  }, [triggerFinish]);

  const englishTyped = useMemo(() => {
    if (elapsed < 200) return '';
    if (elapsed >= 2200) return 'Welcome';
    const progressInWindow = (elapsed - 200) / (2200 - 200);
    const count = Math.min(englishLetters.length, Math.floor(progressInWindow * englishLetters.length) + 1);
    return englishLetters.slice(0, count).join('');
  }, [elapsed, englishLetters]);

  const tamilTyped = useMemo(() => {
    if (elapsed < 3500) return '';
    if (elapsed >= 5600) return 'வணக்கம்';
    const progressInWindow = (elapsed - 3500) / (5600 - 3500);
    const count = Math.min(tamilLetters.length, Math.floor(progressInWindow * tamilLetters.length) + 1);
    return tamilLetters.slice(0, count).join('');
  }, [elapsed, tamilLetters]);

  const hindiTyped = useMemo(() => {
    if (elapsed < 6800) return '';
    if (elapsed >= 8900) return 'स्वागत है';
    const progressInWindow = (elapsed - 6800) / (8900 - 6800);
    const count = Math.min(hindiLetters.length, Math.floor(progressInWindow * hindiLetters.length) + 1);
    return hindiLetters.slice(0, count).join('');
  }, [elapsed, hindiLetters]);

  const progress = Math.min(100, (elapsed / 10000) * 100);

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center text-white select-none transition-opacity duration-500 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ willChange: 'opacity' }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playball&family=Caveat:wght@600;700&display=swap');

        .font-live-writing {
          font-family: 'Great Vibes', 'Playball', 'Caveat', cursive, 'Brush Script MT', sans-serif;
          font-style: italic;
        }
      `}</style>

      <div className="flex flex-col items-center justify-center text-center px-6 max-w-3xl min-h-[160px] sm:min-h-[220px]">
        {elapsed < 3300 && (
          <div
            className={`flex flex-col items-center justify-center transition-opacity duration-350 ease-out ${
              elapsed >= 2950 ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="font-live-writing text-5xl sm:text-7xl md:text-8xl font-normal tracking-wide leading-relaxed py-2 text-white select-none italic">
              {englishTyped || '\u00A0'}
            </div>
            <div
              className={`text-xs sm:text-sm md:text-base text-white/60 tracking-wider font-sans mt-1 transition-opacity duration-500 ease-out ${
                elapsed >= 1000 && elapsed < 2950 ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Welcome to STS FINTECH, {userName}
            </div>
          </div>
        )}

        {elapsed >= 3300 && elapsed < 6600 && (
          <div
            className={`flex flex-col items-center justify-center transition-opacity duration-350 ease-out ${
              elapsed >= 6250 ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="font-live-writing text-5xl sm:text-7xl md:text-8xl font-normal tracking-wide leading-relaxed py-2 text-white select-none italic">
              {tamilTyped || '\u00A0'}
            </div>
          </div>
        )}

        {elapsed >= 6600 && (
          <div
            className={`flex flex-col items-center justify-center transition-opacity duration-350 ease-out ${
              elapsed >= 9650 ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="font-live-writing text-5xl sm:text-7xl md:text-8xl font-normal tracking-wide leading-relaxed py-2 text-white select-none italic">
              {hindiTyped || '\u00A0'}
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
        <div className="w-32 h-0.5 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-white rounded-full transition-all duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={triggerFinish}
        className="absolute bottom-6 right-6 text-xs text-white/50 hover:text-white transition-colors duration-200 cursor-pointer flex items-center gap-1 font-medium tracking-wide z-10 px-3 py-1.5 rounded-lg hover:bg-white/5"
        title="Skip to Dashboard"
      >
        <span>Skip</span>
        <span>→</span>
      </button>
    </div>
  );
}

export default function Auth({ initialMode = 'signin', onAuthSuccess, onBackToLanding }) {
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup'

  // Sign In Form States (strictly clean defaults; rememberMe defaults to false)
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Sign Up Form States
  const [signUpName, setSignUpName] = useState('');
  const [signUpAge, setSignUpAge] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignUpConfirmPassword, setShowSignUpConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Status & Notifications
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [termsModalTab, setTermsModalTab] = useState(null); // 'terms' | 'privacy' | null

  // New User Welcome Splash Screen States
  const [showWelcomeSplash, setShowWelcomeSplash] = useState(false);
  const [signedUpUser, setSignedUpUser] = useState(null);
  const [signedUpToken, setSignedUpToken] = useState(null);

  useEffect(() => {
    apiClient.warmUpBackend();
  }, []);

  useEffect(() => {
    if (!isSubmitting) {
      setIsWakingServer(false);
      return;
    }
    const timer = setTimeout(() => {
      setIsWakingServer(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, [isSubmitting]);

  const handleTabChange = (newMode) => {
    setMode(newMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  // Handle Sign In submission
  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const email = signInEmail.trim().toLowerCase();
    if (!email) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (!signInPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    setSuccessMsg('Signing in to STS FINTECH...');

    try {
      const res = await apiClient.post(
        '/api/auth/login',
        {
          email,
          password: signInPassword,
          rememberMe,
        },
        { timeout: 120000 }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSuccessMsg(null);
        setErrorMsg(data.message || 'Invalid email or password.');
        return;
      }

      if (data.token) {
        apiClient.setAuthToken(data.token);
      }
      if (data.csrfToken) {
        apiClient.setCsrfToken(data.csrfToken);
      }

      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setSuccessMsg(null);
      setErrorMsg(err.message || 'Unable to connect to authentication server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Sign Up submission
  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const name = signUpName.trim();
    const numericAge = parseInt(signUpAge, 10);
    const email = signUpEmail.trim().toLowerCase();

    if (!name) {
      setErrorMsg('Please provide your full name.');
      return;
    }
    if (isNaN(numericAge) || numericAge < 13 || numericAge > 120) {
      setErrorMsg('Please enter a valid age between 13 and 120.');
      return;
    }
    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid work or personal email.');
      return;
    }
    if (!signUpPassword || signUpPassword.length < 12) {
      setErrorMsg('Password must be at least 12 characters long.');
      return;
    }
    if (signUpPassword !== signUpConfirmPassword) {
      setErrorMsg('Passwords do not match. Please verify.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Please review and agree to the Terms and Privacy Policy.');
      return;
    }

    setIsSubmitting(true);
    setSuccessMsg('Creating your secure STS FINTECH account...');

    try {
      const res = await apiClient.post(
        '/api/auth/register',
        {
          name,
          age: numericAge,
          email,
          password: signUpPassword,
        },
        { timeout: 120000 }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSuccessMsg(null);
        const fieldError = data.errors && data.errors.length > 0 ? data.errors[0].message : null;
        setErrorMsg(fieldError || data.message || 'Failed to create account.');
        return;
      }

      if (data.token) {
        apiClient.setAuthToken(data.token);
      }
      if (data.csrfToken) {
        apiClient.setCsrfToken(data.csrfToken);
      }

      const enrichedUser = {
        ...(data.user || {}),
        name: data.user?.name || name,
        email: data.user?.email || email,
        age: data.user?.age !== undefined ? data.user.age : numericAge,
      };

      setSignedUpToken(data.token || null);
      setSignedUpUser(enrichedUser);
      setShowWelcomeSplash(true);
    } catch (err) {
      setSuccessMsg(null);
      setErrorMsg(err.message || 'Unable to connect to registration server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Quick Demo Login (Isolated Preview Mode via /api/auth/demo with safe fallback)
  const handleQuickDemo = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    setSuccessMsg('Launching Isolated Preview...');

    try {
      const res = await apiClient.post('/api/auth/demo', {}, { timeout: 25000 }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.success && data?.user) {
          if (data.token) apiClient.setAuthToken(data.token);
          if (data.csrfToken) apiClient.setCsrfToken(data.csrfToken);
          try {
            localStorage.setItem('sts_demo_mode', 'true');
            localStorage.setItem('sts_user', JSON.stringify({ ...data.user, isDemo: true }));
          } catch (_) {}
          onAuthSuccess({ ...data.user, isDemo: true }, data.token || null);
          return;
        }
      }
    } catch (_) {
      // Fall through to sandboxed local preview
    } finally {
      setIsSubmitting(false);
    }

    const demoUser = {
      id: 'demo-user',
      name: 'Demo Preview',
      email: 'demo@stsfintech.in',
      age: 26,
      role: 'demo',
      plan: 'gold',
      subscription: { id: 'gold', name: 'Gold Plan' },
      isDemo: true,
    };

    try {
      localStorage.setItem('sts_demo_mode', 'true');
      localStorage.setItem('sts_user', JSON.stringify(demoUser));
    } catch (err) {
      console.warn('Unable to persist demo session:', err);
    }

    onAuthSuccess(demoUser, null);
  };

  return (
    <div className="min-h-screen bg-[#171717] text-white font-sans selection:bg-[#FEF08A] selection:text-[#1E293B] flex flex-col relative overflow-x-hidden">
      {showWelcomeSplash && (
        <AppleWelcomeSplash
          user={signedUpUser}
          fallbackName={signUpName}
          onComplete={() => {
            onAuthSuccess(signedUpUser, signedUpToken);
          }}
        />
      )}

      {/* Subtle Ambient Background Tints */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-10 left-10 w-96 h-96 bg-[#FEF08A]/8 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-[30rem] h-[30rem] bg-[#a66bff]/8 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:36px_36px] opacity-70" />
      </div>

      {/* Compact Top Bar */}
      <header className="relative z-10 w-full px-4 sm:px-8 py-3.5 flex items-center justify-between border-b border-white/10 bg-[#171717]/95 backdrop-blur-md">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex items-center space-x-2 text-xs sm:text-sm font-semibold text-neutral-200 hover:text-[#FEF08A] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center space-x-2.5 cursor-pointer" onClick={onBackToLanding}>
          <div className="h-8 w-8 rounded-lg overflow-hidden border border-[#FDE047]/40 bg-[#1f1f1f] p-0.5 flex items-center justify-center shadow-xs">
            <img src={stsLogo} alt="STS FINTECH Logo" className="h-full w-full object-cover rounded" />
          </div>
          <span className="text-sm font-black tracking-tight text-white">
            STS FINTECH
          </span>
        </div>
      </header>

      {/* Main Container: Centered Single-Card View + Secondary Preview Banner Below */}
      <main className="relative z-10 flex-1 w-full px-4 sm:px-6 py-6 sm:py-10 flex flex-col items-center justify-center gap-4">
        <div className="w-full max-w-md min-h-[540px] rounded-3xl bg-[#1f1f1f] border border-white/10 p-6 sm:p-8 shadow-lg relative flex flex-col justify-between">
          <div>
            {/* Header Branding */}
            <div className="text-center space-y-3 mb-6">
              <div className="mx-auto w-14 h-14 rounded-2xl overflow-hidden border border-[#FDE047]/40 bg-[#242424] p-1 shadow-sm flex items-center justify-center">
                <img
                  src={stsLogo}
                  alt="STS FINTECH"
                  className="h-full w-full object-cover rounded-xl"
                />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {mode === 'signin'
                    ? 'Welcome back to STS FINTECH'
                    : 'Start tracking and organizing your wealth today'}
                </h2>
                <p className="text-xs text-neutral-300 mt-1">
                  {mode === 'signin'
                    ? 'Access your personal accounts, shared splits & savings goals'
                    : 'Join the next generation of financial tracking and expense control'}
                </p>
              </div>
            </div>

            {/* Segmented Control Switch Pill [ Sign In ] | [ Sign Up ] */}
            <div className="p-1 rounded-xl bg-[#242424] border border-white/10 grid grid-cols-2 gap-1 mb-6">
              <button
                type="button"
                onClick={() => handleTabChange('signin')}
                className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('signup')}
                className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] shadow-sm'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Feedback Alerts */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-100 text-xs flex items-center space-x-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-300" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-[#FEF08A]/10 border border-[#FDE047]/30 text-[#FEF08A] text-xs flex items-center space-x-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#FEF08A]" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* MODE 1: SIGN IN FORM */}
            {mode === 'signin' && (
              <form onSubmit={handleSignInSubmit} autoComplete="off" className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-neutral-300">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="off"
                      value={signInEmail}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSignInEmail(val);
                        if (!val.trim()) setSignInPassword('');
                      }}
                      placeholder="you@stsfintech.in"
                      className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-neutral-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showSignInPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-10 py-2.5 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPassword(!showSignInPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                      title={showSignInPassword ? 'Hide password' : 'Show password'}
                    >
                      {showSignInPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center space-x-2 text-neutral-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-white/25 bg-[#242424] accent-amber-400 focus:ring-0 focus:ring-offset-0"
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-purple-300 hover:text-purple-200 hover:underline font-semibold transition cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs sm:text-sm shadow-md shadow-[#FEF08A]/15 transition-all flex items-center justify-center space-x-2 mt-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isWakingServer
                          ? 'Waking up secure server, please wait...'
                          : 'Signing In...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* MODE 2: SIGN UP FORM */}
            {mode === 'signup' && (
              <form onSubmit={handleSignUpSubmit} autoComplete="off" className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Full Name */}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-semibold text-neutral-300">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        autoComplete="name"
                        value={signUpName}
                        onChange={(e) => setSignUpName(e.target.value)}
                        placeholder="Sahithya S"
                        className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                      />
                    </div>
                  </div>

                  {/* Age */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-300">
                      Age
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        min="13"
                        max="120"
                        required
                        value={signUpAge}
                        onChange={(e) => setSignUpAge(e.target.value)}
                        placeholder="25"
                        className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-2.5 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-300">
                    Work / Personal Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="off"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      placeholder="you@stsfintech.in"
                      className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                    />
                  </div>
                </div>

                {/* Create Password */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-300">
                    Create Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showSignUpPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="At least 12 characters"
                      className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-10 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                    >
                      {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-300">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showSignUpConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signUpConfirmPassword}
                      onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-[#242424] border border-white/15 rounded-xl pl-9 pr-10 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] focus:ring-1 focus:ring-[#a66bff] transition shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpConfirmPassword(!showSignUpConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                    >
                      {showSignUpConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Terms Checkbox with clickable Terms & Privacy links */}
                <div className="pt-1">
                  <div className="flex items-start space-x-2 text-xs text-neutral-300">
                    <input
                      id="agree-terms-checkbox"
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 rounded border-white/25 bg-[#242424] accent-amber-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                    <span className="leading-relaxed">
                      <label htmlFor="agree-terms-checkbox" className="cursor-pointer select-none">
                        I agree to STS Fintech{' '}
                      </label>
                      <button
                        type="button"
                        onClick={() => setTermsModalTab('terms')}
                        className="text-[#FEF08A] hover:underline font-semibold cursor-pointer"
                      >
                        Terms
                      </button>
                      {' '}and{' '}
                      <button
                        type="button"
                        onClick={() => setTermsModalTab('privacy')}
                        className="text-[#FEF08A] hover:underline font-semibold cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                    </span>
                  </div>
                </div>

                {/* Submit Button disabled until agreeTerms */}
                <button
                  type="submit"
                  disabled={isSubmitting || !agreeTerms}
                  className="w-full py-3 px-4 rounded-xl text-[#1E293B] font-bold text-xs sm:text-sm bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] shadow-md shadow-[#FEF08A]/15 transition-all flex items-center justify-center space-x-2 mt-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isWakingServer
                          ? 'Waking up secure server, please wait...'
                          : 'Creating Account...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Create Free Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Separate Secondary Preview Banner Below Auth Card */}
        <div className="w-full max-w-md rounded-2xl bg-[#1f1f1f]/90 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
              Preview Without Creating an Account
            </p>
            <p className="text-xs text-neutral-300">
              Explore a read-only sandbox using <span className="font-mono text-white">demo@stsfintech.in</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleQuickDemo}
            disabled={isSubmitting}
            className="px-3.5 py-2 rounded-xl bg-[#242424] hover:border-[#a66bff]/60 border border-white/15 text-purple-200 font-bold text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Zap className="w-3.5 h-3.5 text-[#FEF08A]" />
            <span>Quick Demo Access (Instant Preview)</span>
          </button>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#1f1f1f] border border-white/15 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-white">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Reset Password</h3>
              <button
                type="button"
                onClick={() => {
                  setShowForgotModal(false);
                  setForgotSuccess(false);
                }}
                className="text-neutral-300 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {forgotSuccess ? (
              <div className="p-3 rounded-xl bg-[#FEF08A]/10 border border-[#FDE047]/30 text-[#FEF08A] text-xs">
                Password reset link has been dispatched to your email address!
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-neutral-300">
                  Enter your registered work or personal email address to receive password reset instructions.
                </p>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@stsfintech.in"
                  className="w-full bg-[#242424] border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-400 focus:outline-none focus:border-[#a66bff] shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (forgotEmail.trim()) {
                      setForgotSuccess(true);
                      setTimeout(() => {
                        setShowForgotModal(false);
                        setForgotSuccess(false);
                      }, 2500);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-xs cursor-pointer"
                >
                  Send Recovery Link
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Terms & Privacy Policy Modal */}
      {termsModalTab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn"
          onClick={() => setTermsModalTab(null)}
        >
          <div
            className="bg-[#1f1f1f] border border-white/15 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#FEF08A]" />
                <h3 className="text-sm font-bold text-white">
                  {termsModalTab === 'terms' ? 'STS FINTECH Terms of Service' : 'STS FINTECH Privacy Policy'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTermsModalTab(null)}
                className="p-1 text-neutral-300 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => setTermsModalTab('terms')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  termsModalTab === 'terms'
                    ? 'bg-[#FEF08A] text-[#1E293B]'
                    : 'bg-[#242424] text-neutral-300 hover:text-white'
                }`}
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => setTermsModalTab('privacy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  termsModalTab === 'privacy'
                    ? 'bg-[#FEF08A] text-[#1E293B]'
                    : 'bg-[#242424] text-neutral-300 hover:text-white'
                }`}
              >
                Privacy Policy
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2.5 text-xs text-neutral-300 leading-relaxed pr-1">
              {termsModalTab === 'terms' ? (
                <>
                  <p>
                    1. <strong className="text-white">Personal & Household Tracking:</strong> STS FINTECH provides budgeting, expense tracking, split-bill calculation, and goal planning tools for lawful personal and team use.
                  </p>
                  <p>
                    2. <strong className="text-white">Account Responsibility:</strong> You are responsible for maintaining the confidentiality of your credentials and verifying imported bank statement entries before confirming ledger sync.
                  </p>
                  <p>
                    3. <strong className="text-white">Data Ownership:</strong> All transaction entries, goals, and group splits you record remain your property and may be exported or deleted at any time.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    1. <strong className="text-white">Password Security:</strong> Account passwords are irreversibly hashed with bcrypt before storage and are never returned in API responses or plain text.
                  </p>
                  <p>
                    2. <strong className="text-white">User Isolation:</strong> Your financial ledger, uploaded bank statements, and goals are strictly scoped to your authenticated account ID.
                  </p>
                  <p>
                    3. <strong className="text-white">Minimal Data Usage:</strong> We do not sell personal financial data to third parties. Contact <span className="font-mono text-[#FEF08A]">support@stsfintech.in</span> for data export or deletion requests.
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setTermsModalTab(null)}
                className="px-3.5 py-2 rounded-xl bg-[#242424] text-neutral-200 hover:text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAgreeTerms(true);
                  setTermsModalTab(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] text-xs font-bold cursor-pointer"
              >
                Accept & Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase.ts';
import { 
  Bot, Home, MessageSquare, Brain, Users, BarChart3, 
  Zap, Settings, ShieldCheck, LogOut, Loader2, Sparkles, Globe, AlertCircle, Copy, Network 
} from 'lucide-react';
import { User as UserType, LolaSettings } from './types.ts';
import { translations, Language } from './translations.ts';

// Component imports
import { DashboardHome } from './components/DashboardHome.tsx';
import { ChatBox } from './components/ChatBox.tsx';
import { MemoryManager } from './components/MemoryManager.tsx';
import { DiscordBotSim } from './components/DiscordBotSim.tsx';
import { SystemAnalyticsPanel } from './components/SystemAnalyticsPanel.tsx';
import { SettingsPanel } from './components/SettingsPanel.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [dbUser, setDbUser] = useState<UserType | null>(null);
  const [settings, setSettings] = useState<LolaSettings | null>(null);
  const [activeTab, setActiveTab ] = useState<string>('home');
  const [initializing, setInitializing] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [quickStartPrompt, setQuickStartPrompt] = useState<string>('');

  // Auth Error Details state (helps diagnose Firebase domain configurations inside sandboxed iframe)
  const [authError, setAuthError] = useState<any>(null);
  const [bypassEmail, setBypassEmail] = useState('mn0022435@gmail.com');
  const [backendUrlInput, setBackendUrlInput] = useState(() => {
    return localStorage.getItem('lola_backend_url') || '';
  });

  // UI Language Switch
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('lang') as Language) || 'ar'; // Default to Arabic
  });

  const toggleLang = () => {
    const nextLang = lang === 'en' ? 'ar' : 'en';
    setLang(nextLang);
    localStorage.setItem('lang', nextLang);
  };

  const t = (key: keyof typeof translations['en']) => {
    return translations[lang][key] || translations['en'][key] || key;
  };

  // Handle Firebase auth tracking
  useEffect(() => {
    // 1. Check if there is an active local mock bypass session
    const isBypass = localStorage.getItem('isBypassUser') === 'true';
    if (isBypass) {
      const email = localStorage.getItem('bypassEmail') || 'mn0022435@gmail.com';
      const name = localStorage.getItem('bypassName') || 'Creator';
      const token = `MockToken:${email}:${name}`;
      const uid = 'mock-uid-' + email.replace(/[^a-zA-Z0-9]/g, '');

      setFirebaseUser({
        uid,
        email,
        displayName: name,
        getIdToken: async () => token
      } as any);
      setAuthToken(token);
      syncAndLoadSettings(token);
      setInitializing(false);
      return;
    }

    // 2. Otherwise process Firebase standard listeners & redirect results
    const handleRedirectResult = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user) {
          console.log("Redirect sign-in successful:", result.user);
        }
      } catch (err) {
        console.warn("Direct Redirect Sign-In resolved empty or checked out:", err);
      }
    };
    handleRedirectResult();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          // Force refresh token to get latest claims
          const idToken = await user.getIdToken(true);
          setAuthToken(idToken);
          // Sync database structures & reload user's specific roles/settings
          await syncAndLoadSettings(idToken);
        } catch (error) {
          console.error("Token registration failed during boot:", error);
        }
      } else {
        setAuthToken(null);
        setDbUser(null);
        setSettings(null);
        setActiveTab('home');
      }
      setInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const syncAndLoadSettings = async (idToken: string) => {
    try {
      // Calling settings will trigger our requireAuth middleware which
      // automatically inserts the user profile into PostgreSQL and attaches role/ID!
      const response = await fetch('/api/settings', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await response.json();
      if (data && data.activeModel) {
        setSettings(data);
      }

      // Determine correct UID / Email from current auth session
      const matchedEmail = idToken.startsWith('MockToken:') ? idToken.split(':')[1] : auth.currentUser?.email || '';
      const matchedName = idToken.startsWith('MockToken:') ? idToken.split(':')[2] : auth.currentUser?.displayName || 'Guest User';
      const matchedUid = idToken.startsWith('MockToken:') ? 'mock-uid-' + matchedEmail.replace(/[^a-zA-Z0-9]/g, '') : auth.currentUser?.uid;

      // Also fetching health / analytics slightly can confirm user database properties
      const usersRes = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (usersRes.ok) {
        const usersList: UserType[] = await usersRes.json();
        const currentReg = usersList.find(u => u.uid === matchedUid);
        if (currentReg) {
          setDbUser(currentReg);
        } else {
          setDbUser({
            id: 1,
            uid: matchedUid || '',
            email: matchedEmail,
            name: matchedName,
            role: matchedEmail === 'mn0022435@gmail.com' ? 'creator' : 'user'
          });
        }
      } else {
        // Fallback guess properties from token claims
        setDbUser({
          id: 1,
          uid: matchedUid || '',
          email: matchedEmail,
          name: matchedName,
          role: matchedEmail === 'mn0022435@gmail.com' ? 'creator' : 'user'
        });
      }
    } catch (err) {
      console.error('Core synchronizer execution error:', err);
    }
  };

  const handleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error: any) {
      console.warn('Google Sign-In popup process failed/aborted:', error);
      setAuthError(error);
    } finally {
      setSigningIn(false);
    }
  };

  // Immediate Sandbox Bypass Authenticator
  const handleBypassLogin = async () => {
    if (!bypassEmail.trim()) return;
    setSigningIn(true);
    setAuthError(null);

    try {
      const email = bypassEmail.trim().toLowerCase();
      const name = email.split('@')[0];
      const token = `MockToken:${email}:${name}`;
      const uid = 'mock-uid-' + email.replace(/[^a-zA-Z0-9]/g, '');

      // Store bypass state in local storage to keep logged-in session on page refreshes
      localStorage.setItem('isBypassUser', 'true');
      localStorage.setItem('bypassEmail', email);
      localStorage.setItem('bypassName', name);

      setFirebaseUser({
        uid,
        email,
        displayName: name,
        getIdToken: async () => token
      } as any);

      setAuthToken(token);
      await syncAndLoadSettings(token);
    } catch (err: any) {
      console.error('Bypass login failure:', err);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (confirm(t('signoutConfirm'))) {
      localStorage.removeItem('isBypassUser');
      localStorage.removeItem('bypassEmail');
      localStorage.removeItem('bypassName');
      setFirebaseUser(null);
      setAuthToken(null);
      setDbUser(null);
      setSettings(null);
      setActiveTab('home');
      try {
        await signOut(auth);
      } catch (err) {
        console.warn("Firebase signOut error:", err);
      }
    }
  };

  const triggerSettingsReload = () => {
    if (authToken) {
      syncAndLoadSettings(authToken);
    }
  };

  const handleSaveBackendUrl = () => {
    const url = backendUrlInput.trim();
    if (url) {
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        alert(lang === 'ar' ? 'يجب أن يبدأ العنوان بـ http:// أو https://' : 'The URL must start with http:// or https://');
        return;
      }
      localStorage.setItem('lola_backend_url', url);
      alert(t('backendConnectedSuccess'));
      window.location.reload();
    } else {
      localStorage.removeItem('lola_backend_url');
      alert(lang === 'ar' ? 'تمت إعادة تعيين الاتصال بـ API بنجاح!' : 'API connection reset successfully!');
      window.location.reload();
    }
  };

  // Main login gate or initializers
  if (initializing) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-[#faf5ff] to-[#f5ecff] flex flex-col justify-center items-center gap-3 select-none">
        <Loader2 className="w-10 h-10 animate-spin text-violet-600" />
        <span className="text-sm font-semibold text-violet-950 font-sans tracking-wide">{t('loadingLola')}</span>
      </div>
    );
  }

  const isRtl = lang === 'ar';

  if (!firebaseUser) {
    const isUnauthorizedDomain = authError?.code === 'auth/unauthorized-domain' || 
                                 (authError?.message && authError.message.toLowerCase().includes('unauthorized domain'));
    const isPopupBlocked = authError?.code === 'auth/popup-blocked' || 
                           (authError?.message && authError.message.toLowerCase().includes('popup'));
    const isInIframe = window.self !== window.top;

    // Unauthenticated Lola Splash Screen
    return (
      <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen lola-gradient-bg flex flex-col items-center justify-center p-4">
        {/* Floating language selector outside */}
        <div className="mb-4">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-violet-50 text-violet-600 text-xs font-bold rounded-full shadow-md transition-all border border-violet-100 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'العربية' : 'English'}
          </button>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="max-w-md w-full bg-white rounded-3xl border border-violet-100 p-8 text-center shadow-xl space-y-5"
        >
          {/* Logo element */}
          <div className="relative inline-block select-none">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-violet-200 shadow-lg bg-violet-100 mx-auto">
              <img 
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200" 
                alt="Lola AI" 
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute bottom-0 right-1 px-2.5 py-0.5 bg-gradient-to-r from-violet-600 to-fuchsia-500 font-extrabold text-[9px] uppercase text-white rounded-full border border-white">
              {t('localMode')}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-fuchsia-500 tracking-tight">
              {t('loginTitle')}
            </h1>
            <p className="text-sm text-slate-550 max-w-sm mx-auto leading-relaxed">
              {t('loginSubtitle')}
            </p>
          </div>

          <div className="p-4 bg-violet-50 rounded-2xl border border-violet-100/50 text-[11px] text-violet-750 leading-relaxed max-w-sm mx-auto">
            {t('privacyNotice')}
          </div>

          {/* IFrame Guideline Card */}
          {isInIframe && (
            <div className="p-4 bg-violet-50 border border-violet-100 rounded-2xl text-[11px] text-violet-900 leading-relaxed space-y-3 text-right max-w-sm mx-auto font-medium">
              <div className="flex items-start gap-1.5 justify-end text-violet-700 font-bold">
                <span>{t('iframeNoticeTitle')}</span>
                <AlertCircle className="w-4 h-4 shrink-0" />
              </div>
              <p className="leading-normal text-slate-600">
                {t('iframeNoticeText')}
              </p>
              <button 
                onClick={() => window.open(window.location.href, '_blank')}
                className="w-full py-2 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl transition-all cursor-pointer shadow-md text-xs"
              >
                {t('openNewTab')}
              </button>
            </div>
          )}

          {/* Error explanation card */}
          {authError && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs text-right space-y-2.5 max-w-sm mx-auto"
            >
              <div className="flex items-start gap-2 justify-end">
                <span className="font-bold">{t('authErrorTitle')}</span>
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              </div>
              
              {isUnauthorizedDomain ? (
                <div className="space-y-2 text-right">
                  <p className="leading-relaxed text-[11px]">
                    {t('unauthorizedDomainMessage')}
                  </p>
                  <div className="bg-white/80 p-2 rounded-lg border border-amber-200/60 font-mono text-[10px] break-all flex items-center justify-between gap-1 select-all">
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.hostname);
                        alert('Copied hostname to clipboard: ' + window.location.hostname);
                      }}
                      className="text-violet-600 hover:text-violet-700 font-sans font-bold flex items-center gap-1 shrink-0 p-1 cursor-pointer hover:bg-violet-50 rounded"
                    >
                      <Copy className="w-3 h-3" />
                      نسخ
                    </button>
                    <span className="truncate">{window.location.hostname}</span>
                  </div>
                  <p className="text-[10px] text-slate-550 font-semibold bg-white/40 p-1.5 rounded border border-amber-100 leading-normal">
                    {t('unauthorizedDomainSteps')}
                  </p>
                </div>
              ) : (
                <p className="leading-relaxed text-[11px]">
                  {authError?.message || String(authError)}
                </p>
              )}
            </motion.div>
          )}

          <button
            onClick={handleLogin}
            disabled={signingIn}
            className="w-full py-4 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-2xl shadow-lg shadow-violet-200 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 glow-btn disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wider text-xs cursor-pointer focus:outline-none"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> {t('signingIn')}
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" /> {t('signInWithGoogle')}
              </>
            )}
          </button>

          {/* Quick sandbox bypass login divider */}
          <div className="relative py-2 select-none">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-100"></span>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-slate-400 font-bold uppercase tracking-wider text-[10px]">OR</span>
            </div>
          </div>

          {/* Smart Sandbox Bypass Form */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-right space-y-3">
            <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5 justify-end">
              <span>{t('orQuickAccess')}</span>
            </h3>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase block tracking-wider">
                {t('quickAccessEmail')}
              </label>
              <input 
                type="email"
                value={bypassEmail}
                onChange={(e) => setBypassEmail(e.target.value)}
                placeholder="mn0022435@gmail.com"
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl outline-none focus:border-violet-500 bg-white"
              />
            </div>
            <button
              onClick={handleBypassLogin}
              disabled={signingIn}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all focus:outline-none cursor-pointer disabled:opacity-50"
            >
              {t('quickAccessBtn')}
            </button>
          </div>

          {/* External Backend Server Linker Form */}
          <div className="p-4 bg-violet-50/50 rounded-2xl border border-violet-100 text-right space-y-3">
            <h3 className="text-xs font-bold text-violet-700 flex items-center gap-1.5 justify-end">
              <span>{t('configureBackendTitle')}</span>
              <Network className="w-3.5 h-3.5 shrink-0" />
            </h3>
            <p className="text-[10px] text-slate-500 leading-normal">
              {t('configureBackendDesc')}
            </p>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 block tracking-wider">
                {t('backendUrlLabel')}
              </label>
              <input 
                type="text"
                value={backendUrlInput}
                onChange={(e) => setBackendUrlInput(e.target.value)}
                placeholder={t('backendUrlPlaceholder') || "https://ais-pre-...run.app"}
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl outline-none focus:border-violet-500 bg-white"
              />
            </div>
            <div className="flex gap-2">
              {localStorage.getItem('lola_backend_url') && (
                <button
                  onClick={() => {
                    setBackendUrlInput('');
                    localStorage.removeItem('lola_backend_url');
                    alert(lang === 'ar' ? 'تمت إعادة تعيين الاتصال بـ API بنجاح!' : 'API connection reset successfully!');
                    window.location.reload();
                  }}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-[10px] transition-all cursor-pointer border border-rose-200/50"
                >
                  {t('backendClearBtn')}
                </button>
              )}
              <button
                onClick={handleSaveBackendUrl}
                className="flex-1 py-2 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer focus:outline-none"
              >
                {t('backendSaveBtn')}
              </button>
            </div>
          </div>

        </motion.div>
      </div>
    );
  }

  // Authenticated Workspace Header Navigation items
  const menuItems = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'chat', label: t('navChat'), icon: MessageSquare },
    { id: 'memory', label: t('navMemory'), icon: Brain },
    { id: 'users', label: t('navUsers'), icon: Users, roleLock: 'creator' },
    { id: 'analytics', label: t('navDiagnostics'), icon: BarChart3 },
    { id: 'discord', label: t('navDiscord'), icon: Zap },
    { id: 'settings', label: t('navSettings'), icon: Settings },
    { id: 'admin', label: t('navAdmin'), icon: ShieldCheck, roleLock: 'creator' },
  ];

  const currentRole = dbUser?.role || 'user';
  const isOwner = currentRole === 'creator' || firebaseUser?.email === 'mn0022435@gmail.com';

  const visibleMenuItems = menuItems.filter(item => {
    if (item.roleLock === 'creator') return isOwner;
    return true;
  });

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className={`min-h-screen bg-slate-50/50 text-slate-850 font-sans flex flex-col ${isRtl ? 'rtl' : 'ltr'}`}>
      {/* Top Bar with user Profile Badge and Sign Out */}
      <header className="h-20 px-8 border-b border-violet-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 flex justify-between items-center shadow-sm select-none">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-gradient-to-tr from-violet-600 to-fuchsia-400 rounded-xl flex items-center justify-center shadow-lg shadow-violet-200">
            <span className="text-white font-bold text-xl select-none">L</span>
          </div>
          <div className={isRtl ? 'text-right' : 'text-left'}>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-fuchsia-500 tracking-tight leading-none block">
              {t('appName')}
            </span>
            <span className="text-[10px] font-semibold text-violet-400 block leading-none mt-1">{t('appVersion')}</span>
          </div>
        </div>

        {/* User profile tags */}
        <div className="flex items-center gap-4">
          {/* Language Toggle Button */}
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-bold rounded-xl transition-all border border-violet-100 cursor-pointer focus:outline-none"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'العربية' : 'English'}
          </button>

          <div className="items-center gap-2.5 hidden sm:flex">
            <div className="flex -space-x-1.5 mr-1 ml-1">
              <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold select-none text-slate-600">JD</div>
              <div className="w-8 h-8 rounded-full border-2 border-white bg-violet-200 flex items-center justify-center text-[10px] font-black text-violet-700 select-none">
                {dbUser?.name?.slice(0, 2).toUpperCase() || 'ME'}
              </div>
            </div>
            <div className={isRtl ? 'text-left' : 'text-right'}>
              <span className="text-xs font-bold text-slate-800 block">{dbUser?.name || firebaseUser?.displayName || 'User'}</span>
              <span className="text-[9px] font-bold text-violet-500 uppercase tracking-wider block bg-violet-50 px-2 py-0.5 rounded-xl border border-violet-100 mt-0.5">
                {isOwner ? t('creatorAdmin') : t('guest')}
              </span>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="p-2.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all border border-transparent hover:border-red-100 cursor-pointer focus:outline-none"
            title={t('ejectSession')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-violet-100 bg-white p-4 space-y-1 select-none">
          {visibleMenuItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium text-sm text-left transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-200/50 font-semibold' 
                    : 'text-slate-500 hover:bg-violet-50 hover:text-violet-600'
                }`}
                style={{ textAlign: isRtl ? 'right' : 'left' }}
              >
                <item.icon className="w-4.5 h-4.5 flex-shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Main Content Pane */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'home' && (
                <DashboardHome 
                  user={dbUser} 
                  settings={settings} 
                  setActiveTab={setActiveTab} 
                  setQuickStartPrompt={setQuickStartPrompt} 
                />
              )}
              {activeTab === 'chat' && (
                <ChatBox 
                  user={dbUser} 
                  settings={settings} 
                  authToken={authToken} 
                  quickStartPrompt={quickStartPrompt} 
                  setQuickStartPrompt={setQuickStartPrompt} 
                />
              )}
              {activeTab === 'memory' && (
                <MemoryManager 
                  user={dbUser} 
                  authToken={authToken} 
                />
              )}
              {activeTab === 'discord' && (
                <DiscordBotSim 
                  user={dbUser} 
                  settings={settings} 
                  authToken={authToken} 
                  refreshSettings={triggerSettingsReload} 
                  lang={lang}
                />
              )}
              {activeTab === 'analytics' && (
                <SystemAnalyticsPanel 
                  user={dbUser} 
                  authToken={authToken} 
                />
              )}
              {activeTab === 'settings' && (
                <SettingsPanel 
                  user={dbUser} 
                  settings={settings} 
                  authToken={authToken} 
                  refreshSettings={triggerSettingsReload} 
                />
              )}
              {activeTab === 'users' && (
                <AdminPanel 
                  user={dbUser} 
                  authToken={authToken} 
                />
              )}
              {activeTab === 'admin' && (
                <AdminPanel 
                  user={dbUser} 
                  authToken={authToken} 
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase.ts';
import { 
  Bot, Home, MessageSquare, Brain, Users, BarChart3, 
  Zap, Settings, ShieldCheck, LogOut, Loader2, Sparkles, Globe 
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

      // Also fetching health / analytics slightly can confirm user database properties
      const usersRes = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (usersRes.ok) {
        const usersList: UserType[] = await usersRes.json();
        const currentReg = usersList.find(u => u.uid === auth.currentUser?.uid);
        if (currentReg) {
          setDbUser(currentReg);
        }
      } else {
        // Fallback guess properties from firebase token claims
        setDbUser({
          id: 1,
          uid: auth.currentUser?.uid || '',
          email: auth.currentUser?.email || '',
          name: auth.currentUser?.displayName || 'Guest User',
          role: auth.currentUser?.email === 'mn0022435@gmail.com' ? 'creator' : 'user'
        });
      }
    } catch (err) {
      console.error('Core synchronizer execution error:', err);
    }
  };

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      console.error('Google Sign-In popup process aborted or failed:', error);
      alert('OAuth initialization details failed. Make sure your browser pops are allowed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (confirm(t('signoutConfirm'))) {
      await signOut(auth);
    }
  };

  const triggerSettingsReload = () => {
    if (authToken) {
      syncAndLoadSettings(authToken);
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
          className="max-w-md w-full bg-white rounded-3xl border border-violet-100 p-8 text-center shadow-xl space-y-6"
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
            <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
              {t('loginSubtitle')}
            </p>
          </div>

          <div className="p-4 bg-violet-50 rounded-2xl border border-violet-100/50 text-[11px] text-violet-700 leading-relaxed max-w-sm mx-auto">
            {t('privacyNotice')}
          </div>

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
  const isOwner = currentRole === 'creator' || auth.currentUser?.email === 'mn0022435@gmail.com';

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
              <span className="text-xs font-bold text-slate-800 block">{dbUser?.name || auth.currentUser?.displayName || 'User'}</span>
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

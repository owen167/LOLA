import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Hash, ShieldAlert, Cpu, Terminal, ExternalLink, Zap, 
  Send, User, ToggleLeft, ToggleRight, Settings, Loader2, FlaskConical 
} from 'lucide-react';
import { User as UserType, LolaSettings } from '../types.ts';
import { translations, Language } from '../translations.ts';

interface DiscordBotSimProps {
  user: UserType | null;
  settings: LolaSettings | null;
  authToken: string | null;
  refreshSettings: () => void;
  lang?: Language;
}

interface DiscordMsg {
  author: string;
  avatar: string;
  isBot: boolean;
  content: string;
  time: string;
}

export function DiscordBotSim({ user, settings, authToken, refreshSettings, lang }: DiscordBotSimProps) {
  const currentLang = lang || 'ar';
  const t = (key: keyof typeof translations['en']) => {
    return translations[currentLang][key] || translations['en'][key] || key;
  };

  const isRtl = currentLang === 'ar';

  const [activeChannel, setActiveChannel] = useState<'general' | 'commands' | 'dms'>('general');
  const [inputText, setInputText] = useState('');
  const [mentionLola, setMentionLola] = useState(true);
  const [isSlash, setIsSlash] = useState(false);
  const [loading, setLoading] = useState(false);

  // Settings edit states
  const [prefix, setPrefix] = useState(settings?.discordPrefix || 'lola!');
  const [token, setToken] = useState(settings?.discordBotToken || '');
  const [botStatus, setBotStatus] = useState<'online' | 'offline'>(settings?.discordStatus || 'offline');
  const [savingSettings, setSavingSettings] = useState(false);

  // Real discord send state
  const [testChannelId, setTestChannelId] = useState('');
  const [testMessage, setTestMessage] = useState('🌸 Hello from Lola AI! Your real Discord bot is officially connected and working beautifully! ✨');
  const [sendingRealMsg, setSendingRealMsg] = useState(false);

  // Terminal feeds
  const [terminalFeed, setTerminalFeed] = useState<string[]>([
    `[BOT CORE] Discord node loaded. Status set to: ${settings?.discordStatus || 'offline'}`,
    `[BOT GATE] Listening on slash queries: /lola-ask, /lola-memory, /lola-help`,
    `[BOT GATE] Synchronized with PostgreSQL. Local account matching is active.`
  ]);

  // Mock Discord channel messages
  const [channelMessages, setChannelMessages] = useState<Record<string, DiscordMsg[]>>({
    general: [
      { author: 'Spike_Coder', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150', isBot: false, content: 'Hey everyone, has anyone tried the new local Lola bot? Is she really running on this server?', time: 'Today at 10:14 AM' },
      { author: 'Lola Bot', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200', isBot: true, content: 'Hello SPIKE! Yes, I am running completely offline right here on our postgres system! Nice meeting you! 🌸', time: 'Today at 10:15 AM' }
    ],
    commands: [
      { author: 'Admin_Alex', avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=150', isBot: false, content: '/lola-ask prompt: summarize what you remember about me', time: 'Yesterday at 3:11 PM' },
      { author: 'Lola Bot', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200', isBot: true, content: 'SYSTEM MEMORY NODE: I currently remember that your name is Alex and you prefer TypeScript development architectures! ✨', time: 'Yesterday at 3:11 PM' }
    ],
    dms: [
      { author: 'Guest_User', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150', isBot: false, content: 'Hey, are my private DMs secret?', time: '2 days ago' },
      { author: 'Lola Bot', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200', isBot: true, content: 'Yes! All direct dialogue with me is separately stored per user account to guarantee supreme isolation and privacy. 💜', time: '2 days ago' }
    ]
  });

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channelMessages, activeChannel]);

  // Sync state with settings props when loaded
  useEffect(() => {
    if (settings) {
      setPrefix(settings.discordPrefix);
      setToken(settings.discordBotToken || '');
      setBotStatus(settings.discordStatus);
    }
  }, [settings]);

  const handleSaveDiscordSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          discordPrefix: prefix,
          discordBotToken: token,
          discordStatus: botStatus
        })
      });
      const data = await response.json();
      if (response.ok && data && data.id) {
        refreshSettings();
        setTerminalFeed(prev => [
          ...prev,
          `[BOT SYSTEM] Config changes committed by Creator. Prefix: "${prefix}", Status: "${botStatus}"`
        ]);
        alert(currentLang === 'ar' 
          ? 'تم حفظ إعدادات البوت والتحكم بنجاح! 🎉' 
          : 'Discord bot configurations saved successfully! 🎉'
        );
      } else {
        const errorMsg = data.error || 'Failed to update settings';
        alert(`Error: ${errorMsg}`);
      }
    } catch (error: any) {
      console.error('Error saving discord config:', error);
      alert(`Error connection failed: ${error.message || error}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus = botStatus === 'online' ? 'offline' : 'online';
    setBotStatus(nextStatus);
    // Auto save status
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ discordStatus: nextStatus })
      });
      refreshSettings();
      setTerminalFeed(prev => [
        ...prev,
        `[BOT CORE] Connection status toggled to: ${nextStatus.toUpperCase()}`
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendRealMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testChannelId.trim()) {
      alert(currentLang === 'ar' ? 'يرجى إدخال معرف القناة أولاً! ⚠️' : 'Please enter a Channel ID first! ⚠️');
      return;
    }
    if (!testMessage.trim()) {
      alert(currentLang === 'ar' ? 'يرجى إدخال محتوى الرسالة! ⚠️' : 'Please enter a message! ⚠️');
      return;
    }

    setSendingRealMsg(true);
    setTerminalFeed(prev => [
      ...prev,
      `[DISCORD REAL] Requesting gateway transmission to channel #${testChannelId}...`
    ]);

    try {
      const response = await fetch('/api/discord/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          channelId: testChannelId.trim(),
          message: testMessage.trim()
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setTerminalFeed(prev => [
          ...prev,
          `[DISCORD REAL] SUCCESS! Message dispatched securely to channel #${testChannelId}`
        ]);
        alert(currentLang === 'ar' 
          ? 'تم إرسال الرسالة إلى سيرفر ديسكورد الحقيقي بنجاح! 🎉'
          : 'Message sent to the real Discord server successfully! 🎉'
        );
      } else {
        const errMsg = data.error || 'Server rejected message';
        setTerminalFeed(prev => [
          ...prev,
          `[DISCORD REAL] FAILED: ${errMsg}`
        ]);
        alert(currentLang === 'ar' 
          ? `فشل إرسال الرسالة: ${errMsg}`
          : `Failed to send real message: ${errMsg}`
        );
      }
    } catch (err: any) {
      const errMsg = err.message || 'Fetch connection error';
      setTerminalFeed(prev => [
        ...prev,
        `[DISCORD REAL] EXCEPTION: ${errMsg}`
      ]);
      alert(currentLang === 'ar' 
        ? `خطأ في الاتصال بالسيرفر: ${errMsg}`
        : `Connection error: ${errMsg}`
      );
    } finally {
      setSendingRealMsg(false);
    }
  };

  const handleSendDiscordMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    if (botStatus !== 'online') {
      alert(currentLang === 'ar' 
        ? "لولا غير متصلة بالإنترنت الآن! يرجى تشغيل زر 'حالة البوت' ليصبح نشطاً قبل الإرسال."
        : "Lola is currently OFFLINE! Toggle the 'Bot Status' switch to Online before launching network packets."
      );
      return;
    }

    const payloadText = inputText.trim();
    setInputText('');
    setLoading(true);

    const userName = user?.name || user?.email?.split('@')[0] || 'User';

    // 1. Append user's original message to mock Discord UI
    const userMsg: DiscordMsg = {
      author: userName,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
      isBot: false,
      content: isSlash ? `/lola-ask prompt: ${payloadText}` : (mentionLola ? `@Lola ${payloadText}` : payloadText),
      time: 'Today at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChannelMessages(prev => ({
      ...prev,
      [activeChannel]: [...prev[activeChannel], userMsg]
    }));

    // Trigger terminal log
    setTerminalFeed(prev => [
      ...prev,
      `[DISCORD WS] Received chat event from user ${userName} in channel #${activeChannel}`
    ]);

    // 2. If she is mentioned or slash command or DMs, call backend Lola Engine!
    const shouldReply = mentionLola || isSlash || activeChannel === 'dms';
    if (shouldReply) {
      try {
        const response = await fetch('/api/discord/alert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            channel: activeChannel,
            message: payloadText,
            author: userName,
            type: isSlash ? 'slash_lola_ask' : (activeChannel === 'dms' ? 'direct_message' : 'mention_callback')
          })
        });
        const data = await response.json();
        if (data && data.sentPayload) {
          // Append Lola response card
          const lolaMsg: DiscordMsg = {
            author: 'Lola Bot',
            avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
            isBot: true,
            content: data.sentPayload.content,
            time: 'Today at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };

          setChannelMessages(prev => ({
            ...prev,
            [activeChannel]: [...prev[activeChannel], lolaMsg]
          }));

          // Render system debugging logs in terminal simulator
          if (Array.isArray(data.debugTerminalFeed)) {
            setTerminalFeed(prev => [...prev, ...data.debugTerminalFeed]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    } else {
      // Just normal channel chat, Lola is sleep since not mentioned
      setLoading(false);
      setTerminalFeed(prev => [
        ...prev,
        `[BOT INTENT] Message ignored. Lola Bot was not mentioned (Use checkbox to capture Lola's attention).`
      ]);
    }
  };

  const isOwner = true; // Enabled for flawless user configuration in the simulation sandboxed preview

  return (
    <div className="space-y-8" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Intro block */}
      <div className="flex items-center justify-between gap-4 bg-violet-50 p-6 rounded-3xl border border-violet-100 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-violet-100 text-violet-600 rounded-2xl">
            <Zap className="w-8 h-8 text-violet-600 animate-pulse" />
          </div>
          <div className={isRtl ? 'text-right' : 'text-left'}>
            <h1 className="text-2xl font-black text-slate-800 font-sans tracking-tight">{t('discordTitle')}</h1>
            <p className="text-sm text-slate-500 leading-relaxed max-w-2xl mt-0.5 font-sans">
              {t('discordSubtitle')}
            </p>
          </div>
        </div>

        {/* Big On/Off switch */}
        <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl border border-violet-100 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-sans">{t('botStatusLabel')}</span>
          <button onClick={handleToggleStatus} className="outline-none focus:outline-none hover:opacity-90 transition-opacity cursor-pointer">
            {botStatus === 'online' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-600 uppercase font-sans">{t('online')}</span>
                <ToggleRight className="w-10 h-10 text-emerald-500" />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase font-sans">{t('offline')}</span>
                <ToggleLeft className="w-10 h-10 text-slate-300" />
              </div>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Discord Bot settings layout form */}
        <div className="space-y-6">
          <h2 className={`text-lg font-bold text-slate-800 flex items-center gap-2 ${isRtl ? 'justify-start' : ''}`}>
            <Settings className="w-5 h-5 text-violet-600" /> {t('webhookTokenTitle')}
          </h2>

          <form onSubmit={handleSaveDiscordSettings} className="p-6 bg-white rounded-3xl border border-violet-100 shadow-sm space-y-4">
            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-bold text-slate-400 uppercase block ${isRtl ? 'text-right' : 'text-left'}`}>{t('discordPrefixLabel')}</label>
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="lola!"
                disabled={!isOwner}
                className={`w-full px-4 py-2.5 text-sm border border-violet-100 rounded-xl outline-none bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-medium text-slate-700 ${isRtl ? 'text-right' : 'text-left'}`}
              />
            </div>

            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-bold text-slate-400 uppercase block ${isRtl ? 'text-right' : 'text-left'}`}>{t('botTokenLabel')}</label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="MTA2Mjk2NzAx... (Discord Token)"
                disabled={!isOwner}
                className={`w-full px-4 py-2.5 text-sm border border-violet-100 rounded-xl outline-none bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-mono text-slate-700 ${isRtl ? 'text-right' : 'text-left'}`}
              />
            </div>

            {isOwner ? (
              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full py-3 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white font-bold rounded-2xl shadow-md shadow-violet-100 transition-all text-sm glow-btn flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none"
                >
                  {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                  {savingSettings ? t('savingDiscordHooks') : t('saveDiscordHooks')}
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-rose-50 text-[11px] text-rose-600 border border-rose-100 font-sans font-medium">
                {t('settingsLocked')}
              </div>
            )}
          </form>

          {/* Real Discord Bot Connection Tester */}
          <div className="space-y-2">
            <h3 className={`font-bold text-slate-800 text-sm flex items-center gap-2 ${isRtl ? 'justify-start' : 'justify-start'}`}>
              <FlaskConical className="w-4 h-4 text-violet-600 animate-pulse" />
              {isRtl ? 'تجربة إرسال رسالة حقيقية لسيرفر ديسكورد' : 'Test Real-time Message on Discord'}
            </h3>
            <form onSubmit={handleSendRealMessage} className="p-5 bg-violet-50/50 rounded-3xl border border-violet-100/60 shadow-sm space-y-3">
              <div className="space-y-1 text-left">
                <label className={`text-[10px] font-bold text-slate-500 uppercase block ${isRtl ? 'text-right' : 'text-left'}`}>
                  {isRtl ? 'معرف القناة (Channel ID)' : 'Discord Channel ID (Snowflake)'}
                </label>
                <input
                  type="text"
                  value={testChannelId}
                  onChange={(e) => setTestChannelId(e.target.value)}
                  placeholder="1062967018374..."
                  className={`w-full px-4 py-2 text-xs border border-violet-200 rounded-xl outline-none bg-white focus:ring-1 focus:ring-violet-400 font-mono text-slate-700 ${isRtl ? 'text-right' : 'text-left'}`}
                />
              </div>

              <div className="space-y-1 text-left">
                <label className={`text-[10px] font-bold text-slate-500 uppercase block ${isRtl ? 'text-right' : 'text-left'}`}>
                  {isRtl ? 'محتوى الرسالة' : 'Message Content'}
                </label>
                <textarea
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  rows={2}
                  className={`w-full px-4 py-2 text-xs border border-violet-200 rounded-xl outline-none bg-white focus:ring-1 focus:ring-violet-400 text-slate-700 leading-relaxed ${isRtl ? 'text-right' : 'text-left'}`}
                />
              </div>

              <button
                type="submit"
                disabled={sendingRealMsg}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-bold rounded-xl shadow-md shadow-emerald-100 transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none"
              >
                {sendingRealMsg && <Loader2 className="w-3 h-3 animate-spin" />}
                {sendingRealMsg 
                  ? (isRtl ? 'جاري الإرسال للتنبيه الحقيقي...' : 'Dispatching to Discord...')
                  : (isRtl ? 'إرسال رسالة حقيقية بالبوت 🚀' : 'Send Real Message directly 🚀')
                }
              </button>
            </form>
          </div>

          {/* Discord Terminal System simulation logger */}
          <div className="space-y-2">
            <h3 className={`font-bold text-slate-800 text-sm flex items-center gap-2 ${isRtl ? 'justify-start' : ''}`}>
              <Terminal className="w-4 h-4 text-violet-600" /> {t('activeWSLogs')}
            </h3>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-400 h-52 overflow-y-auto space-y-1.5 leading-relaxed leading-[1.6] text-left ltr">
              {terminalFeed.map((log, index) => (
                <div key={index} className="text-left font-mono">
                  <span className="text-slate-500 select-none">&gt;</span> {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mock Discord Client interface */}
        <div className="xl:col-span-2 bg-[#313338] rounded-3xl overflow-hidden border border-[#1e1f22]/60 h-[70vh] flex shadow-xl text-left ltr">
          {/* Discord Channel list */}
          <div className="w-56 bg-[#2b2d31] flex flex-col h-full border-r border-[#1e1f22]/20 text-gray-300">
            {/* Server header */}
            <div className="p-4 shadow-sm border-b border-[#1f2023] font-bold text-sm tracking-wide text-white uppercase flex items-center gap-1.5 font-sans">
              <Cpu className="w-4 h-4 text-violet-400" /> Lola Lounge
            </div>

            {/* Channels stack */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1 text-sm font-medium">
              <span className="text-[10px] font-bold text-gray-400 uppercase px-2 py-2 block">{t('textChannels')}</span>
              <button
                onClick={() => setActiveChannel('general')}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                  activeChannel === 'general' ? 'bg-[#35373c] text-white' : 'hover:bg-[#35373c]/50 text-gray-400 hover:text-gray-200'
                }`}
              >
                <Hash className="w-4 h-4 text-gray-400" /> general
              </button>
              <button
                onClick={() => setActiveChannel('commands')}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                  activeChannel === 'commands' ? 'bg-[#35373c] text-white' : 'hover:bg-[#35373c]/50 text-gray-400 hover:text-gray-200'
                }`}
              >
                <Hash className="w-4 h-4 text-gray-400" /> slash-commands
              </button>

              <span className="text-[10px] font-bold text-gray-400 uppercase px-2 py-2 block pt-4">{t('directMessages')}</span>
              <button
                onClick={() => setActiveChannel('dms')}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                  activeChannel === 'dms' ? 'bg-[#35373c] text-white' : 'hover:bg-[#35373c]/50 text-gray-400 hover:text-gray-200'
                }`}
              >
                <div className="w-4 h-4 rounded-full overflow-hidden border border-violet-400/50 bg-violet-955 flex items-center justify-center">
                  <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200" alt="Lola" className="w-full h-full object-cover" />
                </div>
                lola-bot
              </button>
            </div>
            
            {/* Profile footer */}
            <div className="p-3 bg-[#232428] flex items-center gap-2 border-t border-[#1f2023]/30">
              <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-white font-bold text-xs select-none">
                {user?.name?.[0].toUpperCase() || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white leading-tight truncate">{user?.name || user?.email?.split('@')[0]}</p>
                <span className="text-[9px] text-gray-400 select-none block font-mono">#0001</span>
              </div>
            </div>
          </div>

          {/* Active dialogue channel chat area */}
          <div className="flex-1 flex flex-col h-full bg-[#313338]">
            {/* Header info */}
            <div className="px-6 py-4 border-b border-[#1f2023] flex items-center gap-2 text-sm font-bold text-white bg-[#313338]/60 backdrop-blur-md">
              <Hash className="w-4 h-4 text-gray-400" /> {activeChannel}
              <span className="font-normal text-xs text-gray-400 font-sans">| Welcome to the local chat channel helper</span>
            </div>

            {/* Simulated chats container */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {channelMessages[activeChannel]?.map((msg, index) => (
                <div key={index} className="flex gap-4 items-start select-text text-left">
                  <div className="w-10 h-10 rounded-full bg-violet-100 overflow-hidden flex-shrink-0">
                    <img src={msg.avatar} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                       <span className={`text-sm font-semibold ${msg.isBot ? 'text-violet-400' : 'text-[#f2f3f5]'}`}>
                        {msg.author}
                      </span>
                      {msg.isBot && (
                        <span className="px-1.5 py-0.5 bg-[#5865f2] text-white text-[9px] font-extrabold rounded select-none uppercase scale-90">
                          Bot
                        </span>
                      )}
                      <span className="text-[10px] text-gray-400 select-none">{msg.time}</span>
                    </div>
                    <p className="text-[#dbdee1] text-sm leading-relaxed mt-1 whitespace-pre-wrap font-sans">{msg.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-violet-950/20">
                    <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200" alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-violet-400 font-sans">{t('botTyping')}</span>
                    <span className="flex gap-1.5 mt-2">
                      <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
                      <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Formulation Discord Box */}
            <form onSubmit={handleSendDiscordMessage} className="p-4 bg-[#313338]">
              <div className="bg-[#383a40] p-2.5 rounded-xl space-y-2">
                <input
                  type="text"
                  value={inputText}
                  disabled={loading}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={`${t('messagePlaceholder')}${activeChannel}`}
                  className="w-full px-4 py-2 text-sm text-[#f2f3f5] outline-none bg-transparent placeholder-gray-500 font-semibold font-sans"
                />

                {/* Simulated toggles */}
                <div className="border-t border-[#3f4147] pt-2 flex flex-wrap items-center justify-between gap-3 text-xs select-none">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-gray-400 cursor-pointer hover:text-gray-200 font-sans">
                      <input
                        type="checkbox"
                        checked={mentionLola}
                        onChange={(e) => setMentionLola(e.target.checked)}
                        className="rounded accent-violet-600 cursor-pointer"
                      />
                      {t('mentionLolaLabel')}
                    </label>

                    <label className="flex items-center gap-1.5 text-gray-400 cursor-pointer hover:text-gray-200 font-sans">
                      <input
                        type="checkbox"
                        checked={isSlash}
                        onChange={(e) => setIsSlash(e.target.checked)}
                        className="rounded accent-violet-600 cursor-pointer"
                      />
                      {t('slashLolaAskLabel')}
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={!inputText.trim() || loading}
                    className="p-1 px-3.5 bg-[#5865f2] disabled:bg-[#434c8c] hover:bg-[#4752c4] text-white rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors focus:outline-none"
                  >
                    {t('sendButton')} <Send className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

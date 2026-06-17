import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Plus, Trash2, HelpCircle, Sparkles, MessageSquare, 
  ChevronDown, ChevronUp, Globe, Bot, Cpu, User as UserIcon, Loader2,
  Image as ImageIcon 
} from 'lucide-react';
import { User, ChatSession, ChatMessage, LolaSettings } from '../types.ts';

interface ChatBoxProps {
  user: User | null;
  settings: LolaSettings | null;
  authToken: string | null;
  quickStartPrompt: string;
  setQuickStartPrompt: (prompt: string) => void;
}

export function ChatBox({ user, settings, authToken, quickStartPrompt, setQuickStartPrompt }: ChatBoxProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);

  // Expander states for reasoning logs
  const [expandedReasoning, setExpandedReasoning] = useState<Record<number, boolean>>({});

  // Model Profiles / Image attachments state declarations
  const [chatMode, setChatMode] = useState<'default' | 'low-latency' | 'thinking'>('default');
  const [attachedImg, setAttachedImg] = useState<{ data: string; mimeType: string } | null>(null);
  const [attachedImgName, setAttachedImgName] = useState<string>('');
  const fileInputChatRef = useRef<HTMLInputElement>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch sessions on load
  useEffect(() => {
    if (authToken) {
      fetchSessions();
    }
  }, [authToken]);

  // Handle Quick Start Prompts from Dashboard
  useEffect(() => {
    if (quickStartPrompt && authToken && sessions.length > 0) {
      const execQuickStart = async () => {
        // If there is an active session, use it. Otherwise create one.
        let targetSessId = activeSessionId;
        if (!targetSessId) {
          targetSessId = sessions[0].id;
          setActiveSessionId(targetSessId);
        }
        setInputText(quickStartPrompt);
        setQuickStartPrompt(''); // Clear
      };
      execQuickStart();
    } else if (quickStartPrompt && authToken && sessions.length === 0) {
      // Create session first
      createSession("New Conversation ✨", true);
    }
  }, [quickStartPrompt, sessions, authToken]);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Fetch session messages when active session changes
  useEffect(() => {
    if (activeSessionId && authToken) {
      fetchMessages(activeSessionId);
    } else {
      setMessages([]);
    }
  }, [activeSessionId, authToken]);

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/chat/sessions', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setSessions(data);
        if (data.length > 0 && !activeSessionId) {
          setActiveSessionId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching chat sessions:', err);
    }
  };

  const fetchMessages = async (sessId: number) => {
    try {
      const response = await fetch(`/api/chat/sessions/${sessId}/messages`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (err) {
      console.error('Error fetching chat messages:', err);
    }
  };

  const createSession = async (title = 'New Conversation ✨', triggerQuickPrompt = false) => {
    setCreatingSession(true);
    try {
      const response = await fetch('/api/chat/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title }),
      });
      const newSess = await response.json();
      if (newSess && newSess.id) {
        setSessions(prev => [newSess, ...prev]);
        setActiveSessionId(newSess.id);
        if (triggerQuickPrompt && quickStartPrompt) {
          setInputText(quickStartPrompt);
          setQuickStartPrompt('');
        }
      }
    } catch (err) {
      console.error('Error constructing chat session:', err);
    } finally {
      setCreatingSession(false);
    }
  };

  const deleteSession = async (e: React.MouseEvent, sessId: number) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this chat session?')) return;
    try {
      await fetch(`/api/chat/sessions/${sessId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setSessions(prev => prev.filter(s => s.id !== sessId));
      if (activeSessionId === sessId) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Error deleting chat session:', err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeSessionId || loading) return;

    const userMsg = inputText.trim();
    const activeImgInput = attachedImg; // Save reference
    
    setInputText('');
    setAttachedImg(null); // Clear early
    setAttachedImgName('');
    setLoading(true);

    // Optimistically update UI matching the base64 format
    const optimisticContent = activeImgInput && activeImgInput.data
      ? `[Attached Image: data:${activeImgInput.mimeType};base64,${activeImgInput.data}]\n${userMsg}`
      : userMsg;

    const optimisticUserMsg: ChatMessage = {
      id: Date.now(),
      sessionId: activeSessionId,
      role: 'user',
      content: optimisticContent,
      reasoning: null,
      searchResults: null,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticUserMsg]);

    try {
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sessionId: activeSessionId,
          content: userMsg,
          mode: chatMode,
          attachedImage: activeImgInput
        }),
      });

      const data = await response.json();
      if (data && data.id) {
        setMessages(prev => {
          // Replace matching optimistic user message ID if needed
          return [...prev.filter(m => m.id !== optimisticUserMsg.id), 
            { ...optimisticUserMsg, id: data.id - 1 }, // Give user msg realistic ID
            data
          ];
        });
        
        // Refresh session list to update potential titles
        fetchSessions();
      }
    } catch (err) {
      console.error('Error posting conversation turn:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleReasoning = (msgId: number) => {
    setExpandedReasoning(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  return (
    <div className="flex bg-white rounded-3xl border border-violet-100 shadow-sm overflow-hidden h-[78vh]">
      {/* Sessions Sidebar - Collapsible or Responsive on desktop */}
      <div className="w-80 border-r border-violet-100 bg-violet-50/20 flex flex-col h-full hidden md:flex">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-violet-100 space-y-2">
          <button
            onClick={() => createSession()}
            disabled={creatingSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl font-bold shadow-md shadow-violet-200/50 transition-all glow-btn cursor-pointer focus:outline-none"
          >
            {creatingSession ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            New Chat
          </button>
        </div>

        {/* Sessions Stack */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {sessions.length === 0 ? (
            <div className="text-center py-10 px-4 text-slate-400 text-sm">
              <MessageSquare className="w-8 h-8 mx-auto opacity-35 mb-2 text-violet-400" />
              No chats yet. Start one above!
            </div>
          ) : (
            sessions.map(sess => {
              const isActive = activeSessionId === sess.id;
              return (
                <div
                  key={sess.id}
                  onClick={() => setActiveSessionId(sess.id)}
                  className={`group relative p-3.5 rounded-2xl text-left cursor-pointer transition-all flex items-center justify-between ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-200'
                      : 'hover:bg-violet-50/60 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden pr-6">
                    <MessageSquare className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium truncate">{sess.title}</span>
                  </div>
                  <button
                    onClick={(e) => deleteSession(e, sess.id)}
                    className={`absolute right-2 p-1.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity ${
                      isActive ? 'text-violet-200 hover:text-white hover:bg-violet-700' : 'text-slate-450 hover:text-red-500 hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Primary chat window */}
      <div className="flex-1 flex flex-col h-full bg-slate-50/10">
        {/* Active chat title header */}
        <div className="px-6 py-4.5 border-b border-violet-100 flex items-center justify-between bg-white/70 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-violet-100 border border-violet-200 overflow-hidden flex items-center justify-center">
              <img
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200"
                alt="Lola"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-bold text-slate-850 text-base flex items-center gap-1.5 leading-none">
                Lola Assistant <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              </h3>
              <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1 mt-1">
                <Cpu className="w-3 h-3 text-violet-400" /> Model: {settings?.activeModel || 'Qwen3 8B (Local)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Session Select for Mobile devices */}
            <select
              value={activeSessionId || ''}
              onChange={(e) => setActiveSessionId(e.target.value ? Number(e.target.value) : null)}
              className="md:hidden px-2.5 py-1.5 border border-violet-100 rounded-lg text-xs bg-white font-medium text-slate-700 outline-none"
            >
              <option value="">-- Choose Chat --</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <button
              onClick={() => createSession()}
              className="md:hidden p-2.5 bg-violet-600 hover:bg-violet-750 text-white rounded-lg"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Threads area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!activeSessionId ? (
            <div className="h-full flex flex-col justify-center items-center text-center text-slate-400 space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-violet-50 flex items-center justify-center text-violet-500 border border-violet-100">
                <Bot className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-lg">Speak with Lola</h4>
                <p className="text-sm mt-1">
                  Create a new conversation session or select an existing one from the dropdown to start your local privacy-assured chat experience.
                </p>
              </div>
              <button
                onClick={() => createSession()}
                className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl font-bold shadow-md shadow-violet-200 text-sm cursor-pointer focus:outline-none"
              >
                Create session now 🌸
              </button>
            </div>
          ) : messages.length === 0 && !loading ? (
            <div className="h-full flex flex-col justify-center items-center text-center text-slate-400 space-y-4 max-w-sm mx-auto">
              <div className="w-12 h-12 rounded-full border border-violet-100 bg-violet-50 flex items-center justify-center text-violet-400">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h5 className="font-bold text-slate-800">Lola is ready!</h5>
                <p className="text-xs text-slate-400 mt-1">Let Lola help you with any code tasks, facts, learning behavior, or live search entries.</p>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isAssistant = msg.role === 'assistant';
                const hasSearch = msg.searchResults;
                const searchList = hasSearch ? JSON.parse(msg.searchResults!) : [];
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start gap-4 ${isAssistant ? 'justify-start' : 'justify-end'}`}
                  >
                    {/* Avatar side */}
                    {isAssistant && (
                      <div className="w-8.5 h-8.5 rounded-full overflow-hidden border border-violet-200">
                        <img
                          src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200"
                          alt="Lola"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Chat Bubble context */}
                    <div className={`max-w-2xl space-y-2 ${isAssistant ? '' : 'order-1'}`}>
                      <div className={`p-4 rounded-3xl ${
                        isAssistant
                          ? 'bg-violet-50 border border-violet-100 text-slate-800 rounded-tl-none'
                          : 'bg-white border border-slate-100 shadow-sm text-slate-750 rounded-tr-none'
                      }`}>
                        {(() => {
                          const text = msg.content;
                          const imageMatch = text.match(/\[Attached Image: (data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)\]/);
                          if (imageMatch) {
                            const imageUrl = imageMatch[1];
                            const remainingText = text.replace(/\[Attached Image: [^\]]+\]\n?/, '');
                            return (
                              <div className="space-y-2 text-left">
                                <div className="max-w-xs rounded-xl overflow-hidden border border-slate-150 shadow-xs bg-slate-50/50 p-1">
                                  <img src={imageUrl} alt="Uploaded attachment" className="w-full h-auto object-contain max-h-44 rounded-lg" referrerPolicy="no-referrer" />
                                </div>
                                {remainingText && <p className="text-sm font-sans leading-relaxed whitespace-pre-wrap">{remainingText}</p>}
                              </div>
                            );
                          }
                          return <p className="text-sm font-sans leading-relaxed whitespace-pre-wrap">{msg.content}</p>;
                        })()}
                      </div>

                      {/* Reasoning Logs and Searches */}
                      {isAssistant && (
                        <div className="space-y-1.5 pl-1">
                          {/* Search details indicator */}
                          {hasSearch && searchList.length > 0 && (
                            <div className="border border-violet-100 rounded-2xl bg-violet-50/20 p-3 text-xs text-violet-750 flex flex-col gap-1.5 max-w-lg">
                              <span className="font-semibold flex items-center gap-1.5 text-violet-800">
                                <Globe className="w-3.5 h-3.5 text-violet-550" /> Browsed Internet Sources:
                              </span>
                              {searchList.map((src: any, idx: number) => (
                                <a 
                                  key={idx} 
                                  href={src.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="underline hover:text-violet-900 block"
                                >
                                  &bull; {src.title} &mdash; <span className="italic">{src.snippet.slice(0, 75)}...</span>
                                </a>
                              ))}
                            </div>
                          )}

                          {/* Reasoning expander button */}
                          {msg.reasoning && (
                            <div className="inline-block">
                              <button
                                onClick={() => toggleReasoning(msg.id)}
                                className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase text-violet-600/90 hover:text-violet-700 bg-violet-50 hover:bg-violet-100/80 border border-violet-100/50 justify-start px-2.5 py-1.5 rounded-xl transition-all cursor-pointer focus:outline-none"
                              >
                                {expandedReasoning[msg.id] ? (
                                  <>Hide Reasoning Step <ChevronUp className="w-3 h-3" /></>
                                ) : (
                                  <>See Lola's Step-by-Step Thinking <ChevronDown className="w-3 h-3" /></>
                                )}
                              </button>
                            </div>
                          )}

                          {/* Expanded Reasoning Panel */}
                          <AnimatePresence>
                            {msg.reasoning && expandedReasoning[msg.id] && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="p-4 rounded-2xl border border-violet-100 bg-violet-50/10 text-xs font-mono text-violet-950 mt-1 space-y-1.5 leading-relaxed leading-[1.6]">
                                  <div className="font-bold border-b border-violet-100/50 pb-1 flex items-center gap-1.5 text-violet-800 uppercase tracking-wider text-[9px]">
                                    <Cpu className="w-3 h-3" /> Cognitive Pipeline Reasoner
                                  </div>
                                  <div className="whitespace-pre-line py-1.5 text-left text-[11px]">
                                    {msg.reasoning}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>

                    {/* User profile identifier side */}
                    {!isAssistant && (
                      <div className="w-8.5 h-8.5 rounded-full border border-violet-100 bg-violet-50 flex items-center justify-center text-violet-650 order-2">
                        <UserIcon className="w-4 h-4" />
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {/* Generative streaming loader */}
              {loading && (
                <div className="flex items-start gap-4">
                  <div className="w-8.5 h-8.5 rounded-full overflow-hidden border border-violet-200 bg-violet-250">
                    <img
                      src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200"
                      alt="Lola"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="p-4 rounded-3xl rounded-tl-none bg-violet-50 border border-violet-100 flex items-center gap-2">
                      <span className="text-xs text-slate-500 italic">Lola is thinking step-by-step</span>
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-600 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-600 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-600 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Formulation Form */}
        {activeSessionId && (
          <div className="border-t border-violet-100 bg-white">
            {/* Model Profile Mode and Attachment bar */}
            <div className="px-4 py-2 bg-slate-50 border-b border-violet-100/50 flex flex-wrap items-center justify-between gap-1.5 rounded-b-none">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider font-bold text-violet-800 mr-1.5 flex items-center gap-1">
                  <Cpu className="w-3 h-3" /> Profile:
                </span>
                <button
                  type="button"
                  onClick={() => setChatMode('default')}
                  className={`px-2.5 py-1 text-[11px] rounded-full border transition-all cursor-pointer ${
                    chatMode === 'default'
                      ? 'bg-violet-600 border-violet-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  General Companion 🌸
                </button>
                <button
                  type="button"
                  onClick={() => setChatMode('low-latency')}
                  className={`px-2.5 py-1 text-[11px] rounded-full border transition-all cursor-pointer ${
                    chatMode === 'low-latency'
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-105'
                  }`}
                  title="Uses gemini-3.1-flash-lite for instant responses"
                >
                  Speedy (Lite) ⚡
                </button>
                <button
                  type="button"
                  onClick={() => setChatMode('thinking')}
                  className={`px-2.5 py-1 text-[11px] rounded-full border transition-all cursor-pointer ${
                    chatMode === 'thinking'
                      ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-105'
                  }`}
                  title="Uses gemini-3.1-pro-preview with HIGH thinking levels for complex queries"
                >
                  Deep Thinking 🧠
                </button>
              </div>

              {/* Hidden file input for chat image attachment */}
              <input
                type="file"
                ref={fileInputChatRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setAttachedImgName(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      const base64 = (reader.result as string).split(',')[1];
                      setAttachedImg({
                        data: base64,
                        mimeType: file.type
                      });
                    };
                    reader.readAsDataURL(file);
                  }
                  e.target.value = ''; // Reset target value
                }}
              />

              <button
                type="button"
                onClick={() => fileInputChatRef.current?.click()}
                className="px-2.5 py-1 text-[11px] rounded-md bg-violet-50 text-violet-750 hover:bg-violet-100 border border-violet-200 flex items-center gap-1 transition-all cursor-pointer"
                title="Upload helper photo for image understanding"
              >
                <ImageIcon className="w-3 h-3" /> Attach Photo 📎
              </button>
            </div>

            {/* Thumbnail preview if attachment exists */}
            {attachedImg && (
              <div className="px-5 py-2 border-b border-violet-100/50 bg-violet-50/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="relative w-8 h-8 rounded border border-violet-200 overflow-hidden bg-white p-0.5">
                    <img src={`data:${attachedImg.mimeType};base64,${attachedImg.data}`} alt="Preview" className="w-full h-full object-cover rounded-xs" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-800 truncate max-w-[200px]">{attachedImgName}</div>
                    <div className="text-[9px] text-slate-400">Pro Image Understanding active</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedImg(null);
                    setAttachedImgName('');
                  }}
                  className="p-1 px-2 rounded text-[10px] font-bold text-red-600 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
                >
                  Discard ✕
                </button>
              </div>
            )}

            <form
              onSubmit={handleSendMessage}
              className="p-4 flex items-center gap-3 bg-white"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  chatMode === 'thinking'
                    ? "Explain complex queries... Lola will activate High-Level Pro Deep Thinking 🧠"
                    : chatMode === 'low-latency'
                    ? "Ask a question in speedy Flash-Lite profile... ⚡"
                    : "Ask Lola a question, teach her some facts, or search... 🌸"
                }
                disabled={loading}
                className="flex-1 px-4.5 py-3.5 border border-violet-150 hover:border-violet-300 rounded-2xl outline-none text-sm bg-slate-50/40 text-slate-800 transition-all focus:ring-1 focus:ring-violet-400 focus:bg-white placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={(!inputText.trim() && !attachedImg) || loading}
                className="p-3.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 disabled:cursor-not-allowed text-white rounded-2xl transition-all shadow-md shadow-violet-200/55 glow-btn flex-shrink-0 cursor-pointer focus:outline-none"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

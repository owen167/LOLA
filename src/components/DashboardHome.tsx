import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Bot, Shield, Globe, HardDrive, Cpu, ExternalLink } from 'lucide-react';
import { User, LolaSettings } from '../types.ts';

interface DashboardHomeProps {
  user: User | null;
  settings: LolaSettings | null;
  setActiveTab: (tab: string) => void;
  setQuickStartPrompt: (prompt: string) => void;
}

export function DashboardHome({ user, settings, setActiveTab, setQuickStartPrompt }: DashboardHomeProps) {
  const launchQuickPrompt = (prompt: string) => {
    setQuickStartPrompt(prompt);
    setActiveTab('chat');
  };

  const isOwner = user?.role === 'creator' || user?.email === 'mn0022435@gmail.com';

  const stats = [
    { label: 'Active LLM Weights', value: settings?.activeModel || 'Qwen3 8B (Shared GGUF)', icon: Bot, color: 'text-violet-600 bg-violet-50' },
    { label: 'Local Host Server', value: 'Express + Node', icon: Cpu, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Cloud Database', value: 'PostgreSQL Private Gateway', icon: HardDrive, color: 'text-violet-600 bg-violet-50' },
    { label: 'Connected Web Sync', value: 'Live Scraping Active', icon: Globe, color: 'text-fuchsia-600 bg-fuchsia-50' },
  ];

  const quickStarts = [
    { title: 'Help with Coding', text: 'Write a typescript task queue with retries.', category: 'coding' },
    { title: 'Web Search', text: 'Search the recent trends in local-first AI.', category: 'search' },
    { title: 'Long-term Memory', text: 'Remember that my name is Alex and I like vanilla code.', category: 'memory' },
    { title: 'Step-by-step Reasoning', text: 'Explain step-by-step how prime numbers are checked.', category: 'thinking' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Welcome Unit */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl p-8 md:p-10 text-white shadow-xl bg-gradient-to-br from-violet-600 to-indigo-700 border border-violet-500/20 shadow-indigo-150"
      >
        <div className="absolute top-0 right-0 p-6 opacity-10">
          <Sparkles className="w-48 h-48" />
        </div>

        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full bg-white/10 text-violet-100 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Core Active
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">
            Hi! I am <span className="text-fuchsia-300">Lola</span>. ✨
          </h1>
          <p className="text-violet-100 text-base md:text-lg leading-relaxed font-sans">
            I am your cute, highly intelligent private AI companion operating entirely on your website server. I have a long-term memory, learn from our conversations, can fetch the live internet, and keep your data absolutely private under Creator lock.
          </p>

          <div className="pt-4 flex flex-wrap gap-4">
            <button
              onClick={() => setActiveTab('chat')}
              className="px-6 py-3.5 bg-white text-violet-700 hover:bg-violet-50 font-bold rounded-2xl shadow-md transition-all transform hover:-translate-y-0.5 cursor-pointer focus:outline-none"
            >
              Start Chatting 🌸
            </button>
            <button
              onClick={() => setActiveTab('memory')}
              className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-2xl transition-all border border-white/15 cursor-pointer focus:outline-none"
            >
              Explore My Memory
            </button>
          </div>
        </div>
      </motion.div>

      {/* Model Status Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1, duration: 0.3 }}
            className="p-5 rounded-3xl bg-white border border-violet-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-all duration-300"
          >
            <div className={`p-3 rounded-xl ${stat.color}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{stat.label}</p>
              <h3 className="text-sm font-semibold text-slate-800 mt-1">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Starters Panel */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-600 animate-pulse" /> Let's solve daily tasks together!
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickStarts.map((item, index) => (
              <button
                key={index}
                onClick={() => launchQuickPrompt(item.text)}
                className="p-6 text-left rounded-3xl bg-white hover:bg-violet-50/30 border border-violet-100 hover:border-violet-300 transition-all duration-300 group shadow-sm flex flex-col justify-between h-40 cursor-pointer focus:outline-none"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 text-[10px] font-bold text-violet-600 bg-violet-50 border border-violet-100 rounded-full mb-3">
                    {item.title}
                  </span>
                  <p className="text-sm font-medium text-slate-700 group-hover:text-violet-950 leading-relaxed font-sans">
                    "{item.text}"
                  </p>
                </div>
                <span className="text-xs font-bold text-violet-600 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  Try this now &rarr;
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Personality & Authority Card */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-violet-600" /> Active Profile
          </h2>
          <div className="p-6 rounded-3xl bg-white border border-violet-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-violet-200 bg-violet-100">
                <img
                  src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200"
                  alt="Lola Avt"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Lola Core AI</h3>
                <p className="text-xs font-semibold text-violet-600">Cute, Elegant & Intelligent</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed font-sans">
              I recognize <span className="font-semibold text-violet-700">{settings?.ownerName || 'Creator'}</span> as my supreme builder having admin privileges to teach me directives which modify my deep cognitive behavior.
            </p>

            <div className="border-t border-violet-100 pt-4 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium font-sans">Master Level</span>
                <span className="font-semibold text-violet-600">{isOwner ? 'Creator Privileged 👑' : 'Guest Member'}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium font-sans">Global Language Core</span>
                <span className="font-semibold text-violet-600 font-sans">All Languages</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium font-sans">Privacy Status</span>
                <span className="font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg text-[11px] font-sans">Fully Private</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

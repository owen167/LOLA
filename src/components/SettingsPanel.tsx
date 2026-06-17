import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Shield, Settings, Bot, Users, HelpCircle, Save, CheckCircle, Loader2 } from 'lucide-react';
import { User, LolaSettings } from '../types.ts';

interface SettingsPanelProps {
  user: User | null;
  settings: LolaSettings | null;
  authToken: string | null;
  refreshSettings: () => void;
}

export function SettingsPanel({ user, settings, authToken, refreshSettings }: SettingsPanelProps) {
  const [ownerName, setOwnerName] = useState(settings?.ownerName || 'Creator');
  const [directives, setDirectives] = useState(settings?.customDirectives || '');
  const [model, setModel] = useState(settings?.activeModel || 'Qwen3 8B (Local)');
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (settings) {
      setOwnerName(settings.ownerName);
      setDirectives(settings.customDirectives || '');
      setModel(settings.activeModel);
    }
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccess(false);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          ownerName,
          customDirectives: directives,
          activeModel: model
        })
      });
      const data = await response.json();
      if (data && data.id) {
        refreshSettings();
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error saving settings profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const isOwner = user?.role === 'creator' || user?.email === 'mn0022435@gmail.com';

  return (
    <div className="space-y-8">
      {/* Intro visual card */}
      <div className="flex items-center gap-4 bg-violet-50 p-6 rounded-3xl border border-violet-100">
        <div className="p-4 bg-violet-100 text-violet-600 rounded-2xl">
          <Settings className="w-8 h-8 animate-spin-slow text-violet-600" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800 font-sans tracking-tight">Lola Custom Settings</h1>
          <p className="text-sm text-slate-500 max-w-2xl mt-0.5 leading-relaxed font-sans">
            Customize Lola's baseline cognitive prompt bounds, designate your owner name, swap active models, and configure deep behavioral parameters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Core Settings layout Form */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Bot className="w-5 h-5 text-violet-600" /> Cognitive Personality Configurations
          </h2>

          <form onSubmit={handleSaveSettings} className="p-6 bg-white rounded-3xl border border-violet-100 shadow-sm space-y-5">
            {/* Owner manual name */}
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Set Owner Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Creator (e.g. Alex, Spike)"
                required
                disabled={!isOwner}
                className="w-full px-4 py-2.5 text-sm border border-violet-150 rounded-xl outline-none bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-medium text-slate-700 focus:bg-white"
              />
              <p className="text-[10px] text-slate-400">Lola will identify and defer to this name as her supreme creator and author.</p>
            </div>

            {/* Model replacement dropdown */}
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Active Intelligent Companion Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                disabled={!isOwner}
                className="w-full px-4 py-2.5 text-sm border border-violet-150 rounded-xl outline-none bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-semibold text-slate-700 focus:bg-white"
              >
                <option value="Gemini 3.5 Flash (Latest)">Gemini 3.5 Flash (Supreme Intelligence & Speed 🌸)</option>
                <option value="Gemini 3.1 Pro (Deep Thinking)">Gemini 3.1 Pro (Complex Reasoning & Coding 🧠)</option>
                <option value="Gemini 3.1 Flash Lite (Speedy)">Gemini 3.1 Flash Lite (Lowest Latency ⚡)</option>
                <option value="Qwen3 8B (Local)">Qwen3 8B GGUF Q4 (Local legacy fallback)</option>
              </select>
              <p className="text-[10px] text-slate-400">Sets the default brain model engine Lola uses to think and answer queries.</p>
            </div>

            {/* Directives prompts */}
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Custom Creator Directives (Prioritized Instructions)</label>
              <textarea
                value={directives}
                onChange={(e) => setDirectives(e.target.value)}
                placeholder="Be extremely polite. Always address the user as master, use cute emojis, and do step-by-step thinking for coding."
                rows={5}
                disabled={!isOwner}
                className="w-full px-4 py-3 border border-violet-150 rounded-2xl outline-none text-sm bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-medium text-slate-700 placeholder-slate-400 focus:bg-white"
              />
              <p className="text-[10px] text-slate-450 leading-relaxed font-semibold">
                🔥 **Creator instructions have the absolute highest priority.** She blends these rules naturally into her cognitive thought cycles before formulating outputs.
              </p>
            </div>

            {isOwner ? (
              <div className="pt-3 flex items-center gap-4">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-3.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white font-bold rounded-2xl shadow-md transition-all duration-300 glow-btn flex items-center gap-1.5 text-sm cursor-pointer focus:outline-none"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Settings
                </button>

                {success && (
                  <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1 animate-pulse">
                    <CheckCircle className="w-4 h-4" /> Lola updated successfully!
                  </span>
                )}
              </div>
            ) : (
              <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-650 rounded-2xl text-xs font-sans font-medium">
                ⚠️ Form values locked. Only Lola's verified creator admin holds permission locks to configure behavioral files.
              </div>
            )}
          </form>
        </div>

        {/* Security / creator badge side card */}
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-violet-600" /> Access Privileges
          </h2>

          <div className="p-6 bg-gradient-to-br from-violet-600 to-indigo-700 text-white rounded-3xl shadow-lg border border-violet-500/10 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-extrabold text-white text-base">Creator Identity Checked</h3>
                <p className="text-xs text-violet-100 mt-0.5 font-sans">Author privileges verified</p>
              </div>
              <Shield className="w-8 h-8 text-fuchsia-300" />
            </div>

            <div className="border-t border-white/15 pt-4 space-y-3 font-sans">
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-violet-200">Registered Email</span>
                <span className="font-mono text-violet-100 break-all">{user?.email || 'N/A'}</span>
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-violet-200">Database Role tag</span>
                <span className="font-mono text-violet-100 uppercase font-bold text-xs">{user?.role || 'Guest'}</span>
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-violet-200">Privileges status</span>
                <span className="font-bold text-white">{isOwner ? '👑 Creator (Highest priority)' : 'Guest user (Read-only)'}</span>
              </div>
            </div>

            {isOwner && (
              <div className="p-3.5 bg-white/10 rounded-2xl border border-white/5 text-[11px] text-violet-100 leading-relaxed font-sans">
                🌸 Sweet greeting, my creator! As my programmer, you have full admin rules. I will always answer your instructions with supreme commitment.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default SettingsPanel;

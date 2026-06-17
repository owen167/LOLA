import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Brain, Trash2, Plus, Star, Landmark, Sparkles, BookOpen, Search, Loader2 } from 'lucide-react';
import { User, MemoryStack, ExperientialLearning } from '../types.ts';

interface MemoryManagerProps {
  user: User | null;
  authToken: string | null;
}

export function MemoryManager({ user, authToken }: MemoryManagerProps) {
  const [memories, setMemories] = useState<MemoryStack[]>([]);
  const [learnings, setLearnings] = useState<ExperientialLearning[]>([]);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<'fact' | 'preference' | 'behavior'>('fact');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (authToken) {
      fetchMemoriesAndLearnings();
    }
  }, [authToken]);

  const fetchMemoriesAndLearnings = async () => {
    setLoading(true);
    try {
      // 1. Fetch long-term memories
      const memoriesRes = await fetch('/api/memories', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const memoriesData = await memoriesRes.json();
      if (Array.isArray(memoriesData)) setMemories(memoriesData);

      // 2. Fetch experiential learnings
      const learningsRes = await fetch('/api/learnings', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const learningsData = await learningsRes.json();
      if (Array.isArray(learningsData)) setLearnings(learningsData);
    } catch (error) {
      console.error('Error fetching memories state:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() || submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch('/api/memories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          content: newContent.trim(),
          category: newCategory,
        }),
      });
      const data = await response.json();
      if (data && data.id) {
        setMemories(prev => [data, ...prev]);
        setNewContent('');
      }
    } catch (error) {
      console.error('Error writing memory:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMemory = async (id: number) => {
    if (!confirm('Are you compile-ready to erase this memory index from Lola? This is irreversible.')) return;
    try {
      await fetch(`/api/memories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setMemories(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error('Error erasing memory node:', err);
    }
  };

  const filteredMemories = memories.filter(mem => 
    mem.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    mem.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Intro visual banner */}
      <div className="flex items-center gap-4 bg-violet-50 p-6 rounded-3xl border border-violet-100">
        <div className="p-4 bg-violet-100 text-violet-600 rounded-2xl">
          <Brain className="w-8 h-8 animate-pulse" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800 font-sans tracking-tight">Lola's Cognitive Memory Stack</h1>
          <p className="text-sm text-slate-500 leading-relaxed max-w-2xl mt-0.5 font-sans">
            Lola has separate long-term semantic memory blocks for you. She saves facts and preferences from dialogue lines naturally, and uses token overlaps to load them back at runtime. You can audit, add, or clear her memories instantly below.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Memory Input Form Panel */}
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Plus className="w-5 h-5 text-violet-600" /> New Memory Node
          </h2>
          <form onSubmit={handleAddMemory} className="p-6 bg-white rounded-3xl border border-violet-100 shadow-sm space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Memory Type</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as any)}
                className="w-full px-4 py-2.5 text-sm border border-violet-150 rounded-xl outline-none bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-medium text-slate-700"
              >
                <option value="fact">Fact (Core information / events)</option>
                <option value="preference">Preference (Codes, colors, style)</option>
                <option value="behavior">Behavior Directive</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">What Lola Should Remember</label>
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Examples: 'My favorite program language is TypeScript', 'Remember my dog name is Bubble'."
                rows={4}
                required
                className="w-full px-4 py-3 border border-violet-150 rounded-2xl outline-none text-sm bg-slate-50/15 focus:ring-1 focus:ring-violet-400 font-medium text-slate-700 placeholder-slate-400 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white font-bold rounded-2xl shadow-md transition-all duration-300 glow-btn flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
              Lock in Memory
            </button>
          </form>

          {/* Automatic learning tracking widget */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 bg-gradient-to-br from-violet-600 to-indigo-700 text-white rounded-3xl space-y-4 shadow-lg border border-violet-500/20 shadow-indigo-150"
          >
            <h3 className="font-bold text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-fuchsia-300 animate-pulse" /> Automatic Learning
            </h3>
            <p className="text-xs text-violet-100 leading-relaxed font-sans">
              Lola compiles short insight vectors after each conversational exchange, helping her understand thematic trends across sessions without re-training model weights.
            </p>
            <div className="border-t border-white/10 pt-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-violet-200">Continuous Learnt Insights</span>
                <span className="font-bold text-sm text-white">{learnings.length} modules</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* List of saved memories */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Brain className="w-5 h-5 text-violet-600" /> Long-Term Memories ({filteredMemories.length})
            </h2>

            {/* Keyword search bar */}
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3.5 top-3.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search memories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-violet-150 rounded-xl outline-none text-xs bg-white text-slate-750 font-medium placeholder-slate-400 focus:ring-1 focus:ring-violet-400"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-20 bg-white border border-violet-100 rounded-3xl flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
              <span className="text-sm text-slate-500">Accessing memory blocks...</span>
            </div>
          ) : filteredMemories.length === 0 ? (
            <div className="text-center py-16 bg-white border border-violet-100 rounded-3xl text-slate-400 text-sm">
              <Brain className="w-12 h-12 mx-auto text-violet-200 mb-3" />
              No memories matching search found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMemories.map((mem) => (
                <motion.div
                  key={mem.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-5 bg-white border border-violet-100 rounded-3xl shadow-sm hover:border-violet-300 transition-all duration-305 flex flex-col justify-between relative group hover:shadow-md"
                >
                  <div className="space-y-2">
                    <span className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                      mem.category === 'preference' 
                        ? 'bg-violet-50 border-violet-100 text-violet-600' 
                        : mem.category === 'behavior'
                        ? 'bg-rose-50 border-rose-100 text-rose-600'
                        : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                    }`}>
                      {mem.category}
                    </span>
                    <p className="text-sm font-medium text-slate-700 leading-relaxed pr-6 font-sans">
                      "{mem.content}"
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-violet-50/80 mt-4 pt-3 text-[10px] text-slate-400">
                    <span>Added: {new Date(mem.createdAt || '').toLocaleDateString()}</span>
                    <button
                      onClick={() => handleDeleteMemory(mem.id)}
                      className="p-1 px-2 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 flex items-center gap-1 cursor-pointer focus:outline-none"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Erase
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Historical Learnings logs */}
          {learnings.length > 0 && (
            <div className="space-y-4 pt-4">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-600 animate-pulse" /> Experiential Dialogue Insights
              </h3>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-2">
                {learnings.map((item) => (
                  <div key={item.id} className="p-3 bg-violet-50/20 border border-violet-100/50 rounded-2xl text-xs text-slate-600 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-violet-850">Learnt insight:</span> "{item.insight}"
                      <p className="text-[10px] text-slate-400 mt-0.5">Dialogue context: "{item.experienceSource}"</p>
                    </div>
                    <span className="text-[9px] text-slate-400 whitespace-nowrap pl-4">
                      {new Date(item.createdAt || '').toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

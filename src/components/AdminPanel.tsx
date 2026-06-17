import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Users, ShieldCheck, Mail, Calendar, Key, AlertTriangle, Loader2 } from 'lucide-react';
import { User } from '../types.ts';

interface AdminPanelProps {
  user: User | null;
  authToken: string | null;
}

export function AdminPanel({ user, authToken }: AdminPanelProps) {
  const [platformUsers, setPlatformUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<number | null>(null);

  const isOwner = user?.role === 'creator' || user?.email === 'mn0022435@gmail.com';

  useEffect(() => {
    if (isOwner && authToken) {
      fetchUsers();
    }
  }, [isOwner, authToken]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setPlatformUsers(data);
      }
    } catch (err) {
      console.error('Error fetching global users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChangeRole = async (targetUserId: number, currentRole: string | null) => {
    const newRole = currentRole === 'creator' ? 'user' : 'creator';
    if (!confirm(`Are you absolutely sure you want to change this user's privileges to: "${newRole.toUpperCase()}"?`)) return;

    setSubmitting(targetUserId);
    try {
      const response = await fetch('/api/users/role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ targetUserId, newRole })
      });
      const data = await response.json();
      if (data && data.id) {
        // Optimistically update
        setPlatformUsers(prev => prev.map(u => u.id === targetUserId ? { ...u, role: newRole } : u));
      }
    } catch (err) {
      console.error('Error modifying user privileges:', err);
    } finally {
      setSubmitting(null);
    }
  };

  // 1. Restricted access block if current user is not creator
  if (!isOwner) {
    return (
      <div className="max-w-xl mx-auto p-8 text-center bg-white border border-violet-100 rounded-3xl space-y-6 shadow-sm mt-12 select-none">
        <div className="w-20 h-20 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-10 h-10 animate-bounce" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-800 font-sans tracking-tight">Privileges Locked</h1>
          <p className="text-sm text-slate-500 leading-relaxed font-sans">
            I am sorry, but the Administrator module is exclusively accessible to Lola's Designated Creator. Host security files are locked under credentials.
          </p>
        </div>
        <div className="p-3.5 bg-rose-50 text-[11px] text-rose-600 rounded-2xl flex items-center gap-2 justify-center font-medium border border-rose-100/30 font-sans">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          Unauthorized diagnostic queries or role injection requests are logged by Lola.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Introduction banner */}
      <div className="flex items-center gap-4 bg-violet-50 p-6 rounded-3xl border border-violet-100">
        <div className="p-4 bg-violet-100 text-violet-600 rounded-2xl">
          <ShieldCheck className="w-8 h-8 text-violet-600 animate-pulse" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800 font-sans tracking-tight">Designated Creator Admin Panel</h1>
          <p className="text-sm text-slate-500 max-w-2xl mt-0.5 leading-relaxed font-sans">
            Centralized admin panel allowing platform security audits, synchronizing active PostgreSQL user roles, and managing credentials.
          </p>
        </div>
      </div>

      {/* Users directory block */}
      <div className="p-6 bg-white border border-violet-100 rounded-3xl shadow-sm space-y-6 text-left">
        <div className="flex justify-between items-center bg-violet-50/10 border-b border-violet-100/50 pb-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-violet-600" /> Database Users Directory ({platformUsers.length})
          </h2>
          <span className="text-[10px] font-bold text-violet-600 uppercase tracking-widest bg-violet-100 px-3 py-1 rounded-full border border-violet-300/25 font-sans">
            Secure connection pool active
          </span>
        </div>

        {loading ? (
          <div className="text-center py-20 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
            <span className="text-sm text-slate-550 pr-2 font-medium font-sans">Scanning user rows...</span>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-violet-100">
            <table className="w-full text-left text-xs text-slate-650 border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-violet-100 font-bold uppercase text-slate-400 text-[10px] tracking-wider font-mono">
                  <th className="p-4">Numerical ID</th>
                  <th className="p-4">Firebase Auth UID</th>
                  <th className="p-4">Email Address</th>
                  <th className="p-4">Name Badge</th>
                  <th className="p-4">System Role</th>
                  <th className="p-4 text-center">Privileges Switch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-100/50 font-medium text-slate-700">
                {platformUsers.map((item) => {
                  const isCurrent = item.uid === user?.uid;
                  return (
                    <tr key={item.id} className="hover:bg-violet-50/20 transition-colors">
                      <td className="p-4 font-bold text-slate-400 select-all font-mono">#{item.id}</td>
                      <td className="p-4 font-mono select-all text-[11px] text-slate-500">{item.uid.slice(0, 10)}...</td>
                      <td className="p-4 select-all flex items-center gap-1.5 pt-4 font-sans">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {item.email}
                      </td>
                      <td className="p-4 font-bold text-slate-800 font-sans">{item.name || 'Member'}</td>
                      <td className="p-4 font-sans">
                        <span className={`inline-block px-2.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                          item.role === 'creator'
                            ? 'bg-violet-55 border border-violet-150 text-violet-700'
                            : 'bg-indigo-50 border border-indigo-100 text-indigo-700'
                        }`}>
                          {item.role || 'user'}
                        </span>
                      </td>
                      <td className="p-4 text-center font-sans">
                        {isCurrent ? (
                          <span className="text-[10px] text-slate-400 font-bold tracking-wide italic select-none">Active Owner Profile</span>
                        ) : (
                          <button
                            onClick={() => handleChangeRole(item.id, item.role)}
                            disabled={submitting === item.id}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none ${
                              item.role === 'creator'
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100'
                                : 'bg-violet-100 hover:bg-violet-200 text-violet-800'
                            }`}
                          >
                            {submitting === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" />
                            ) : item.role === 'creator' ? (
                              'Revoke Creator'
                            ) : (
                              'Grant Creator'
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
export default AdminPanel;

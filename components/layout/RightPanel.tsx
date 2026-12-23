'use client';

import React, { useState } from 'react';
import { Send, Bot, Trophy, Swords, Zap } from 'lucide-react';
import { askCoach } from '@/lib/gemini';
import { motion } from 'framer-motion';

interface RightPanelProps {
  userXP: number;
  rivalXP: number;
  userLevel: number;
  rivalLevel: number;
  currentUser: string;
}

export default function RightPanel({ userXP, rivalXP, userLevel, rivalLevel, currentUser }: RightPanelProps) {
  const [messages, setMessages] = useState<{ role: 'user' | 'coach'; text: string }[]>([
    {
      role: 'coach',
      text: `Execução é a única métrica que importa, ${currentUser}. Complete suas missões hoje.`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    const reply = await askCoach(userMsg);

    setMessages((prev) => [...prev, { role: 'coach', text: reply }]);
    setLoading(false);
  };

  return (
    <aside className="w-80 h-screen fixed right-0 top-0 bg-[#070709] border-l border-[#1F1F26] flex flex-col justify-between p-4 z-40">
      <div className="flex flex-col h-full gap-4">
        {/* Placar 1v1 Top Mini-Widget */}
        <div className="bg-[#111115] border border-[#1F1F26] rounded-xl p-3 shadow-md">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-mono text-gray-400 flex items-center gap-1">
              <Swords size={14} className="text-[#E11D48]" /> PLACAR 1V1 REALTIME
            </span>
            <span className="text-[10px] bg-[#E11D48]/10 text-[#E11D48] border border-[#E11D48]/30 px-1.5 py-0.5 rounded font-mono">
              LIVE
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center">
            {/* Elídio */}
            <div className="bg-[#070709] p-2 rounded-lg border border-[#1F1F26]">
              <p className="text-xs font-bold text-gray-300">Elídio</p>
              <div className="flex items-center justify-center gap-1 my-1">
                <Zap size={12} className="text-[#E11D48]" />
                <span className="text-sm font-extrabold text-white">Nív {userLevel}</span>
              </div>
              <p className="text-[10px] text-gray-400 font-mono">{userXP} XP</p>
            </div>

            {/* Rival */}
            <div className="bg-[#070709] p-2 rounded-lg border border-[#1F1F26]">
              <p className="text-xs font-bold text-gray-300">Rival</p>
              <div className="flex items-center justify-center gap-1 my-1">
                <Trophy size={12} className="text-amber-500" />
                <span className="text-sm font-extrabold text-white">Nív {rivalLevel}</span>
              </div>
              <p className="text-[10px] text-gray-400 font-mono">{rivalXP} XP</p>
            </div>
          </div>

          {/* Mini progress bar comparison */}
          <div className="mt-3">
            <div className="h-1.5 w-full bg-[#070709] rounded-full overflow-hidden flex">
              <div
                className="bg-[#E11D48] h-full transition-all duration-500"
                style={{
                  width: `${(userXP / (userXP + rivalXP || 1)) * 100}%`
                }}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-500"
                style={{
                  width: `${(rivalXP / (userXP + rivalXP || 1)) * 100}%`
                }}
              />
            </div>
          </div>
        </div>

        {/* Coach IA Interactive Chat */}
        <div className="flex-1 bg-[#111115] border border-[#1F1F26] rounded-xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-3 border-b border-[#1F1F26] flex items-center justify-between bg-[#070709]/50">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-[#E11D48]/10 text-[#E11D48] rounded-lg">
                <Bot size={16} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">SOVEREIGN COACH</h3>
                <p className="text-[10px] text-gray-400 font-mono">IA TÁTICA ON-DEMAND</p>
              </div>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 font-sans text-xs">
            {messages.map((m, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] p-2.5 rounded-lg leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#E11D48] text-white rounded-br-none shadow-[0_0_10px_rgba(225,29,72,0.3)]'
                      : 'bg-[#070709] border border-[#1F1F26] text-gray-200 rounded-bl-none'
                  }`}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}
            {loading && (
              <div className="flex items-start">
                <div className="bg-[#070709] border border-[#1F1F26] text-gray-400 p-2 rounded-lg text-xs animate-pulse">
                  Analisando e gerando orientação...
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} className="p-2 border-t border-[#1F1F26] bg-[#070709]/30">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte ou reporte algo ao Coach..."
                className="flex-1 bg-[#070709] border border-[#1F1F26] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-[#E11D48] hover:bg-[#9F1239] text-white p-2 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50"
              >
                <Send size={14} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}

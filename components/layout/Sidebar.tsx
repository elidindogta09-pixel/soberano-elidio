'use client';

import React from 'react';
import {
  CheckSquare,
  Target,
  BarChart3,
  Swords,
  BookOpen,
  ShieldAlert,
  UserCheck
} from 'lucide-react';
import { motion } from 'framer-motion';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: 'Elídio' | 'Amigo';
  setCurrentUser: (user: 'Elídio' | 'Amigo') => void;
}

export default function Sidebar({ activeTab, setActiveTab, currentUser, setCurrentUser }: SidebarProps) {
  const menuItems = [
    { id: 'jardim', label: 'Central do Dia', icon: CheckSquare },
    { id: 'metas', label: 'Metas & Evolução', icon: Target },
    { id: 'stats', label: 'Estatísticas', icon: BarChart3 },
    { id: 'arena', label: 'Arena 1v1', icon: Swords },
    { id: 'library', label: 'Biblioteca & IA', icon: BookOpen },
  ];

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 bg-[#070709] border-r border-[#1F1F26] flex flex-col justify-between p-4 z-40">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 py-4 mb-6 border-b border-[#1F1F26]">
          <div className="bg-[#E11D48] p-2 rounded-lg text-white shadow-[0_0_15px_rgba(225,29,72,0.5)]">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wider text-white">SOBERANO</h1>
            <p className="text-xs text-[#E11D48] font-mono tracking-widest uppercase">ELÍDIO V15</p>
          </div>
        </div>

        {/* User Switcher */}
        <div className="mb-6 p-2 bg-[#111115] border border-[#1F1F26] rounded-lg">
          <label className="text-xs text-gray-400 font-mono block mb-2 px-1">USUÁRIO ATIVO</label>
          <div className="grid grid-cols-2 gap-1 bg-[#070709] p-1 rounded-md">
            <button
              onClick={() => setCurrentUser('Elídio')}
              className={`py-1.5 px-2 text-xs font-semibold rounded transition-all flex items-center justify-center gap-1 ${
                currentUser === 'Elídio'
                  ? 'bg-[#E11D48] text-white shadow-[0_0_10px_rgba(225,29,72,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <UserCheck size={12} />
              Elídio
            </button>
            <button
              onClick={() => setCurrentUser('Amigo')}
              className={`py-1.5 px-2 text-xs font-semibold rounded transition-all flex items-center justify-center gap-1 ${
                currentUser === 'Amigo'
                  ? 'bg-[#E11D48] text-white shadow-[0_0_10px_rgba(225,29,72,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <UserCheck size={12} />
              Rival
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all relative ${
                  isActive
                    ? 'text-white bg-[#111115] border border-[#E11D48]/30 shadow-[inset_0_0_10px_rgba(225,29,72,0.1)]'
                    : 'text-gray-400 hover:text-white hover:bg-[#111115]/50'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 w-1 h-6 bg-[#E11D48] rounded-r-full shadow-[0_0_8px_#E11D48]"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon size={18} className={isActive ? 'text-[#E11D48]' : 'text-gray-400'} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer System Info */}
      <div className="p-3 bg-[#111115] border border-[#1F1F26] rounded-lg text-xs font-mono text-gray-500">
        <div className="flex justify-between items-center mb-1">
          <span>STATUS:</span>
          <span className="text-emerald-500 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            OPERACIONAL
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span>SISTEMA:</span>
          <span className="text-gray-300">V15 TACTICAL</span>
        </div>
      </div>
    </aside>
  );
}

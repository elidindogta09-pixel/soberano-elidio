'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckSquare, Target, BarChart3, Swords, BookOpen,
  Flame, Award, Plus, Trash2, CheckCircle2, Circle,
  ExternalLink, Sparkles, TrendingUp, RefreshCw, Zap, Trophy, ShieldAlert, AlertTriangle
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { summarizeLibraryItem, generateDiagnosis, generateDailyPriorityMission } from '@/lib/gemini';
import { motion, AnimatePresence } from 'framer-motion';

// Fallback initial state for localStorage / unauthenticated mode
const DEFAULT_USER_DATA = {
  profiles: {
    'Elídio': { id: 'elidio-id', username: 'Elídio', xp: 1250, level: 15, streak_days: 12 },
    'Amigo': { id: 'rival-id', username: 'Amigo', xp: 1100, level: 14, streak_days: 9 }
  },
  tasks: [
    { id: 't1', user_id: 'elidio-id', date: new Date().toISOString().split('T')[0], task_key: 'Treino de Força / Calistenia', completed: true, xp_earned: 100 },
    { id: 't2', user_id: 'elidio-id', date: new Date().toISOString().split('T')[0], task_key: 'Leitura Técnica (30 min)', completed: true, xp_earned: 80 },
    { id: 't3', user_id: 'elidio-id', date: new Date().toISOString().split('T')[0], task_key: 'Código / Projeto Prático', completed: false, xp_earned: 150 },
    { id: 't4', user_id: 'elidio-id', date: new Date().toISOString().split('T')[0], task_key: 'Dieta Limpa & Hidratação', completed: false, xp_earned: 50 },
    { id: 't5', user_id: 'elidio-id', date: new Date().toISOString().split('T')[0], task_key: 'Postura & Oratória', completed: false, xp_earned: 70 },

    // Rival tasks
    { id: 'rt1', user_id: 'rival-id', date: new Date().toISOString().split('T')[0], task_key: 'Treino de Força / Calistenia', completed: true, xp_earned: 100 },
    { id: 'rt2', user_id: 'rival-id', date: new Date().toISOString().split('T')[0], task_key: 'Leitura Técnica (30 min)', completed: true, xp_earned: 80 },
    { id: 'rt3', user_id: 'rival-id', date: new Date().toISOString().split('T')[0], task_key: 'Código / Projeto Prático', completed: true, xp_earned: 150 },
    { id: 'rt4', user_id: 'rival-id', date: new Date().toISOString().split('T')[0], task_key: 'Dieta Limpa & Hidratação', completed: false, xp_earned: 50 },
    { id: 'rt5', user_id: 'rival-id', date: new Date().toISOString().split('T')[0], task_key: 'Postura & Oratória', completed: false, xp_earned: 70 }
  ],
  goals: [
    { id: 'g1', user_id: 'elidio-id', pillar: 'Corpo/Força', title: 'Atingir 15% de BF e dominar barra fixa com +15kg', current_value: 75, target_value: 100, status: 'active' },
    { id: 'g2', user_id: 'elidio-id', pillar: 'Estudos', title: 'Ler 12 livros de alta performance e engenharia', current_value: 8, target_value: 12, status: 'active' },
    { id: 'g3', user_id: 'elidio-id', pillar: 'Projetos/Financeiro', title: 'Lançar 3 produtos SaaS rentáveis no ar', current_value: 2, target_value: 3, status: 'active' },
    { id: 'g4', user_id: 'rival-id', pillar: 'Corpo/Força', title: 'Correr 10km em abaixo de 45 minutos', current_value: 7, target_value: 10, status: 'active' },
    { id: 'g5', user_id: 'rival-id', pillar: 'Estudos', title: 'Concluir certificação avançada de arquitetura', current_value: 3, target_value: 5, status: 'active' }
  ],
  library: [
    { id: 'l1', user_id: 'elidio-id', title: 'Atomic Habits (James Clear)', source_type: 'book', url: 'https://jamesclear.com/habits', summary: 'Pequenas mudanças geram resultados notáveis através de sistemas consistentes.', action_steps: ['Reduzir atrito dos bons hábitos', 'Aumentar atrito dos maus hábitos', 'Regra de 2 minutos para iniciar'] },
    { id: 'l2', user_id: 'elidio-id', title: 'Deep Work (Cal Newport)', source_type: 'book', url: 'https://calnewport.com/books/deep-work/', summary: 'A habilidade de focar sem distrações em tarefas cognitivas exigentes.', action_steps: ['Bloquear blocos de 2h sem celular', 'Eliminar redes sociais superficiais', 'Medir horas de foco profundo'] }
  ]
};

export default function JardimApp() {
  const [activeTab, setActiveTab] = useState('jardim');
  const [currentUser, setCurrentUser] = useState<'Elídio' | 'Amigo'>('Elídio');

  // States loaded from Supabase or LocalStorage fallback
  const [tasks, setTasks] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);
  const [library, setLibrary] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any>({});

  const [loadingSupabase, setLoadingSupabase] = useState(true);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  // New Goal & Library inputs
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalPillar, setNewGoalPillar] = useState('Corpo/Força');
  const [newGoalTarget, setNewGoalTarget] = useState('100');

  const [libQuery, setLibQuery] = useState('');
  const [libLoading, setLibLoading] = useState(false);

  // Stats diagnosis
  const [diagnosis, setDiagnosis] = useState('');
  const [diagLoading, setDiagLoading] = useState(false);
  const [dailyMission, setDailyMission] = useState('Executar todas as missões com foco total.');

  // Check env vars
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const groqKey = process.env.NEXT_PUBLIC_GROQ_API_KEY || process.env.GROQ_API_KEY || '';
  const hasEnvWarning = !supabaseUrl || !supabaseAnonKey || !groqKey;

  // Initialize data: Try Supabase first, fallback to LocalStorage if error or empty
  useEffect(() => {
    async function loadData() {
      setLoadingSupabase(true);
      try {
        // Test supabase connection
        const { data: profs, error: profErr } = await supabase.from('profiles').select('*');
        if (profErr || !profs || profs.length === 0) {
          throw new Error(profErr?.message || 'Supabase tables or connection uninitialized/empty');
        }

        // If supabase works, load actual data
        const { data: tData } = await supabase.from('daily_logs').select('*');
        const { data: gData } = await supabase.from('goals').select('*');
        const { data: lData } = await supabase.from('library_notes').select('*');

        const profMap: any = {};
        profs.forEach((p: any) => { profMap[p.username] = p; });

        setProfiles(profMap['Elídio'] ? profMap : DEFAULT_USER_DATA.profiles);
        setTasks(tData && tData.length > 0 ? tData : DEFAULT_USER_DATA.tasks);
        setGoals(gData && gData.length > 0 ? gData : DEFAULT_USER_DATA.goals);
        setLibrary(lData && lData.length > 0 ? lData : DEFAULT_USER_DATA.library);
        setSupabaseError(null);
      } catch (err: any) {
        console.warn("Supabase connection fallback to localStorage:", err.message);
        setSupabaseError(err.message);

        // Load from localStorage or default
        const saved = localStorage.getItem('soberano_v15_data');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setProfiles(parsed.profiles || DEFAULT_USER_DATA.profiles);
            setTasks(parsed.tasks || DEFAULT_USER_DATA.tasks);
            setGoals(parsed.goals || DEFAULT_USER_DATA.goals);
            setLibrary(parsed.library || DEFAULT_USER_DATA.library);
          } catch (e) {
            loadDefaults();
          }
        } else {
          loadDefaults();
        }
      } finally {
        setLoadingSupabase(false);
      }
    }

    loadData();
    generateDailyPriorityMission().then(setDailyMission);
  }, []);

  function loadDefaults() {
    setProfiles(DEFAULT_USER_DATA.profiles);
    setTasks(DEFAULT_USER_DATA.tasks);
    setGoals(DEFAULT_USER_DATA.goals);
    setLibrary(DEFAULT_USER_DATA.library);
    saveToLocalStorage(DEFAULT_USER_DATA);
  }

  function saveToLocalStorage(newData: { profiles: any, tasks: any, goals: any, library: any }) {
    localStorage.setItem('soberano_v15_data', JSON.stringify(newData));
  }

  function persistAll(newTasks: any[], newGoals: any[], newLib: any[], newProfs: any) {
    setTasks(newTasks);
    setGoals(newGoals);
    setLibrary(newLib);
    setProfiles(newProfs);
    saveToLocalStorage({ profiles: newProfs, tasks: newTasks, goals: newGoals, library: newLib });
  }

  // Toggle Task Handler with XP calculation
  const handleToggleTask = async (taskId: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    const willComplete = !targetTask.completed;
    const xpReward = targetTask.xp_earned || 50;

    // Update local state first for instant response
    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, completed: willComplete } : t);

    // Update profile XP
    const currentProf = profiles[currentUser] || { xp: 1250, level: 15 };
    const xpDiff = willComplete ? xpReward : -xpReward;
    const newXP = Math.max(0, (currentProf.xp || 0) + xpDiff);
    const newLevel = Math.floor(newXP / 500) + 1;

    const updatedProfiles = {
      ...profiles,
      [currentUser]: { ...currentProf, xp: newXP, level: newLevel }
    };

    persistAll(updatedTasks, goals, library, updatedProfiles);

    // Try sync with Supabase if possible
    try {
      await supabase.from('daily_logs').upsert({
        id: taskId,
        user_id: currentProf.id || 'elidio-id',
        date: todayStr,
        task_key: targetTask.task_key,
        completed: willComplete,
        xp_earned: xpReward
      });
      await supabase.from('profiles').update({ xp: newXP, level: newLevel }).eq('username', currentUser);
    } catch (e) {
      // Offline / LocalStorage handled already
    }
  };

  // Add Goal Handler
  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;

    const currentProf = profiles[currentUser] || { id: 'elidio-id' };
    const newGoalObj = {
      id: 'g_' + Date.now(),
      user_id: currentProf.id || 'elidio-id',
      pillar: newGoalPillar,
      title: newGoalTitle.trim(),
      current_value: 0,
      target_value: Number(newGoalTarget) || 100,
      status: 'active'
    };

    const updatedGoals = [newGoalObj, ...goals];
    persistAll(tasks, updatedGoals, library, profiles);
    setNewGoalTitle('');

    try {
      await supabase.from('goals').insert(newGoalObj);
    } catch (e) {}
  };

  // Update Goal Progress Handler
  const handleUpdateGoalProgress = async (goalId: string, delta: number) => {
    const updatedGoals = goals.map(g => {
      if (g.id === goalId) {
        const newVal = Math.min(g.target_value, Math.max(0, g.current_value + delta));
        return { ...g, current_value: newVal, status: newVal >= g.target_value ? 'completed' : 'active' };
      }
      return g;
    });

    persistAll(tasks, updatedGoals, library, profiles);

    const updatedG = updatedGoals.find(g => g.id === goalId);
    if (updatedG) {
      try {
        await supabase.from('goals').update({ current_value: updatedG.current_value, status: updatedG.status }).eq('id', goalId);
      } catch (e) {}
    }
  };

  // Delete Goal Handler
  const handleDeleteGoal = async (goalId: string) => {
    const updatedGoals = goals.filter(g => g.id !== goalId);
    persistAll(tasks, updatedGoals, library, profiles);
    try {
      await supabase.from('goals').delete().eq('id', goalId);
    } catch (e) {}
  };

  // Library AI Summarize
  const handleSummarizeLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libQuery.trim() || libLoading) return;

    setLibLoading(true);
    const res = await summarizeLibraryItem(libQuery);
    setLibLoading(false);

    const currentProf = profiles[currentUser] || { id: 'elidio-id' };
    const newItem = {
      id: 'lib_' + Date.now(),
      user_id: currentProf.id || 'elidio-id',
      title: res.title || libQuery,
      source_type: 'book/article',
      url: libQuery,
      summary: res.summary || 'Resumo gerado por IA.',
      action_steps: res.action_steps || ['Aplicar conceito hoje']
    };

    const updatedLib = [newItem, ...library];
    persistAll(tasks, goals, updatedLib, profiles);
    setLibQuery('');

    try {
      await supabase.from('library_notes').insert(newItem);
    } catch (e) {}
  };

  // Delete Library Item
  const handleDeleteLibrary = async (id: string) => {
    const updatedLib = library.filter(l => l.id !== id);
    persistAll(tasks, goals, updatedLib, profiles);
    try {
      await supabase.from('library_notes').delete().eq('id', id);
    } catch (e) {}
  };

  // Generate Diagnosis
  const handleGenerateDiagnosis = async () => {
    setDiagLoading(true);
    const userTasks = tasks.filter(t => t.user_id === (profiles[currentUser]?.id || 'elidio-id'));
    const userGoals = goals.filter(g => g.user_id === (profiles[currentUser]?.id || 'elidio-id'));
    const report = await generateDiagnosis(userTasks, userGoals);
    setDiagnosis(report);
    setDiagLoading(false);
  };

  const elidioProf = profiles['Elídio'] || { xp: 1250, level: 15, streak_days: 12 };
  const amigoProf = profiles['Amigo'] || { xp: 1100, level: 14, streak_days: 9 };

  return (
    <div className="flex font-sans text-white bg-[#070709] min-h-screen">
      {/* Sidebar */}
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
                Rival
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="space-y-1">
            {[
              { id: 'jardim', label: 'Central do Dia', icon: CheckSquare },
              { id: 'metas', label: 'Metas & Evolução', icon: Target },
              { id: 'stats', label: 'Estatísticas', icon: BarChart3 },
              { id: 'arena', label: 'Arena 1v1', icon: Swords },
              { id: 'library', label: 'Biblioteca & IA', icon: BookOpen },
            ].map((item) => {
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
              {supabaseError ? 'LOCAL (FALLBACK)' : 'SUPABASE ON'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span>SISTEMA:</span>
            <span className="text-gray-300">V15 TACTICAL</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 ml-64 mr-80 min-h-screen bg-[#070709] p-8 overflow-y-auto">
        {/* TAB 1: CENTRAL DO DIA (JARDIM) */}
        {activeTab === 'jardim' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-[#E11D48]/10 to-transparent pointer-events-none" />
              <div>
                <span className="text-xs font-mono text-[#E11D48] bg-[#E11D48]/10 px-2.5 py-1 rounded-full border border-[#E11D48]/30">
                  MISSÃO DIÁRIA // {currentUser.toUpperCase()}
                </span>
                <h1 className="text-2xl font-bold mt-2 text-white">Central do Dia & Checklist</h1>
                <p className="text-gray-400 text-sm mt-1">Marque suas tarefas diárias, ganhe XP instantaneamente e suba de nível.</p>
              </div>
              <div className="flex gap-4">
                <div className="text-right bg-[#070709] border border-[#1F1F26] px-4 py-2 rounded-xl">
                  <p className="text-xs font-mono text-gray-400">XP TOTAL</p>
                  <p className="text-xl font-extrabold text-[#E11D48]">{profiles[currentUser]?.xp || 1250} XP</p>
                </div>
                <div className="text-right bg-[#070709] border border-[#1F1F26] px-4 py-2 rounded-xl">
                  <p className="text-xs font-mono text-gray-400">NÍVEL TÁTICO</p>
                  <p className="text-xl font-extrabold text-white">Nív {profiles[currentUser]?.level || 15}</p>
                </div>
              </div>
            </div>

            {/* Daily Priority Banner */}
            <div className="bg-[#111115] border border-[#E11D48]/30 p-4 rounded-xl flex items-center gap-3">
              <Sparkles size={20} className="text-[#E11D48] shrink-0 animate-pulse" />
              <div>
                <p className="text-xs font-mono text-[#E11D48] uppercase">DIRETRIZ PRIORITÁRIA DE HOJE</p>
                <p className="text-sm font-semibold text-gray-200">{dailyMission}</p>
              </div>
            </div>

            {/* Task Checklist */}
            <div className="bg-[#111115] border border-[#1F1F26] rounded-2xl p-6 shadow-md">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <CheckSquare size={20} className="text-[#E11D48]" /> Checklist de Tarefas Diárias
              </h3>

              <div className="space-y-3">
                {tasks
                  .filter(t => t.user_id === (profiles[currentUser]?.id || (currentUser === 'Elídio' ? 'elidio-id' : 'rival-id')))
                  .map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleToggleTask(task.id)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        task.completed
                          ? 'bg-[#E11D48]/10 border-[#E11D48]/40 text-gray-300'
                          : 'bg-[#070709] border-[#1F1F26] hover:border-gray-700 text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {task.completed ? (
                          <CheckCircle2 size={22} className="text-[#E11D48] shrink-0" />
                        ) : (
                          <Circle size={22} className="text-gray-500 shrink-0" />
                        )}
                        <span className={`font-medium text-sm ${task.completed ? 'line-through text-gray-400' : ''}`}>
                          {task.task_key}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#111115] border border-[#1F1F26] text-[#E11D48]">
                          +{task.xp_earned || 50} XP
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: METAS & EVOLUÇÃO */}
        {activeTab === 'metas' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-lg">
              <div>
                <span className="text-xs font-mono text-[#E11D48] bg-[#E11D48]/10 px-2.5 py-1 rounded-full border border-[#E11D48]/30">
                  ESTRATÉGIA DE LONGO PRAZO
                </span>
                <h1 className="text-2xl font-bold mt-2 text-white">Metas & Evolução Tática</h1>
                <p className="text-gray-400 text-sm mt-1">Gerencie seus pilares de crescimento e avance em direção ao topo.</p>
              </div>
            </div>

            {/* Add Goal Form */}
            <form onSubmit={handleAddGoal} className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl shadow-md flex flex-col md:flex-row gap-3">
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Nova meta tática (ex: Dominar Next.js 16)..."
                className="flex-1 bg-[#070709] border border-[#1F1F26] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#E11D48]"
              />
              <select
                value={newGoalPillar}
                onChange={(e) => setNewGoalPillar(e.target.value)}
                className="bg-[#070709] border border-[#1F1F26] rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-[#E11D48]"
              >
                <option value="Corpo/Força">Corpo/Força</option>
                <option value="Estudos">Estudos</option>
                <option value="Projetos/Financeiro">Projetos/Financeiro</option>
                <option value="Comunicação/Postura">Comunicação/Postura</option>
              </select>
              <input
                type="number"
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                placeholder="Meta (ex: 100)"
                className="w-28 bg-[#070709] border border-[#1F1F26] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="submit"
                className="bg-[#E11D48] hover:bg-[#9F1239] text-white font-bold px-6 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm shadow-[0_0_15px_rgba(225,29,72,0.3)]"
              >
                <Plus size={16} /> Adicionar Meta
              </button>
            </form>

            {/* Goals Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals
                .filter(g => g.user_id === (profiles[currentUser]?.id || (currentUser === 'Elídio' ? 'elidio-id' : 'rival-id')))
                .map((goal) => {
                  const percent = Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));
                  return (
                    <div key={goal.id} className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl shadow-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[10px] font-mono bg-[#E11D48]/10 text-[#E11D48] border border-[#E11D48]/30 px-2 py-0.5 rounded">
                            {goal.pillar}
                          </span>
                          <button
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="text-gray-500 hover:text-[#E11D48] transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <h4 className="font-bold text-base text-white mb-2">{goal.title}</h4>
                      </div>

                      <div className="mt-4">
                        <div className="flex justify-between items-center text-xs font-mono text-gray-400 mb-1">
                          <span>Progresso: {goal.current_value} / {goal.target_value}</span>
                          <span className="text-[#E11D48] font-bold">{percent}%</span>
                        </div>
                        <div className="h-2 w-full bg-[#070709] rounded-full overflow-hidden border border-[#1F1F26]">
                          <div
                            className="bg-[#E11D48] h-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>

                        {/* Quick increment buttons */}
                        <div className="flex gap-2 mt-3 pt-3 border-t border-[#1F1F26]">
                          <button
                            onClick={() => handleUpdateGoalProgress(goal.id, 1)}
                            className="flex-1 bg-[#070709] hover:bg-[#1F1F26] border border-[#1F1F26] text-xs py-1.5 rounded-lg text-gray-300 font-mono transition-colors"
                          >
                            +1 Avançar
                          </button>
                          <button
                            onClick={() => handleUpdateGoalProgress(goal.id, 10)}
                            className="flex-1 bg-[#070709] hover:bg-[#1F1F26] border border-[#1F1F26] text-xs py-1.5 rounded-lg text-gray-300 font-mono transition-colors"
                          >
                            +10 Avançar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB 3: ESTATÍSTICAS & DIAGNÓSTICO IA */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-lg">
              <div>
                <span className="text-xs font-mono text-[#E11D48] bg-[#E11D48]/10 px-2.5 py-1 rounded-full border border-[#E11D48]/30">
                  DIAGNÓSTICO TÁTICO
                </span>
                <h1 className="text-2xl font-bold mt-2 text-white">Estatísticas & Análise Gemini</h1>
                <p className="text-gray-400 text-sm mt-1">Análise de desempenho gerada por inteligência artificial soberana.</p>
              </div>
              <button
                onClick={handleGenerateDiagnosis}
                disabled={diagLoading}
                className="bg-[#E11D48] hover:bg-[#9F1239] text-white font-bold px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 text-sm shadow-[0_0_15px_rgba(225,29,72,0.3)] disabled:opacity-50"
              >
                <RefreshCw size={16} className={diagLoading ? 'animate-spin' : ''} />
                {diagLoading ? 'Analisando...' : 'Gerar Diagnóstico IA'}
              </button>
            </div>

            {/* AI Diagnosis Output Card */}
            <div className="bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-md">
              <h3 className="text-base font-bold mb-3 flex items-center gap-2 text-[#E11D48]">
                <Sparkles size={18} /> Relatório de Desempenho // {currentUser}
              </h3>
              <div className="bg-[#070709] border border-[#1F1F26] p-4 rounded-xl text-sm text-gray-200 leading-relaxed font-sans whitespace-pre-wrap">
                {diagnosis || 'Clique em "Gerar Diagnóstico IA" acima para receber a análise crítica e orientações táticas baseadas em seus logs atuais.'}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl">
                <p className="text-xs font-mono text-gray-400 mb-1">XP ACUMULADO</p>
                <p className="text-2xl font-black text-white">{profiles[currentUser]?.xp || 1250}</p>
                <p className="text-xs text-emerald-500 mt-2 flex items-center gap-1 font-mono">
                  <TrendingUp size={14} /> Alta performance ativa
                </p>
              </div>
              <div className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl">
                <p className="text-xs font-mono text-gray-400 mb-1">NÍVEL DE AUTORIDADE</p>
                <p className="text-2xl font-black text-[#E11D48]">Nível {profiles[currentUser]?.level || 15}</p>
                <p className="text-xs text-gray-400 mt-2 font-mono">Próximo nível em {(profiles[currentUser]?.level || 15) * 500} XP</p>
              </div>
              <div className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl">
                <p className="text-xs font-mono text-gray-400 mb-1">STREAK DE DIAS</p>
                <p className="text-2xl font-black text-amber-500">{profiles[currentUser]?.streak_days || 12} Dias</p>
                <p className="text-xs text-amber-400 mt-2 flex items-center gap-1 font-mono">
                  <Flame size={14} /> Consistência inabalável
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ARENA 1V1 (COMPARAÇÃO ELÍDIO VS AMIGO) */}
        {activeTab === 'arena' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-lg">
              <div>
                <span className="text-xs font-mono text-[#E11D48] bg-[#E11D48]/10 px-2.5 py-1 rounded-full border border-[#E11D48]/30">
                  DUELO DE TÍTÂNIO 1V1
                </span>
                <h1 className="text-2xl font-bold mt-2 text-white">Arena de Comparação de Perfis</h1>
                <p className="text-gray-400 text-sm mt-1">Comparação direta entre Elídio e o Rival em tempo real.</p>
              </div>
            </div>

            {/* Head-to-Head Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Elídio Profile */}
              <div className="bg-[#111115] border-2 border-[#E11D48]/50 p-6 rounded-2xl shadow-[0_0_20px_rgba(225,29,72,0.15)]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-extrabold text-white">Elídio</h3>
                  <span className="bg-[#E11D48] text-white text-xs font-mono px-3 py-1 rounded-full">
                    Nív {elidioProf.level}
                  </span>
                </div>
                <div className="space-y-3 font-mono text-xs">
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">XP Total:</span>
                    <span className="text-[#E11D48] font-bold">{elidioProf.xp} XP</span>
                  </div>
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">Streak:</span>
                    <span className="text-amber-500 font-bold">{elidioProf.streak_days} Dias</span>
                  </div>
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">Tarefas Concluídas Hoje:</span>
                    <span className="text-emerald-400 font-bold">
                      {tasks.filter(t => t.user_id === (elidioProf.id || 'elidio-id') && t.completed).length} / 5
                    </span>
                  </div>
                </div>
              </div>

              {/* Rival Profile */}
              <div className="bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-extrabold text-white">Rival</h3>
                  <span className="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-xs font-mono px-3 py-1 rounded-full">
                    Nív {amigoProf.level}
                  </span>
                </div>
                <div className="space-y-3 font-mono text-xs">
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">XP Total:</span>
                    <span className="text-amber-500 font-bold">{amigoProf.xp} XP</span>
                  </div>
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">Streak:</span>
                    <span className="text-amber-500 font-bold">{amigoProf.streak_days} Dias</span>
                  </div>
                  <div className="flex justify-between bg-[#070709] p-3 rounded-xl border border-[#1F1F26]">
                    <span className="text-gray-400">Tarefas Concluídas Hoje:</span>
                    <span className="text-emerald-400 font-bold">
                      {tasks.filter(t => t.user_id === (amigoProf.id || 'rival-id') && t.completed).length} / 5
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: BIBLIOTECA & IA */}
        {activeTab === 'library' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-lg">
              <div>
                <span className="text-xs font-mono text-[#E11D48] bg-[#E11D48]/10 px-2.5 py-1 rounded-full border border-[#E11D48]/30">
                  CONHECIMENTO SOBERANO
                </span>
                <h1 className="text-2xl font-bold mt-2 text-white">Biblioteca & IA Resumos</h1>
                <p className="text-gray-400 text-sm mt-1">Insira um livro ou tema para gerar resumos instantâneos com IA.</p>
              </div>
            </div>

            {/* Add Library AI Search */}
            <form onSubmit={handleSummarizeLibrary} className="bg-[#111115] border border-[#1F1F26] p-5 rounded-2xl shadow-md flex gap-3">
              <input
                type="text"
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
                placeholder="Digite o nome de um livro, artigo ou tema (ex: Sapiens, Clean Code)..."
                className="flex-1 bg-[#070709] border border-[#1F1F26] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="submit"
                disabled={libLoading}
                className="bg-[#E11D48] hover:bg-[#9F1239] text-white font-bold px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 text-sm shadow-[0_0_15px_rgba(225,29,72,0.3)] disabled:opacity-50"
              >
                <Sparkles size={16} className={libLoading ? 'animate-spin' : ''} />
                {libLoading ? 'Resumindo com IA...' : 'Resumir com IA'}
              </button>
            </form>

            {/* Library Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {library.map((item) => (
                <div key={item.id} className="bg-[#111115] border border-[#1F1F26] p-6 rounded-2xl shadow-md flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] font-mono bg-[#E11D48]/10 text-[#E11D48] border border-[#E11D48]/30 px-2 py-0.5 rounded uppercase">
                        {item.source_type || 'Livro'}
                      </span>
                      <button
                        onClick={() => handleDeleteLibrary(item.id)}
                        className="text-gray-500 hover:text-[#E11D48] transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <h3 className="font-bold text-lg text-white mb-2">{item.title}</h3>
                    <p className="text-xs text-gray-300 leading-relaxed mb-4">{item.summary}</p>
                  </div>

                  {item.action_steps && item.action_steps.length > 0 && (
                    <div className="bg-[#070709] border border-[#1F1F26] p-3 rounded-xl">
                      <p className="text-[10px] font-mono text-[#E11D48] mb-2 uppercase">Ações Práticas Recomendadas:</p>
                      <ul className="space-y-1 text-xs text-gray-300">
                        {item.action_steps.map((step: string, sIdx: number) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="text-[#E11D48]">•</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Right Panel */}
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
                  <span className="text-sm font-extrabold text-white">Nív {elidioProf.level}</span>
                </div>
                <p className="text-[10px] text-gray-400 font-mono">{elidioProf.xp} XP</p>
              </div>

              {/* Rival */}
              <div className="bg-[#070709] p-2 rounded-lg border border-[#1F1F26]">
                <p className="text-xs font-bold text-gray-300">Rival</p>
                <div className="flex items-center justify-center gap-1 my-1">
                  <Trophy size={12} className="text-amber-500" />
                  <span className="text-sm font-extrabold text-white">Nív {amigoProf.level}</span>
                </div>
                <p className="text-[10px] text-gray-400 font-mono">{amigoProf.xp} XP</p>
              </div>
            </div>

            {/* Mini progress bar comparison */}
            <div className="mt-3">
              <div className="h-1.5 w-full bg-[#070709] rounded-full overflow-hidden flex">
                <div
                  className="bg-[#E11D48] h-full transition-all duration-500"
                  style={{
                    width: `${(elidioProf.xp / (elidioProf.xp + amigoProf.xp || 1)) * 100}%`
                  }}
                />
                <div
                  className="bg-amber-500 h-full transition-all duration-500"
                  style={{
                    width: `${(amigoProf.xp / (elidioProf.xp + amigoProf.xp || 1)) * 100}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Coach IA Interactive Chat */}
          <CoachChat currentUser={currentUser} />
        </div>
      </aside>
    </div>
  );
}

function CoachChat({ currentUser }: { currentUser: string }) {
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

    const { askCoach } = await import('@/lib/gemini');
    const reply = await askCoach(userMsg);

    setMessages((prev) => [...prev, { role: 'coach', text: reply }]);
    setLoading(false);
  };

  return (
    <div className="flex-1 bg-[#111115] border border-[#1F1F26] rounded-xl flex flex-col overflow-hidden">
      <div className="p-3 border-b border-[#1F1F26] flex items-center justify-between bg-[#070709]/50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#E11D48]/10 text-[#E11D48] rounded-lg">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">SOVEREIGN COACH</h3>
            <p className="text-[10px] text-gray-400 font-mono">IA TÁTICA ON-DEMAND</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 font-sans text-xs">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[85%] p-2.5 rounded-lg leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#E11D48] text-white rounded-br-none shadow-[0_0_10px_rgba(225,29,72,0.3)]'
                  : 'bg-[#070709] border border-[#1F1F26] text-gray-200 rounded-bl-none'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-start">
            <div className="bg-[#070709] border border-[#1F1F26] text-gray-400 p-2 rounded-lg text-xs animate-pulse">
              Analisando e gerando orientação...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-2 border-t border-[#1F1F26] bg-[#070709]/30">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte ao Coach..."
            className="flex-1 bg-[#070709] border border-[#1F1F26] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#E11D48]"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-[#E11D48] hover:bg-[#9F1239] text-white p-2 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50"
          >
            <Sparkles size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}

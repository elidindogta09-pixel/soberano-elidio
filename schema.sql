-- SOBERANO // ELÍDIO V15 - Database Schema

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    xp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    streak_days INTEGER DEFAULT 0,
    last_check_in DATE,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Daily logs for gamified tasks
CREATE TABLE IF NOT EXISTS daily_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    task_key TEXT NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    xp_earned INTEGER DEFAULT 0,
    UNIQUE(user_id, date, task_key)
);

-- Goals table
CREATE TABLE IF NOT EXISTS goals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    pillar TEXT NOT NULL, -- 'Corpo/Força', 'Estudos', 'Comunicação/Postura', 'Projetos/Financeiro'
    title TEXT NOT NULL,
    current_value NUMERIC DEFAULT 0,
    target_value NUMERIC NOT NULL,
    deadline DATE,
    status TEXT DEFAULT 'active', -- 'active', 'completed', 'failed'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Library & AI Notes
CREATE TABLE IF NOT EXISTS library_notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    source_type TEXT, -- 'book', 'video', 'article'
    url TEXT,
    summary TEXT,
    action_steps JSONB, -- Array of strings
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS Policies (Basic)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_notes ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read all (for Arena), but only update their own
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Daily Logs: Users can read all (for Arena), but only manage their own
CREATE POLICY "Daily logs are viewable by everyone" ON daily_logs FOR SELECT USING (true);
CREATE POLICY "Users can manage their own daily logs" ON daily_logs FOR ALL USING (auth.uid() = user_id);

-- Goals: Users can read all (for Arena), but only manage their own
CREATE POLICY "Goals are viewable by everyone" ON goals FOR SELECT USING (true);
CREATE POLICY "Users can manage their own goals" ON goals FOR ALL USING (auth.uid() = user_id);

-- Library Notes: Users can read all, but only manage their own
CREATE POLICY "Library notes are viewable by everyone" ON library_notes FOR SELECT USING (true);
CREATE POLICY "Users can manage their own library notes" ON library_notes FOR ALL USING (auth.uid() = user_id);

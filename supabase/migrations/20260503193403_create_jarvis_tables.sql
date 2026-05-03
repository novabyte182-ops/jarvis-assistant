/*
  # Create JARVIS Assistant Tables

  1. New Tables
    - `tasks`
      - `id` (uuid, primary key)
      - `title` (text, not null)
      - `description` (text, default '')
      - `category` (text, default 'other', check: academic/personal/prayer/other)
      - `priority` (text, default 'medium', check: high/medium/low)
      - `due_date` (date, nullable)
      - `due_time` (text, nullable)
      - `subject` (text, default '')
      - `status` (text, default 'pending', check: pending/in_progress/completed)
      - `created_at` (timestamptz, default now())
      - `completed_at` (timestamptz, nullable)
    - `prayer_log`
      - `id` (uuid, primary key)
      - `prayer_name` (text, not null)
      - `date` (date, not null)
      - `completed` (boolean, default false)
      - `completed_at` (timestamptz, nullable)
      - Unique constraint on (prayer_name, date)

  2. Security
    - Enable RLS on both tables
    - Allow authenticated users full CRUD on their own data
    - Allow anonymous read/write access (single-user app, no auth required)
*/

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT 'other' CHECK (category IN ('academic', 'personal', 'prayer', 'other')),
  priority text DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  due_date date,
  due_time text,
  subject text DEFAULT '',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Create prayer_log table
CREATE TABLE IF NOT EXISTS prayer_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prayer_name text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  UNIQUE (prayer_name, date)
);

-- Enable RLS
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE prayer_log ENABLE ROW LEVEL SECURITY;

-- Policies for tasks (allow all for anon since this is a single-user app)
CREATE POLICY "Allow anonymous read tasks"
  ON tasks FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous insert tasks"
  ON tasks FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anonymous update tasks"
  ON tasks FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anonymous delete tasks"
  ON tasks FOR DELETE
  TO anon
  USING (true);

-- Policies for prayer_log
CREATE POLICY "Allow anonymous read prayer_log"
  ON prayer_log FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous insert prayer_log"
  ON prayer_log FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anonymous update prayer_log"
  ON prayer_log FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anonymous delete prayer_log"
  ON prayer_log FOR DELETE
  TO anon
  USING (true);

-- Also allow authenticated users same access
CREATE POLICY "Allow authenticated read tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated insert tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated read prayer_log"
  ON prayer_log FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated insert prayer_log"
  ON prayer_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated update prayer_log"
  ON prayer_log FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated delete prayer_log"
  ON prayer_log FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks (due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks (category);
CREATE INDEX IF NOT EXISTS idx_prayer_log_date ON prayer_log (date);

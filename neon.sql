CREATE TABLE IF NOT EXISTS public.scenarios(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,workload jsonb NOT NULL,created_at timestamptz DEFAULT now());

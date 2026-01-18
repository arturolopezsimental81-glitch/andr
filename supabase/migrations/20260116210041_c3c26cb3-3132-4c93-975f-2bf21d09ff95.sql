-- ============ Ensure RLS enabled ============
alter table if exists public.meal_entries enable row level security;
alter table if exists public.custom_foods enable row level security;
alter table if exists public.nutrition_targets enable row level security;
alter table if exists public.completed_sessions enable row level security;

-- ============ Nutrition targets: 1 row per user (unique constraint) ============
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes WHERE indexname = 'nutrition_targets_user_id_unique'
    ) THEN
        CREATE UNIQUE INDEX nutrition_targets_user_id_unique ON public.nutrition_targets(user_id);
    END IF;
END $$;

-- ============ Owner-only policies ============

-- MEAL_ENTRIES
drop policy if exists "Users can view own meals" on public.meal_entries;
drop policy if exists "Users can insert own meals" on public.meal_entries;
drop policy if exists "Users can update own meals" on public.meal_entries;
drop policy if exists "Users can delete own meals" on public.meal_entries;

create policy "Users can view own meals"
on public.meal_entries for select to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own meals"
on public.meal_entries for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own meals"
on public.meal_entries for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own meals"
on public.meal_entries for delete to authenticated
using (auth.uid() = user_id);

-- CUSTOM_FOODS
drop policy if exists "Users can view own foods" on public.custom_foods;
drop policy if exists "Users can insert own foods" on public.custom_foods;
drop policy if exists "Users can update own foods" on public.custom_foods;
drop policy if exists "Users can delete own foods" on public.custom_foods;

create policy "Users can view own foods"
on public.custom_foods for select to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own foods"
on public.custom_foods for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own foods"
on public.custom_foods for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own foods"
on public.custom_foods for delete to authenticated
using (auth.uid() = user_id);

-- NUTRITION_TARGETS
drop policy if exists "Users can view own targets" on public.nutrition_targets;
drop policy if exists "Users can insert own targets" on public.nutrition_targets;
drop policy if exists "Users can update own targets" on public.nutrition_targets;
drop policy if exists "Users can delete own targets" on public.nutrition_targets;

create policy "Users can view own targets"
on public.nutrition_targets for select to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own targets"
on public.nutrition_targets for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own targets"
on public.nutrition_targets for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own targets"
on public.nutrition_targets for delete to authenticated
using (auth.uid() = user_id);

-- COMPLETED_SESSIONS
drop policy if exists "Users can view own sessions" on public.completed_sessions;
drop policy if exists "Users can insert own sessions" on public.completed_sessions;
drop policy if exists "Users can update own sessions" on public.completed_sessions;
drop policy if exists "Users can delete own sessions" on public.completed_sessions;

create policy "Users can view own sessions"
on public.completed_sessions for select to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own sessions"
on public.completed_sessions for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own sessions"
on public.completed_sessions for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own sessions"
on public.completed_sessions for delete to authenticated
using (auth.uid() = user_id);
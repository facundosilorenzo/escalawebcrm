-- CRM Escala Web: esquema inicial
-- Ejecutar en Supabase > SQL Editor (o con `supabase db push`).

create extension if not exists "pgcrypto";

-- ---------- Tipos ----------
create type user_role as enum ('admin', 'comercial');
create type legal_basis as enum ('consentimiento', 'interes_legitimo', 'relacion_previa');
create type interaction_type as enum (
  'nota', 'email_enviado', 'email_recibido', 'whatsapp', 'llamada',
  'reunion', 'formulario', 'cambio_etapa', 'consentimiento'
);
create type template_channel as enum ('email', 'whatsapp', 'formulario', 'redes');
create type enrollment_status as enum (
  'activa', 'parada_respuesta', 'parada_manual', 'parada_baja', 'completada'
);
create type outbox_status as enum ('pendiente', 'enviado', 'fallido', 'bloqueado');

-- ---------- Usuarios ----------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  role user_role not null default 'comercial',
  email_signature text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Crea el perfil al registrarse. El primer usuario es admin.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when (select count(*) from profiles) = 0 then 'admin'::user_role else 'comercial'::user_role end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active);
$$;

create or replace function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active);
$$;

-- ---------- Ajustes (una sola fila) ----------
create table settings (
  id boolean primary key default true check (id),
  company_name text not null default 'Escala Web',
  legal_name text not null default '',
  tax_id text not null default '',
  address text not null default '',
  sender_name text not null default '',
  sender_email text not null default '',
  daily_send_limit int not null default 20,
  send_window_start time not null default '09:00',
  send_window_end time not null default '19:00',
  timezone text not null default 'Europe/Madrid',
  legal_footer text not null default '',
  updated_at timestamptz not null default now()
);
insert into settings default values;

-- ---------- Búsquedas y caché de Google Places ----------
create table searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles (id) on delete set null,
  keyword text not null,
  area text not null,
  lat double precision,
  lng double precision,
  radius_km numeric,
  min_rating numeric,
  min_reviews int,
  max_reviews int,
  result_count int not null default 0,
  created_at timestamptz not null default now()
);

-- Copia temporal: los términos de Google solo permiten guardar place_id
-- de forma indefinida. refreshed_at controla el refresco (< 30 días).
create table places (
  place_id text primary key,
  name text not null,
  primary_type text,
  primary_type_label text,
  types text[] not null default '{}',
  address text,
  city text,
  phone text,
  phone_international text,
  website text,
  rating numeric,
  review_count int,
  opening_hours jsonb,
  maps_url text,
  lat double precision,
  lng double precision,
  business_status text,
  refreshed_at timestamptz not null default now()
);

create table search_results (
  search_id uuid not null references searches (id) on delete cascade,
  place_id text not null references places (place_id) on delete cascade,
  position int not null,
  primary key (search_id, place_id)
);

-- ---------- Pipeline ----------
create table pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null,
  color text not null default '#64748b',
  is_won boolean not null default false,
  is_lost boolean not null default false
);
insert into pipeline_stages (name, position, color, is_won, is_lost) values
  ('Nuevo', 1, '#64748b', false, false),
  ('Investigado', 2, '#0ea5e9', false, false),
  ('Contactado', 3, '#6366f1', false, false),
  ('Respondió', 4, '#a855f7', false, false),
  ('Reunión agendada', 5, '#f59e0b', false, false),
  ('Propuesta enviada', 6, '#f97316', false, false),
  ('Ganado', 7, '#16a34a', true, false),
  ('Perdido', 8, '#dc2626', false, true);

-- ---------- Leads ----------
create table leads (
  id uuid primary key default gen_random_uuid(),
  place_id text unique,                       -- evita duplicados
  business_name text not null,
  category text,
  area text,
  city text,
  address text,
  phone text,
  website text,
  email text,
  email_source text,                           -- web propia, google, manual
  email_is_generic boolean,
  contact_name text,
  contact_role text,
  rating numeric,
  review_count int,
  maps_url text,
  lat double precision,
  lng double precision,
  stage_id uuid references pipeline_stages (id) on delete set null,
  owner_id uuid references profiles (id) on delete set null,
  score int check (score between 0 and 100),
  score_breakdown jsonb not null default '[]',
  issues text[] not null default '{}',
  estimated_value numeric,
  next_action text,
  next_action_at timestamptz,
  legal_basis legal_basis,
  data_source text,                            -- ej. "Google Places, búsqueda 'peluquerías Málaga'"
  -- Consentimiento para comunicaciones comerciales por email (LSSI art. 21)
  email_consent boolean not null default false,
  email_consent_at timestamptz,
  email_consent_via text,                      -- llamada, formulario, whatsapp, email del cliente
  do_not_contact boolean not null default false,
  last_contacted_at timestamptz,
  replied_at timestamptz,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_stage_idx on leads (stage_id);
create index leads_owner_idx on leads (owner_id);
create index leads_score_idx on leads (score desc);

create table tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default '#64748b'
);
create table lead_tags (
  lead_id uuid not null references leads (id) on delete cascade,
  tag_id uuid not null references tags (id) on delete cascade,
  primary key (lead_id, tag_id)
);

-- ---------- Auditoría de la web y scoring ----------
create table site_audits (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  url text not null,
  https boolean,
  responsive boolean,
  pagespeed_mobile int,
  pagespeed_desktop int,
  lcp_ms int,
  has_contact_form boolean,
  has_whatsapp boolean,
  outdated_signals jsonb not null default '[]',
  issues text[] not null default '{}',
  raw jsonb,
  audited_at timestamptz not null default now()
);

create table score_rules (
  key text primary key,
  label text not null,
  points int not null,
  active boolean not null default true
);

-- ---------- Plantillas, interacciones, secuencias ----------
create table templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel template_channel not null,
  language text not null default 'es',
  subject text,
  body text not null,
  active boolean not null default true,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table interactions (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  user_id uuid references profiles (id) on delete set null,
  type interaction_type not null,
  subject text,
  body text,
  template_id uuid references templates (id) on delete set null,
  message_id text,
  created_at timestamptz not null default now()
);
create index interactions_lead_idx on interactions (lead_id, created_at desc);

create table sequences (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table sequence_steps (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references sequences (id) on delete cascade,
  step_order int not null,
  delay_days int not null default 0,
  template_id uuid not null references templates (id),
  unique (sequence_id, step_order)
);
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  sequence_id uuid not null references sequences (id) on delete cascade,
  status enrollment_status not null default 'activa',
  current_step int not null default 0,
  next_send_at timestamptz,
  started_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table outbox (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  enrollment_id uuid references enrollments (id) on delete set null,
  template_id uuid references templates (id) on delete set null,
  to_email text not null,
  subject text not null,
  body text not null,
  status outbox_status not null default 'pendiente',
  scheduled_at timestamptz not null default now(),
  sent_at timestamptz,
  message_id text,
  error text,
  ai_generated boolean not null default false,
  unsubscribe_token text not null default encode(gen_random_bytes(16), 'hex') unique,
  created_at timestamptz not null default now()
);
create index outbox_due_idx on outbox (status, scheduled_at);

create table suppression_list (
  id uuid primary key default gen_random_uuid(),
  email text,
  domain text,
  phone text,
  place_id text,
  reason text not null default '',
  source text not null default 'manual',      -- enlace_baja, manual
  created_at timestamptz not null default now()
);
create index suppression_email_idx on suppression_list (lower(email));
create index suppression_domain_idx on suppression_list (lower(domain));

-- ---------- Seguridad por filas (RLS) ----------
alter table profiles enable row level security;
alter table settings enable row level security;
alter table searches enable row level security;
alter table places enable row level security;
alter table search_results enable row level security;
alter table pipeline_stages enable row level security;
alter table leads enable row level security;
alter table tags enable row level security;
alter table lead_tags enable row level security;
alter table site_audits enable row level security;
alter table score_rules enable row level security;
alter table templates enable row level security;
alter table interactions enable row level security;
alter table sequences enable row level security;
alter table sequence_steps enable row level security;
alter table enrollments enable row level security;
alter table outbox enable row level security;
alter table suppression_list enable row level security;

-- Lectura: cualquier miembro activo ve todo.
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','searches','places','search_results','pipeline_stages',
    'leads','tags','lead_tags','site_audits','score_rules','templates','interactions','sequences',
    'sequence_steps','enrollments','outbox','suppression_list']
  loop
    execute format('create policy "%1$s_read" on %1$I for select using (is_member())', t);
  end loop;
end $$;

-- Escritura solo admin: ajustes, etapas, reglas, plantillas, secuencias, usuarios.
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','pipeline_stages','score_rules','templates',
    'sequences','sequence_steps']
  loop
    execute format('create policy "%1$s_admin_write" on %1$I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- Escritura de cualquier miembro: búsquedas, caché, etiquetas, exclusión.
do $$
declare t text;
begin
  foreach t in array array['searches','places','search_results','tags','suppression_list']
  loop
    execute format('create policy "%1$s_member_write" on %1$I for all using (is_member()) with check (is_member())', t);
  end loop;
end $$;

-- Leads: el admin edita todo; el comercial, los suyos o los sin asignar.
create policy leads_insert on leads for insert with check (is_member());
create policy leads_update on leads for update
  using (is_admin() or owner_id = auth.uid() or owner_id is null)
  with check (is_admin() or owner_id = auth.uid() or owner_id is null);
create policy leads_delete on leads for delete using (is_admin());

-- Tablas hijas de un lead: mismas reglas que el lead.
create or replace function can_edit_lead(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from leads where id = l
    and (is_admin() or owner_id = auth.uid() or owner_id is null));
$$;
do $$
declare t text;
begin
  foreach t in array array['lead_tags','site_audits','interactions','enrollments','outbox']
  loop
    execute format('create policy "%1$s_lead_write" on %1$I for all using (can_edit_lead(lead_id)) with check (can_edit_lead(lead_id))', t);
  end loop;
end $$;

-- updated_at automático
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger leads_touch before update on leads for each row execute function touch_updated_at();

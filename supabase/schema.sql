-- =====================================================================
-- Confeitaria Gestão — esquema do banco (Supabase / PostgreSQL)
-- Cole este arquivo inteiro em: Supabase > SQL Editor > New query > Run
-- Pode ser executado mais de uma vez sem causar erro.
-- =====================================================================

-- ---------- Tabelas ----------
create table if not exists public.ingredientes (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome              text not null,
  quantidade_compra numeric not null check (quantidade_compra > 0),
  unidade           text not null check (unidade in ('g', 'kg', 'ml', 'l', 'un')),
  preco             numeric not null check (preco >= 0),
  fonte             text not null default 'manual' check (fonte in ('manual', 'referencia', 'api')),
  atualizado_em     timestamptz not null default now(),
  created_at        timestamptz not null default now()
);

create table if not exists public.produtos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome          text not null,
  descricao     text not null default '',
  foto_url      text,
  rendimento    numeric not null default 1 check (rendimento > 0),
  itens         jsonb not null default '[]'::jsonb,
  outros_custos numeric not null default 0 check (outros_custos >= 0),
  margem        numeric not null default 40 check (margem >= 0 and margem <= 90),
  preco_venda   numeric check (preco_venda is null or preco_venda > 0),
  criado_em     timestamptz not null default now()
);

create table if not exists public.lancamentos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo       text not null check (tipo in ('entrada', 'saida')),
  descricao  text not null,
  valor      numeric not null check (valor > 0),
  categoria  text not null,
  data       date not null default current_date,
  produto_id uuid references public.produtos (id) on delete set null,
  quantidade numeric check (quantidade is null or quantidade > 0),
  created_at timestamptz not null default now()
);

create index if not exists ingredientes_user_idx on public.ingredientes (user_id);
create index if not exists produtos_user_idx     on public.produtos (user_id);
create index if not exists lancamentos_user_idx  on public.lancamentos (user_id, data desc);

-- ---------- Segurança: cada vendedor só enxerga os próprios dados (RLS) ----------
alter table public.ingredientes enable row level security;
alter table public.produtos     enable row level security;
alter table public.lancamentos  enable row level security;

drop policy if exists "dono acessa ingredientes" on public.ingredientes;
create policy "dono acessa ingredientes" on public.ingredientes
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "dono acessa produtos" on public.produtos;
create policy "dono acessa produtos" on public.produtos
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "dono acessa lancamentos" on public.lancamentos;
create policy "dono acessa lancamentos" on public.lancamentos
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Fotos dos produtos (Storage) ----------
-- Bucket público para leitura (as fotos aparecem por URL); só o dono envia/apaga,
-- e apenas dentro da própria pasta  <user_id>/arquivo.jpg
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists "fotos: dono envia" on storage.objects;
create policy "fotos: dono envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: dono atualiza" on storage.objects;
create policy "fotos: dono atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: dono apaga" on storage.objects;
create policy "fotos: dono apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- AP907 — esquema inicial

create extension if not exists pgcrypto;

create type public.product_status as enum ('nao_iniciado','em_analise','aguardando','comprado','nao_comprar');
create type public.product_priority as enum ('alta','media','baixa');
create type public.home_role as enum ('owner','member');

-- updated_at genérico
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.homes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.home_members (
  home_id uuid not null references public.homes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.home_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (home_id, user_id)
);
create index home_members_user_idx on public.home_members(user_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.homes(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  icon text not null default 'package',
  sort_order int not null default 0,
  in_scope boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (home_id, name)
);
create index categories_home_idx on public.categories(home_id);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, name)
);
create index subcategories_category_idx on public.subcategories(category_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.homes(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  quantity int not null default 1 check (quantity > 0 and quantity <= 999),
  priority public.product_priority not null default 'media',
  status public.product_status not null default 'nao_iniciado',
  estimated_price numeric(12,2) check (estimated_price is null or estimated_price >= 0),
  purchased_price numeric(12,2) check (purchased_price is null or purchased_price >= 0),
  purchased_at date,
  comments text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_home_idx on public.products(home_id);
create index products_category_idx on public.products(category_id);
create index products_subcategory_idx on public.products(subcategory_id);
create index products_status_idx on public.products(home_id, status);
create index products_created_by_idx on public.products(created_by);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_models (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  brand text check (brand is null or char_length(brand) <= 80),
  model text check (model is null or char_length(model) <= 120),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (coalesce(brand, model) is not null)
);
create index product_models_product_idx on public.product_models(product_id);
create trigger product_models_updated_at before update on public.product_models
  for each row execute function public.set_updated_at();

create table public.product_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  model_id uuid references public.product_models(id) on delete set null,
  store_name text not null check (char_length(store_name) between 1 and 80),
  product_url text check (product_url is null or product_url ~* '^https?://'),
  price numeric(12,2) check (price is null or price >= 0),
  notes text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_offers_product_idx on public.product_offers(product_id);
create index product_offers_model_idx on public.product_offers(model_id);
create unique index product_offers_one_favorite on public.product_offers(product_id) where is_favorite;
create trigger product_offers_updated_at before update on public.product_offers
  for each row execute function public.set_updated_at();

-- O modelo de uma opção precisa ser do mesmo produto
create or replace function public.check_offer_model() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.model_id is not null and not exists (
    select 1 from public.product_models m where m.id = new.model_id and m.product_id = new.product_id
  ) then
    raise exception 'O modelo não pertence a este produto';
  end if;
  return new;
end $$;
create trigger product_offers_check_model before insert or update on public.product_offers
  for each row execute function public.check_offer_model();

-- A subcategoria precisa ser do mesmo ambiente e o ambiente da mesma casa
create or replace function public.check_product_refs() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.categories c where c.id = new.category_id and c.home_id = new.home_id) then
    raise exception 'Ambiente inválido para esta casa';
  end if;
  if new.subcategory_id is not null and not exists (
    select 1 from public.subcategories s where s.id = new.subcategory_id and s.category_id = new.category_id
  ) then
    new.subcategory_id = null;
  end if;
  return new;
end $$;
create trigger products_check_refs before insert or update on public.products
  for each row execute function public.check_product_refs();

-- Permissões -------------------------------------------------------------
create schema if not exists private;

create or replace function private.is_home_member(h uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.home_members m where m.home_id = h and m.user_id = (select auth.uid()));
$$;
grant usage on schema private to authenticated;
grant execute on function private.is_home_member(uuid) to authenticated;

alter table public.homes enable row level security;
alter table public.home_members enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.products enable row level security;
alter table public.product_models enable row level security;
alter table public.product_offers enable row level security;

create policy homes_select on public.homes for select to authenticated
  using (private.is_home_member(id));
create policy homes_update on public.homes for update to authenticated
  using (private.is_home_member(id)) with check (private.is_home_member(id));

create policy members_select on public.home_members for select to authenticated
  using (private.is_home_member(home_id));

create policy categories_all on public.categories for all to authenticated
  using (private.is_home_member(home_id)) with check (private.is_home_member(home_id));

create policy subcategories_all on public.subcategories for all to authenticated
  using (exists (select 1 from public.categories c where c.id = category_id and private.is_home_member(c.home_id)))
  with check (exists (select 1 from public.categories c where c.id = category_id and private.is_home_member(c.home_id)));

create policy products_all on public.products for all to authenticated
  using (private.is_home_member(home_id)) with check (private.is_home_member(home_id));

create policy models_all on public.product_models for all to authenticated
  using (exists (select 1 from public.products p where p.id = product_id and private.is_home_member(p.home_id)))
  with check (exists (select 1 from public.products p where p.id = product_id and private.is_home_member(p.home_id)));

create policy offers_all on public.product_offers for all to authenticated
  using (exists (select 1 from public.products p where p.id = product_id and private.is_home_member(p.home_id)))
  with check (exists (select 1 from public.products p where p.id = product_id and private.is_home_member(p.home_id)));

-- Primeiro login: a primeira pessoa vira dona da casa AP907.
-- Depois disso, só entra quem já for membro (convites ficam para uma próxima versão).
create or replace function public.claim_home() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  h uuid;
begin
  if uid is null then
    raise exception 'Não autenticado';
  end if;
  select home_id into h from public.home_members where user_id = uid limit 1;
  if h is not null then
    return h;
  end if;
  select id into h from public.homes order by created_at limit 1;
  if h is null then
    return null;
  end if;
  if exists (select 1 from public.home_members where home_id = h) then
    return null; -- casa já tem dono: acesso só por convite
  end if;
  insert into public.home_members(home_id, user_id, role) values (h, uid, 'owner');
  return h;
end $$;
revoke execute on function public.claim_home() from public, anon;
grant execute on function public.claim_home() to authenticated;

-- Marcar favorita desmarcando a anterior, numa só transação
create or replace function public.set_favorite_offer(p_offer uuid, p_value boolean) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  pid uuid;
begin
  select product_id into pid from public.product_offers where id = p_offer;
  if pid is null then
    raise exception 'Opção não encontrada';
  end if;
  update public.product_offers set is_favorite = false where product_id = pid and is_favorite and id <> p_offer;
  update public.product_offers set is_favorite = p_value where id = p_offer;
end $$;
revoke execute on function public.set_favorite_offer(uuid, boolean) from public, anon;
grant execute on function public.set_favorite_offer(uuid, boolean) to authenticated;

-- Visão com o preço de referência de cada produto
create view public.product_overview with (security_invoker = true) as
select
  p.*,
  c.name as category_name,
  c.in_scope,
  s.name as subcategory_name,
  fav.price as favorite_price,
  fav.store_name as favorite_store,
  mn.min_price,
  coalesce(mn.offer_count, 0)::int as offer_count,
  coalesce(p.estimated_price, fav.price, mn.min_price) as ref_unit_price
from public.products p
join public.categories c on c.id = p.category_id
left join public.subcategories s on s.id = p.subcategory_id
left join lateral (
  select o.price, o.store_name from public.product_offers o
  where o.product_id = p.id and o.is_favorite limit 1
) fav on true
left join lateral (
  select min(o.price) as min_price, count(*) as offer_count from public.product_offers o
  where o.product_id = p.id
) mn on true;

grant select on public.product_overview to authenticated;

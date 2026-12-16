-- Cria o ambiente "Área de serviço" e move para ele os itens de lavanderia e limpeza
-- que estavam na Cozinha (subcategoria "Área de serviço"). Idempotente.
do $$
declare
  h uuid;
  cat uuid;
  coz uuid;
  old_sub uuid;
  s_lav uuid;
  s_limp uuid;
  s_util uuid;
begin
  select id into h from public.homes where name = 'AP907' limit 1;
  if h is null then return; end if;

  insert into public.categories (home_id, name, icon, sort_order, in_scope)
  values (h, 'Área de serviço', 'washing-machine', 5, true)
  on conflict (home_id, name) do nothing;
  select id into cat from public.categories where home_id = h and name = 'Área de serviço';

  insert into public.subcategories (category_id, name, sort_order)
  select cat, x.name, x.ord
  from (values ('Lavanderia', 1), ('Limpeza', 2), ('Utilidades', 3)) as x(name, ord)
  where not exists (select 1 from public.subcategories s where s.category_id = cat and s.name = x.name);
  select id into s_lav from public.subcategories where category_id = cat and name = 'Lavanderia';
  select id into s_limp from public.subcategories where category_id = cat and name = 'Limpeza';
  select id into s_util from public.subcategories where category_id = cat and name = 'Utilidades';

  select id into coz from public.categories where home_id = h and name = 'Cozinha';
  select id into old_sub from public.subcategories where category_id = coz and name = 'Área de serviço';

  if old_sub is not null then
    update public.products p set category_id = cat,
      subcategory_id = case
        when p.name in ('Máquina de lavar roupa', 'Varal', 'Prendedores de roupa', 'Ferro de passar', 'Tábua de passar') then s_lav
        when p.name in ('Kit vassoura, pá e rodo', 'Mop', 'Aspirador de pó', 'Balde') then s_limp
        else s_util
      end
    where p.subcategory_id = old_sub;
    delete from public.subcategories where id = old_sub;
  end if;

  insert into public.products (home_id, category_id, subcategory_id, name, quantity, priority)
  select h, cat, x.sub, x.name, x.qty, x.prio::public.product_priority
  from (values
    (s_lav, 'Cesto para roupas', 1, 'media'),
    (s_lav, 'Escova de lavar roupa', 1, 'baixa'),
    (s_limp, 'Panos de chão', 4, 'alta'),
    (s_limp, 'Flanelas', 6, 'media'),
    (s_limp, 'Escovas de limpeza', 2, 'media'),
    (s_util, 'Organizador de produtos de limpeza', 1, 'baixa')
  ) as x(sub, name, qty, prio)
  where not exists (select 1 from public.products p where p.home_id = h and p.category_id = cat and p.name = x.name);
end $$;

-- Josimar (16/12): forno air fryer no lugar do forno, sem micro-ondas, com lava-louças.
update public.products set name = 'Forno air fryer', comments = coalesce(comments, 'Substitui o forno convencional')
where name = 'Air fryer' and status <> 'comprado';

update public.products set name = 'Cooktop 4 bocas', comments = coalesce(comments, 'Sem forno: o forno air fryer cumpre essa função')
where name = 'Fogão ou cooktop 4 bocas' and status <> 'comprado';

delete from public.products p
where p.name = 'Micro-ondas' and p.status <> 'comprado'
  and not exists (select 1 from public.product_offers o where o.product_id = p.id);

insert into public.products (home_id, category_id, subcategory_id, name, quantity, priority, status)
select c.home_id, c.id, s.id, 'Máquina de lavar louça', 1, 'baixa', 'nao_iniciado'
from public.categories c
join public.subcategories s on s.category_id = c.id and s.name = 'Eletrodomésticos'
where c.name = 'Cozinha'
  and not exists (select 1 from public.products p where p.home_id = c.home_id and p.name ilike '%lavar lou%');

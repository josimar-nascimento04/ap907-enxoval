-- Reorganiza prioridades (pedido de 16/12): primeiro o que se usa no dia a dia da cozinha.
-- Eletros, itens de instalação, móveis, cama e decoração ficam para depois (baixa).
-- Itens já comprados ou marcados "não comprar" não mudam.
with ref as (
  select p.id, c.name as cat, s.name as sub, p.name
  from public.products p
  join public.categories c on c.id = p.category_id
  left join public.subcategories s on s.id = p.subcategory_id
  where p.status not in ('comprado', 'nao_comprar')
)
update public.products p
set priority = case
  when ref.cat = 'Cozinha' and ref.sub in ('Utensílios', 'Panelas e formas', 'Louças e talheres', 'Copos e xícaras', 'Têxteis', 'Organização')
    then 'alta'::public.product_priority
  when ref.sub in ('Eletrodomésticos', 'Eletroportáteis', 'Eletrônicos', 'Climatização', 'Iluminação', 'Cortinas',
                   'Box e chuveiro', 'Móveis', 'Cama e colchão', 'Decoração')
    or ref.name in ('Máquina de lavar roupa', 'Ferro de passar', 'Aspirador de pó', 'Varal')
    then 'baixa'::public.product_priority
  else 'media'::public.product_priority
end
from ref
where ref.id = p.id;

-- AP907 — casa, ambientes, subcategorias e lista base do enxoval
-- Lista montada a partir de guias de enxoval de casa nova (Shopee, QuintoAndar, Tenda, Jornal de Brasília),
-- adaptada para um casal e para os 4 ambientes do escopo inicial.

do $$
declare
  h uuid;
begin
  if exists (select 1 from public.homes) then
    return;
  end if;
  insert into public.homes(name) values ('AP907') returning id into h;

  insert into public.categories(home_id, name, icon, sort_order, in_scope) values
    (h, 'Sala', 'sofa', 1, true),
    (h, 'Cozinha', 'cooking-pot', 2, true),
    (h, 'Banheiro', 'bath', 3, true),
    (h, 'Quarto de casal', 'bed-double', 4, true);

  insert into public.subcategories(category_id, name, sort_order)
  select c.id, s.name, s.ord
  from public.categories c
  join (values
    ('Sala','Móveis',1),('Sala','Eletrônicos',2),('Sala','Climatização',3),('Sala','Iluminação',4),
    ('Sala','Cortinas',5),('Sala','Decoração',6),('Sala','Mesa posta',7),
    ('Cozinha','Eletrodomésticos',1),('Cozinha','Eletroportáteis',2),('Cozinha','Panelas e formas',3),
    ('Cozinha','Utensílios',4),('Cozinha','Louças e talheres',5),('Cozinha','Copos e xícaras',6),
    ('Cozinha','Organização',7),('Cozinha','Têxteis',8),('Cozinha','Móveis',9),('Cozinha','Área de serviço',10),
    ('Banheiro','Toalhas e tapetes',1),('Banheiro','Acessórios',2),('Banheiro','Box e chuveiro',3),
    ('Banheiro','Móveis',4),('Banheiro','Organização',5),('Banheiro','Limpeza',6),
    ('Quarto de casal','Móveis',1),('Quarto de casal','Cama e colchão',2),('Quarto de casal','Roupa de cama',3),
    ('Quarto de casal','Travesseiros',4),('Quarto de casal','Cortinas',5),('Quarto de casal','Iluminação',6),
    ('Quarto de casal','Climatização',7),('Quarto de casal','Organização',8),('Quarto de casal','Decoração',9)
  ) as s(cat, name, ord) on s.cat = c.name
  where c.home_id = h;

  insert into public.products(home_id, category_id, subcategory_id, name, quantity, priority, comments)
  select h, c.id, s.id, i.name, i.qty, i.prio::public.product_priority, i.comments
  from (values
    -- SALA
    ('Sala','Móveis','Sofá',1,'alta',null),
    ('Sala','Móveis','Rack ou painel para TV',1,'media',null),
    ('Sala','Móveis','Mesa de centro',1,'baixa',null),
    ('Sala','Móveis','Mesa de jantar',1,'media','Conferir medida do espaço antes de comprar'),
    ('Sala','Móveis','Cadeiras de jantar',4,'media',null),
    ('Sala','Móveis','Aparador ou buffet',1,'baixa',null),
    ('Sala','Eletrônicos','Smart TV',1,'media',null),
    ('Sala','Eletrônicos','Suporte de parede para TV',1,'media',null),
    ('Sala','Eletrônicos','Roteador Wi-Fi',1,'alta',null),
    ('Sala','Eletrônicos','Filtro de linha',2,'media',null),
    ('Sala','Climatização','Ventilador',1,'alta',null),
    ('Sala','Iluminação','Luminária ou plafon de teto',1,'media',null),
    ('Sala','Iluminação','Luminária de chão ou abajur',1,'baixa',null),
    ('Sala','Iluminação','Lâmpadas LED',10,'alta','Para a casa toda'),
    ('Sala','Cortinas','Cortina ou persiana',1,'media',null),
    ('Sala','Cortinas','Varão ou trilho para cortina',1,'media',null),
    ('Sala','Decoração','Tapete',1,'baixa',null),
    ('Sala','Decoração','Almofadas',4,'baixa',null),
    ('Sala','Decoração','Manta para sofá',1,'baixa',null),
    ('Sala','Decoração','Quadros',3,'baixa',null),
    ('Sala','Decoração','Plantas e vasos',3,'baixa',null),
    ('Sala','Decoração','Espelho decorativo',1,'baixa',null),
    ('Sala','Decoração','Organizador de fios',1,'baixa',null),
    ('Sala','Mesa posta','Toalha de mesa',2,'baixa',null),
    ('Sala','Mesa posta','Jogo americano',4,'baixa',null),
    ('Sala','Mesa posta','Guardanapos de tecido',6,'baixa',null),
    -- COZINHA
    ('Cozinha','Eletrodomésticos','Geladeira',1,'alta',null),
    ('Cozinha','Eletrodomésticos','Fogão ou cooktop 4 bocas',1,'alta',null),
    ('Cozinha','Eletrodomésticos','Micro-ondas',1,'media',null),
    ('Cozinha','Eletrodomésticos','Purificador ou filtro de água',1,'alta',null),
    ('Cozinha','Eletrodomésticos','Depurador ou coifa',1,'baixa',null),
    ('Cozinha','Eletroportáteis','Air fryer',1,'media',null),
    ('Cozinha','Eletroportáteis','Liquidificador',1,'media',null),
    ('Cozinha','Eletroportáteis','Cafeteira',1,'media',null),
    ('Cozinha','Eletroportáteis','Chaleira elétrica',1,'baixa',null),
    ('Cozinha','Eletroportáteis','Sanduicheira ou grill',1,'baixa',null),
    ('Cozinha','Eletroportáteis','Mixer de mão',1,'baixa',null),
    ('Cozinha','Eletroportáteis','Batedeira',1,'baixa',null),
    ('Cozinha','Panelas e formas','Jogo de panelas',1,'alta',null),
    ('Cozinha','Panelas e formas','Panela de pressão',1,'alta',null),
    ('Cozinha','Panelas e formas','Frigideira antiaderente grande',1,'alta',null),
    ('Cozinha','Panelas e formas','Frigideira pequena',1,'media',null),
    ('Cozinha','Panelas e formas','Leiteira',1,'media',null),
    ('Cozinha','Panelas e formas','Assadeiras',2,'media',null),
    ('Cozinha','Panelas e formas','Refratários de vidro',3,'media',null),
    ('Cozinha','Utensílios','Jogo de facas',1,'alta',null),
    ('Cozinha','Utensílios','Tábua de corte',2,'alta',null),
    ('Cozinha','Utensílios','Kit de utensílios de silicone',1,'alta','Espátula, concha, escumadeira e pegador'),
    ('Cozinha','Utensílios','Colheres de pau',2,'media',null),
    ('Cozinha','Utensílios','Abridor de latas e garrafas',1,'media',null),
    ('Cozinha','Utensílios','Escorredor de macarrão',1,'media',null),
    ('Cozinha','Utensílios','Peneira',1,'media',null),
    ('Cozinha','Utensílios','Ralador',1,'media',null),
    ('Cozinha','Utensílios','Tesoura de cozinha',1,'media',null),
    ('Cozinha','Utensílios','Descascador de legumes',1,'baixa',null),
    ('Cozinha','Utensílios','Espremedor de alho',1,'baixa',null),
    ('Cozinha','Utensílios','Copo medidor',1,'baixa',null),
    ('Cozinha','Utensílios','Luva térmica',2,'media',null),
    ('Cozinha','Utensílios','Descanso de panela',2,'baixa',null),
    ('Cozinha','Utensílios','Jarra',1,'media',null),
    ('Cozinha','Louças e talheres','Aparelho de jantar',1,'alta','Pratos rasos, fundos e de sobremesa'),
    ('Cozinha','Louças e talheres','Faqueiro',1,'alta',null),
    ('Cozinha','Louças e talheres','Bowls',4,'media',null),
    ('Cozinha','Louças e talheres','Travessas de servir',2,'baixa',null),
    ('Cozinha','Copos e xícaras','Copos',8,'alta',null),
    ('Cozinha','Copos e xícaras','Canecas ou xícaras',4,'media',null),
    ('Cozinha','Copos e xícaras','Taças',4,'baixa',null),
    ('Cozinha','Organização','Potes herméticos',1,'media','Conjunto'),
    ('Cozinha','Organização','Escorredor de louça',1,'alta',null),
    ('Cozinha','Organização','Lixeira de cozinha',1,'alta',null),
    ('Cozinha','Organização','Suporte para esponja e detergente',1,'media',null),
    ('Cozinha','Organização','Porta-temperos',1,'baixa',null),
    ('Cozinha','Organização','Saleiro e açucareiro',1,'baixa',null),
    ('Cozinha','Organização','Porta-papel-toalha',1,'baixa',null),
    ('Cozinha','Organização','Organizadores de gaveta',2,'baixa',null),
    ('Cozinha','Têxteis','Panos de prato',6,'media',null),
    ('Cozinha','Têxteis','Avental',1,'baixa',null),
    ('Cozinha','Têxteis','Tapete de cozinha',1,'baixa',null),
    ('Cozinha','Móveis','Armários de cozinha',1,'media','Se o apartamento não vier com armários'),
    ('Cozinha','Área de serviço','Máquina de lavar roupa',1,'alta',null),
    ('Cozinha','Área de serviço','Varal',1,'alta',null),
    ('Cozinha','Área de serviço','Prendedores de roupa',1,'media',null),
    ('Cozinha','Área de serviço','Ferro de passar',1,'media',null),
    ('Cozinha','Área de serviço','Tábua de passar',1,'baixa',null),
    ('Cozinha','Área de serviço','Kit vassoura, pá e rodo',1,'alta',null),
    ('Cozinha','Área de serviço','Mop',1,'media',null),
    ('Cozinha','Área de serviço','Balde',1,'media',null),
    ('Cozinha','Área de serviço','Aspirador de pó',1,'baixa',null),
    ('Cozinha','Área de serviço','Escada doméstica',1,'baixa',null),
    ('Cozinha','Área de serviço','Kit de ferramentas',1,'media',null),
    -- BANHEIRO
    ('Banheiro','Toalhas e tapetes','Toalhas de banho',4,'alta','2 por pessoa'),
    ('Banheiro','Toalhas e tapetes','Toalhas de rosto',4,'alta','2 por pessoa'),
    ('Banheiro','Toalhas e tapetes','Toalhas de visita',2,'baixa',null),
    ('Banheiro','Toalhas e tapetes','Piso para saída do box',2,'media',null),
    ('Banheiro','Toalhas e tapetes','Roupões',2,'baixa',null),
    ('Banheiro','Acessórios','Suporte de papel higiênico',1,'alta',null),
    ('Banheiro','Acessórios','Porta-toalhas',1,'alta',null),
    ('Banheiro','Acessórios','Lixeira com tampa',1,'alta',null),
    ('Banheiro','Acessórios','Porta-escova de dentes',1,'media',null),
    ('Banheiro','Acessórios','Dispenser de sabonete',1,'media',null),
    ('Banheiro','Acessórios','Espelho',1,'media',null),
    ('Banheiro','Box e chuveiro','Box de vidro ou cortina de box',1,'alta',null),
    ('Banheiro','Box e chuveiro','Chuveiro',1,'media',null),
    ('Banheiro','Box e chuveiro','Prateleira ou nicho para o box',1,'media',null),
    ('Banheiro','Móveis','Gabinete ou armário de banheiro',1,'media',null),
    ('Banheiro','Organização','Cesto de roupa suja',1,'media',null),
    ('Banheiro','Organização','Organizadores de gaveta e pia',2,'baixa',null),
    ('Banheiro','Limpeza','Escova sanitária',1,'alta',null),
    ('Banheiro','Limpeza','Desentupidor',1,'media',null),
    ('Banheiro','Limpeza','Assento sanitário',1,'baixa',null),
    -- QUARTO DE CASAL
    ('Quarto de casal','Cama e colchão','Cama box ou base',1,'alta','Casal ou queen'),
    ('Quarto de casal','Cama e colchão','Colchão',1,'alta',null),
    ('Quarto de casal','Cama e colchão','Protetor de colchão impermeável',2,'alta',null),
    ('Quarto de casal','Cama e colchão','Cabeceira',1,'baixa',null),
    ('Quarto de casal','Roupa de cama','Jogos de lençol',3,'alta','Um em uso, um lavando e um reserva'),
    ('Quarto de casal','Roupa de cama','Edredom ou cobre-leito',2,'media',null),
    ('Quarto de casal','Roupa de cama','Manta',1,'baixa',null),
    ('Quarto de casal','Travesseiros','Travesseiros',4,'alta','2 por pessoa'),
    ('Quarto de casal','Travesseiros','Protetores de travesseiro',4,'media',null),
    ('Quarto de casal','Móveis','Guarda-roupa',1,'alta',null),
    ('Quarto de casal','Móveis','Mesas de cabeceira',2,'media',null),
    ('Quarto de casal','Móveis','Cômoda',1,'baixa',null),
    ('Quarto de casal','Cortinas','Cortina blackout',1,'media',null),
    ('Quarto de casal','Cortinas','Varão ou trilho para cortina',1,'media',null),
    ('Quarto de casal','Iluminação','Luminárias de cabeceira',2,'baixa',null),
    ('Quarto de casal','Iluminação','Luminária ou plafon de teto',1,'baixa',null),
    ('Quarto de casal','Climatização','Ar-condicionado split',1,'media',null),
    ('Quarto de casal','Organização','Cabides',30,'media',null),
    ('Quarto de casal','Organização','Caixas organizadoras',4,'baixa',null),
    ('Quarto de casal','Decoração','Espelho de corpo inteiro',1,'baixa',null),
    ('Quarto de casal','Decoração','Tapete',1,'baixa',null),
    ('Quarto de casal','Decoração','Almofadas decorativas',2,'baixa',null)
  ) as i(cat, sub, name, qty, prio, comments)
  join public.categories c on c.name = i.cat and c.home_id = h
  join public.subcategories s on s.name = i.sub and s.category_id = c.id;
end $$;

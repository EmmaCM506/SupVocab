-- GENERADO por tools/export_seed_sql.py. No editar a mano.
begin;

insert into units (code, edition, level, theme, title) values ('e1-a1-01', 1, 'A1', 'food', 'Food and drinks') on conflict (code) do update set edition = excluded.edition, level = excluded.level, theme = excluded.theme, title = excluded.title;
insert into words (unit_code, term, translation, example, position) values
('e1-a1-01', 'apple', 'manzana', 'I eat an apple every day.', 1),
('e1-a1-01', 'bread', 'pan', 'We buy fresh bread in the morning.', 2),
('e1-a1-01', 'cheese', 'queso', 'She likes cheese on her pasta.', 3),
('e1-a1-01', 'milk', 'leche', 'I drink milk with breakfast.', 4),
('e1-a1-01', 'egg', 'huevo', 'He cooks an egg for lunch.', 5),
('e1-a1-01', 'rice', 'arroz', 'Rice and beans are my favorite.', 6),
('e1-a1-01', 'chicken', 'pollo', 'We eat chicken on Sundays.', 7),
('e1-a1-01', 'water', 'agua', 'Please bring me a glass of water.', 8),
('e1-a1-01', 'banana', 'banano', 'A banana is a quick snack.', 9),
('e1-a1-01', 'tomato', 'tomate', 'Add a tomato to the salad.', 10),
('e1-a1-01', 'butter', 'mantequilla', 'Put some butter on the bread.', 11),
('e1-a1-01', 'sugar', 'azúcar', 'I don''t take sugar in my coffee.', 12)
on conflict (unit_code, term) do update set translation = excluded.translation, example = excluded.example, position = excluded.position;

insert into units (code, edition, level, theme, title) values ('e1-a1-02', 1, 'A1', 'animals', 'Animals') on conflict (code) do update set edition = excluded.edition, level = excluded.level, theme = excluded.theme, title = excluded.title;
insert into words (unit_code, term, translation, example, position) values
('e1-a1-02', 'dog', 'perro', null, 1),
('e1-a1-02', 'cat', 'gato', null, 2),
('e1-a1-02', 'horse', 'caballo', null, 3),
('e1-a1-02', 'bird', 'pájaro', null, 4),
('e1-a1-02', 'fish', 'pez', null, 5),
('e1-a1-02', 'rabbit', 'conejo', null, 6),
('e1-a1-02', 'monkey', 'mono', null, 7),
('e1-a1-02', 'sheep', 'oveja', null, 8),
('e1-a1-02', 'mouse', 'ratón', null, 9),
('e1-a1-02', 'tiger', 'tigre', null, 10),
('e1-a1-02', 'snake', 'serpiente', null, 11),
('e1-a1-02', 'turtle', 'tortuga', null, 12)
on conflict (unit_code, term) do update set translation = excluded.translation, example = excluded.example, position = excluded.position;

insert into units (code, edition, level, theme, title) values ('e1-a1-03', 1, 'A1', 'house', 'Around the house') on conflict (code) do update set edition = excluded.edition, level = excluded.level, theme = excluded.theme, title = excluded.title;
insert into words (unit_code, term, translation, example, position) values
('e1-a1-03', 'kitchen', 'cocina', null, 1),
('e1-a1-03', 'bedroom', 'dormitorio', null, 2),
('e1-a1-03', 'window', 'ventana', null, 3),
('e1-a1-03', 'door', 'puerta', null, 4),
('e1-a1-03', 'table', 'mesa', null, 5),
('e1-a1-03', 'chair', 'silla', null, 6),
('e1-a1-03', 'garden', 'jardín', null, 7),
('e1-a1-03', 'bathroom', 'baño', null, 8),
('e1-a1-03', 'roof', 'techo', null, 9),
('e1-a1-03', 'floor', 'piso', null, 10),
('e1-a1-03', 'wall', 'pared', null, 11),
('e1-a1-03', 'stairs', 'escaleras', null, 12)
on conflict (unit_code, term) do update set translation = excluded.translation, example = excluded.example, position = excluded.position;

commit;

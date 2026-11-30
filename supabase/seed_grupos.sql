-- =====================================================================
--  ITCH · EVALÚA — Real professor ↔ subject links from the official group list
--  Source: data/grupos/ago-dic-2026_1er-semestre.tsv (MindBox, Ago–Dic 2026, 1er semestre)
--  Only subject + teacher names are used (no schedules, rooms or student data).
--  Run after seed_professors.sql and seed_reticulas.sql. Safe to re-run.
-- =====================================================================
begin;

-- Complete names of professors that were registered with a partial name
update public.professors p set full_name = v.full_name
from (values
  ('Alberto Escobedo',             'Alberto Escobedo Portillo'),
  ('Bertha Manzanera Quintana',    'Consuelo Bertha Manzanera Quintana'),
  ('Julia Requena',                'Julia Liliana Requena Yáñez'),
  ('Carlos Navarro',               'Carlos Alberto Navarro González'),
  ('Jaime Villanueva',             'Jaime Villanueva Sánchez'),
  ('Humberto Béjar Sanchez',       'Humberto Arturo Béjar Sánchez'),
  ('Teresita de Jesus Aguiñaga',   'Teresita de Jesús Rodríguez Aguiñaga')
) as v(old_name, full_name)
where p.full_name = v.old_name
  and not exists (select 1 from public.professors x where x.full_name = v.full_name);

-- Professors that appear in the group list but were not registered
insert into public.professors (full_name) values
  ('Luis Eduardo Chávez Esquivel'),
  ('Juan Francisco Aguirre Chávez'),
  ('María Gisela Soria Villa'),
  ('Elizabeth Chacón Carrasco'),
  ('Alma Rocío Rivera Gómez'),
  ('María Magdalena Mancera López'),
  ('Óscar Acosta González'),
  ('Erick Nadir Grijalva Reyna'),
  ('Rocío Magaly Cabral Lares'),
  ('Luis Fernando Ortega Rodríguez'),
  ('Karen Alondra Beltrán Verdugo'),
  ('Katia Guadalupe Rivera Vicuña'),
  ('Niza Verenice García Bueno'),
  ('Aldo Ranulfo Rivera Borunda'),
  ('Joel Josafat Ponce Villa'),
  ('Stephanie Durán Villarreal')
on conflict (full_name) do nothing;

-- Who teaches what
insert into public.professor_subjects (professor_id, subject_id)
select p.id, s.id
from (values
  ('Dibujo Asistido por Computadora', 'Daniel Chávez Esquivel'),
  ('Dibujo Asistido por Computadora', 'Rafael Alonso Meza Tamez'),
  ('Dibujo Asistido por Computadora', 'Luis Eduardo Chávez Esquivel'),
  ('Fundamentos de Investigación',    'Juan Francisco Aguirre Chávez'),
  ('Fundamentos de Investigación',    'Alberto Escobedo Portillo'),
  ('Fundamentos de Investigación',    'María Gisela Soria Villa'),
  ('Fundamentos de Investigación',    'Elizabeth Chacón Carrasco'),
  ('Fundamentos de Investigación',    'Alma Rosa Armendáriz Sigala'),
  ('Química',                         'Martha Elodia Ruiz Manjarrez'),
  ('Química',                         'Consuelo Bertha Manzanera Quintana'),
  ('Química',                         'Julia Liliana Requena Yáñez'),
  ('Química',                         'Carlos Alberto Navarro González'),
  ('Química',                         'Silvia Concepción Beng Domínguez'),
  ('Química',                         'Jaime Villanueva Sánchez'),
  ('Química',                         'Alma Rocío Rivera Gómez'),
  ('Química',                         'María Magdalena Mancera López'),
  ('Cálculo Diferencial',             'Jesus Francisco Duarte Martinez'),
  ('Cálculo Diferencial',             'Amado Lara Rodriguez'),
  ('Cálculo Diferencial',             'Óscar Acosta González'),
  ('Cálculo Diferencial',             'César Alejandro Dominguez Nava'),
  ('Cálculo Diferencial',             'Yessica Prieto Maldonado'),
  ('Cálculo Diferencial',             'Silvia de la Rosa Perez'),
  ('Cálculo Diferencial',             'Erick Nadir Grijalva Reyna'),
  ('Cálculo Diferencial',             'Luis Hernan Arellano Ulloa'),
  ('Metrología y Normalización',      'Rocío Magaly Cabral Lares'),
  ('Metrología y Normalización',      'Humberto Arturo Béjar Sánchez'),
  ('Metrología y Normalización',      'Luis Fernando Ortega Rodríguez'),
  ('Metrología y Normalización',      'Karen Alondra Beltrán Verdugo'),
  ('Metrología y Normalización',      'Katia Guadalupe Rivera Vicuña'),
  ('Taller de Ética',                 'Teresita de Jesús Rodríguez Aguiñaga'),
  ('Taller de Ética',                 'Niza Verenice García Bueno'),
  ('Taller de Ética',                 'Aldo Ranulfo Rivera Borunda'),
  ('Taller de Ética',                 'Joel Josafat Ponce Villa'),
  ('Taller de Ética',                 'Stephanie Durán Villarreal')
) as v(subject, professor)
join public.subjects   s on lower(s.name) = lower(v.subject)
join public.professors p on p.full_name = v.professor
on conflict do nothing;

commit;

-- ---------------------------------------------------------------------
--  Batch 2 — data/grupos/ago-dic-2026_3er-6to-semestre.tsv (3.º a 6.º semestre)
-- ---------------------------------------------------------------------
begin;

update public.professors p set full_name = v.full_name
from (values
  ('Veronica Gallegos',    'Verónica Gallegos Orozco'),
  ('Ricardo Carbajal',     'Ricardo Alberto Carbajal Sánchez'),
  ('Yolanda Marquez',      'Yolanda Eugenia Márquez Gardea'),
  ('Juan Armando Márquez', 'Juan Armando Márquez Enríquez'),
  ('Francisco Terán',      'Francisco Terán Arévalo'),
  ('Salvador Méndez',      'José Salvador Antonio Méndez Aguirre')
) as v(old_name, full_name)
where p.full_name = v.old_name
  and not exists (select 1 from public.professors x where x.full_name = v.full_name);

insert into public.professors (full_name) values
  ('José Irak Quezada Holguín'),
  ('Almendra Dayana Romero Silvas'),
  ('Griselda Mendoza Gómez'),
  ('Efraín Ricardo Gutiérrez Espíndola'),
  ('César Sergio Rubio Guerrero'),
  ('Omar Posada Villarreal'),
  ('Eduardo Gallegos Camarena'),
  ('Víctor Manuel Ambriz Díaz'),
  ('José Ángel Brito Chaparro'),
  ('Isis María Cota Martínez'),
  ('Ofelia Rivera Sasso'),
  ('Rafael Ruiz Márquez'),
  ('José Luis Torres Loredo'),
  ('Abigail Jezabel Robles Sosa')
on conflict (full_name) do nothing;

insert into public.professor_subjects (professor_id, subject_id)
select p.id, s.id
from (values
  ('Desarrollo Sustentable',           'Blanca Penélope Castro Domínguez'),
  ('Desarrollo Sustentable',           'Silvia Genoveva Hernandez Valerio'),
  ('Desarrollo Sustentable',           'Niza Verenice García Bueno'),
  ('Electromagnetismo',                'José Irak Quezada Holguín'),
  ('Electromagnetismo',                'Almendra Dayana Romero Silvas'),
  ('Procesos de Fabricación',          'Griselda Mendoza Gómez'),
  ('Procesos de Fabricación',          'Katia Guadalupe Rivera Vicuña'),
  ('Métodos Numéricos',                'Daniel Villazon Bustillos'),
  ('Métodos Numéricos',                'Efraín Ricardo Gutiérrez Espíndola'),
  ('Estática',                         'César Sergio Rubio Guerrero'),
  ('Estática',                         'César Alejandro Dominguez Nava'),
  ('Estática',                         'José Irak Quezada Holguín'),
  ('Cálculo Vectorial',                'Verónica Gallegos Orozco'),
  ('Cálculo Vectorial',                'Yessica Prieto Maldonado'),
  ('Cálculo Vectorial',                'David Alberto Sáenz Valverde'),
  ('Cálculo Vectorial',                'Ricardo Alberto Carbajal Sánchez'),
  ('Cálculo Vectorial',                'Arturo Alejos Vizcarra'),
  ('Cálculo Vectorial',                'Angel Gabriel Leon Rubio'),
  ('Cálculo Vectorial',                'Omar Posada Villarreal'),
  ('Cálculo Vectorial',                'Maria Elena Estevane Ortega'),
  ('Cálculo Vectorial',                'Erick Nadir Grijalva Reyna'),
  ('Dinámica',                         'Eduardo Gallegos Camarena'),
  ('Dinámica',                         'César Sergio Rubio Guerrero'),
  ('Fundamentos de Termodinámica',     'Víctor Manuel Ambriz Díaz'),
  ('Fundamentos de Termodinámica',     'José Ángel Brito Chaparro'),
  ('Análisis de Circuitos Eléctricos', 'Didia Patricia Salas Peimbert'),
  ('Análisis de Circuitos Eléctricos', 'Yolanda Eugenia Márquez Gardea'),
  ('Mecánica de Materiales',           'Humberto Arturo Béjar Sánchez'),
  ('Mecánica de Materiales',           'Arturo Morales Benavides'),
  ('Mecánica de Materiales',           'Isis María Cota Martínez'),
  ('Ecuaciones Diferenciales',         'Juan Armando Márquez Enríquez'),
  ('Ecuaciones Diferenciales',         'Arturo Alejos Vizcarra'),
  ('Ecuaciones Diferenciales',         'Óscar Acosta González'),
  ('Ecuaciones Diferenciales',         'Maria Elena Estevane Ortega'),
  ('Máquinas Eléctricas',              'Ubaldo Armando Ramos Castro'),
  ('Análisis de Fluidos',              'Ofelia Rivera Sasso'),
  ('Electrónica Analógica',            'Francisco Terán Arévalo'),
  ('Electrónica Analógica',            'Rafael Ruiz Márquez'),
  ('Taller de Investigación I',        'Carmen Jaqueline Gonzalez Aragon'),
  ('Taller de Investigación I',        'José Luis Torres Loredo'),
  ('Mecanismos',                       'Jaime Eduardo Trejo Aguirre'),
  ('Diseño de Elementos Mecánicos',    'Abigail Jezabel Robles Sosa'),
  ('Vibraciones Mecánicas',            'Luis Arnulfo Guerrero Chavez'),
  ('Vibraciones Mecánicas',            'José Salvador Antonio Méndez Aguirre'),
  ('Instrumentación',                  'Juan David Rodriguez Lopez'),
  ('Taller de Investigación II',       'Carmen Jaqueline Gonzalez Aragon')
) as v(subject, professor)
join public.subjects   s on lower(s.name) = lower(v.subject)
join public.professors p on p.full_name = v.professor
on conflict do nothing;

commit;

-- ---------------------------------------------------------------------
--  Batch 3 — data/grupos/ago-dic-2026_2do-semestre.tsv (2.º semestre)
-- ---------------------------------------------------------------------
begin;

update public.professors p set full_name = v.full_name
from (values
  ('Jose Robles Heras', 'José de Jesús Robles Heras'),
  ('Yolanda Cabrales',  'Yolanda Cabrales Rosales')
) as v(old_name, full_name)
where p.full_name = v.old_name
  and not exists (select 1 from public.professors x where x.full_name = v.full_name);

insert into public.professors (full_name) values
  ('José Alberto Domínguez Terrazas'),
  ('Luis Mauricio Mojarro Carrillo'),
  ('Miriam Béjar Sánchez'),
  ('Claudia Elizabeth Rojo González'),
  ('Claudia María Sinaloa Rodríguez'),
  ('José Luis Herrera Aguilar'),
  ('Luis Carlos Rodríguez Pacheco'),
  ('Wendy Janett Guzmán González'),
  ('Michael René González Arriaga')
on conflict (full_name) do nothing;

insert into public.professor_subjects (professor_id, subject_id)
select p.id, s.id
from (values
  ('Programación Básica',                'José Alberto Domínguez Terrazas'),
  ('Programación Básica',                'José de Jesús Robles Heras'),
  ('Ciencia e Ingeniería de Materiales', 'Claudia Angelica Garcia Aguirre'),
  ('Álgebra Lineal',                     'Jesus Francisco Duarte Martinez'),
  ('Álgebra Lineal',                     'Yessica Prieto Maldonado'),
  ('Álgebra Lineal',                     'Luis Mauricio Mojarro Carrillo'),
  ('Álgebra Lineal',                     'Norberto Valdiviezo Godina'),
  ('Álgebra Lineal',                     'Miriam Béjar Sánchez'),
  ('Álgebra Lineal',                     'Yolanda Cabrales Rosales'),
  ('Álgebra Lineal',                     'Juan Enrique Sepúlveda Contreras'),
  ('Álgebra Lineal',                     'Maria Elena Estevane Ortega'),
  ('Administración y Contabilidad',      'Claudia Elizabeth Rojo González'),
  ('Administración y Contabilidad',      'María Gisela Soria Villa'),
  ('Administración y Contabilidad',      'Claudia María Sinaloa Rodríguez'),
  ('Cálculo Integral',                   'Yolanda Cabrales Rosales'),
  ('Cálculo Integral',                   'Daniel Villazon Bustillos'),
  ('Cálculo Integral',                   'Angel Gabriel Leon Rubio'),
  ('Cálculo Integral',                   'José Luis Herrera Aguilar'),
  ('Cálculo Integral',                   'Juan Armando Márquez Enríquez'),
  ('Cálculo Integral',                   'Luis Carlos Rodríguez Pacheco'),
  ('Cálculo Integral',                   'Wendy Janett Guzmán González'),
  ('Estadística y Control de Calidad',   'Rita Luna Gándara'),
  ('Estadística y Control de Calidad',   'Michael René González Arriaga'),
  ('Estadística y Control de Calidad',   'Francisco Duran Hernandez'),
  ('Estadística y Control de Calidad',   'Karla Yanet Arias Talavera')
) as v(subject, professor)
join public.subjects   s on lower(s.name) = lower(v.subject)
join public.professors p on p.full_name = v.professor
on conflict do nothing;

commit;

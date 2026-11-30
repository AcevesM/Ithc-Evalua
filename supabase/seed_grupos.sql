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

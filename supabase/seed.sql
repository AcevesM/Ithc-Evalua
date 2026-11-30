-- =====================================================================
--  ITCH · EVALÚA — Catalog seed (majors, subjects, professors)
--  Safe to re-run (upserts). Run after schema.sql.
--
--  NOTE: run seed_reticulas.sql AFTER this file: it replaces the example subjects
--  of 10 majors with the official TecNM study plans. Remaining example keys: verify against the
--  official retícula. Professors are in seed_professors.sql.
-- =====================================================================

-- ---------- Majors (carreras) ----------
insert into public.majors (code, name, sort_order) values
  ('ISC',  'Ingeniería en Sistemas Computacionales', 1),
  ('IMCT', 'Ingeniería Mecatrónica',                 2),
  ('IIND', 'Ingeniería Industrial',                  3),
  ('IELC', 'Ingeniería Electrónica',                 4),
  ('IGEM', 'Ingeniería en Gestión Empresarial',      5),
  ('IQUI', 'Ingeniería Química',                     6),
  ('IELE', 'Ingeniería Eléctrica',                   7),
  ('IMEC', 'Ingeniería Mecánica',                    8),
  ('IMAT', 'Ingeniería en Materiales',               9)
on conflict (code) do update set name = excluded.name, sort_order = excluded.sort_order;

-- ---------- Subjects (materias) ----------
insert into public.subjects (code, name, area) values
  -- Ciencias Básicas (tronco común)
  ('CB-01','Cálculo Diferencial','Ciencias Básicas'),
  ('CB-02','Cálculo Integral','Ciencias Básicas'),
  ('CB-03','Álgebra Lineal','Ciencias Básicas'),
  ('CB-04','Cálculo Vectorial','Ciencias Básicas'),
  ('CB-05','Ecuaciones Diferenciales','Ciencias Básicas'),
  ('CB-06','Química','Ciencias Básicas'),
  ('CB-07','Probabilidad y Estadística','Ciencias Básicas'),
  ('CB-08','Fundamentos de Investigación','Ciencias Básicas'),
  ('CB-09','Taller de Ética','Ciencias Básicas'),
  ('CB-10','Desarrollo Sustentable','Ciencias Básicas'),
  ('CB-11','Mecánica Clásica','Ciencias Básicas'),
  ('CB-12','Electromagnetismo','Ciencias Básicas'),
  -- Sistemas y Computación
  ('SC-01','Fundamentos de Programación','Sistemas y Computación'),
  ('SC-02','Programación Orientada a Objetos','Sistemas y Computación'),
  ('SC-03','Estructura de Datos','Sistemas y Computación'),
  ('SC-04','Matemáticas Discretas','Sistemas y Computación'),
  ('SC-05','Fundamentos de Bases de Datos','Sistemas y Computación'),
  ('SC-06','Sistemas Operativos','Sistemas y Computación'),
  ('SC-07','Redes de Computadoras','Sistemas y Computación'),
  ('SC-08','Ingeniería de Software','Sistemas y Computación'),
  ('SC-09','Programación Web','Sistemas y Computación'),
  ('SC-10','Inteligencia Artificial','Sistemas y Computación'),
  -- Metal-Mecánica
  ('MM-01','Dibujo Asistido por Computadora','Metal-Mecánica'),
  ('MM-02','Estática','Metal-Mecánica'),
  ('MM-03','Dinámica','Metal-Mecánica'),
  ('MM-04','Mecánica de Materiales','Metal-Mecánica'),
  ('MM-05','Procesos de Manufactura','Metal-Mecánica'),
  ('MM-06','Diseño Mecánico I','Metal-Mecánica'),
  ('MM-07','Mecánica de Fluidos','Metal-Mecánica'),
  ('MM-08','Termodinámica','Metal-Mecánica'),
  ('MM-09','Robótica','Metal-Mecánica'),
  -- Eléctrica y Electrónica
  ('EE-01','Circuitos Eléctricos I','Eléctrica y Electrónica'),
  ('EE-02','Electrónica Analógica','Eléctrica y Electrónica'),
  ('EE-03','Electrónica Digital','Eléctrica y Electrónica'),
  ('EE-04','Microcontroladores','Eléctrica y Electrónica'),
  ('EE-05','Control I','Eléctrica y Electrónica'),
  ('EE-06','Máquinas Eléctricas','Eléctrica y Electrónica'),
  ('EE-07','Sistemas Eléctricos de Potencia','Eléctrica y Electrónica'),
  ('EE-08','Instalaciones Eléctricas','Eléctrica y Electrónica'),
  ('EE-09','Controladores Lógicos Programables','Eléctrica y Electrónica'),
  ('EE-10','Teoría Electromagnética','Eléctrica y Electrónica'),
  -- Ingeniería Industrial
  ('II-01','Dibujo Industrial','Ingeniería Industrial'),
  ('II-02','Estudio del Trabajo I','Ingeniería Industrial'),
  ('II-03','Investigación de Operaciones I','Ingeniería Industrial'),
  ('II-04','Estadística Inferencial I','Ingeniería Industrial'),
  ('II-05','Control Estadístico de la Calidad','Ingeniería Industrial'),
  ('II-06','Ingeniería Económica','Ingeniería Industrial'),
  ('II-07','Simulación','Ingeniería Industrial'),
  ('II-08','Administración de Operaciones I','Ingeniería Industrial'),
  -- Ciencias Económico-Administrativas
  ('EA-01','Fundamentos de Gestión Empresarial','Ciencias Económico-Administrativas'),
  ('EA-02','Contabilidad Orientada a los Negocios','Ciencias Económico-Administrativas'),
  ('EA-03','Dinámica Social','Ciencias Económico-Administrativas'),
  ('EA-04','Mercadotecnia','Ciencias Económico-Administrativas'),
  ('EA-05','Finanzas en las Organizaciones','Ciencias Económico-Administrativas'),
  ('EA-06','Cadena de Suministros','Ciencias Económico-Administrativas'),
  ('EA-07','Plan de Negocios','Ciencias Económico-Administrativas'),
  -- Química y Bioquímica
  ('QB-01','Química Inorgánica','Química y Bioquímica'),
  ('QB-02','Química Orgánica I','Química y Bioquímica'),
  ('QB-03','Balance de Materia y Energía','Química y Bioquímica'),
  ('QB-04','Fenómenos de Transporte','Química y Bioquímica'),
  ('QB-05','Análisis Instrumental','Química y Bioquímica'),
  ('QB-06','Reactores Químicos','Química y Bioquímica'),
  -- Ingeniería en Materiales
  ('MT-01','Introducción a la Ciencia de Materiales','Ingeniería en Materiales'),
  ('MT-02','Metalurgia Física','Ingeniería en Materiales'),
  ('MT-03','Materiales Cerámicos','Ingeniería en Materiales'),
  ('MT-04','Polímeros','Ingeniería en Materiales'),
  ('MT-05','Corrosión','Ingeniería en Materiales'),
  ('MT-06','Caracterización de Materiales','Ingeniería en Materiales')
on conflict (code) do update set name = excluded.name, area = excluded.area;

-- ---------- Common core for every major ----------
insert into public.major_subjects (major_id, subject_id, semester)
select m.id, s.id, v.semester
from public.majors m
cross join (values
  ('CB-01',1),('CB-06',1),('CB-08',1),('CB-09',1),
  ('CB-02',2),('CB-03',2),
  ('CB-04',3),('CB-07',3),
  ('CB-05',4),
  ('CB-10',5)
) as v(code, semester)
join public.subjects s on s.code = v.code
on conflict (major_id, subject_id) do update set semester = excluded.semester;

-- ---------- Major-specific subjects ----------
insert into public.major_subjects (major_id, subject_id, semester)
select m.id, s.id, v.semester
from (values
  -- ISC
  ('ISC','SC-01',1),('ISC','SC-04',1),('ISC','SC-02',2),('ISC','SC-03',3),('ISC','SC-05',4),
  ('ISC','SC-06',5),('ISC','SC-07',6),('ISC','SC-08',6),('ISC','SC-09',7),('ISC','SC-10',8),
  -- IMCT
  ('IMCT','SC-01',1),('IMCT','MM-01',1),('IMCT','CB-11',2),('IMCT','MM-02',2),('IMCT','MM-03',3),
  ('IMCT','EE-01',3),('IMCT','CB-12',3),('IMCT','MM-05',3),('IMCT','MM-04',4),('IMCT','EE-02',4),
  ('IMCT','EE-03',4),('IMCT','EE-04',6),('IMCT','EE-05',6),('IMCT','EE-09',7),('IMCT','MM-09',8),
  -- IIND
  ('IIND','II-01',1),('IIND','CB-11',2),('IIND','MM-05',2),('IIND','II-02',3),('IIND','II-04',3),
  ('IIND','II-03',4),('IIND','II-05',5),('IIND','II-06',5),('IIND','II-07',6),('IIND','II-08',6),
  -- IELC
  ('IELC','SC-01',1),('IELC','CB-11',2),('IELC','CB-12',3),('IELC','EE-01',3),('IELC','EE-02',4),
  ('IELC','EE-03',4),('IELC','EE-10',5),('IELC','EE-04',6),('IELC','EE-05',6),
  -- IGEM
  ('IGEM','EA-01',1),('IGEM','EA-02',2),('IGEM','EA-03',2),('IGEM','EA-04',4),('IGEM','II-06',4),
  ('IGEM','EA-05',5),('IGEM','EA-06',6),('IGEM','EA-07',7),
  -- IQUI
  ('IQUI','QB-01',2),('IQUI','QB-02',3),('IQUI','QB-03',3),('IQUI','MM-08',3),('IQUI','QB-04',5),
  ('IQUI','QB-05',5),('IQUI','QB-06',7),
  -- IELE
  ('IELE','CB-11',2),('IELE','CB-12',3),('IELE','EE-01',3),('IELE','EE-02',4),('IELE','EE-10',4),
  ('IELE','EE-06',5),('IELE','EE-05',6),('IELE','EE-08',6),('IELE','EE-07',7),
  -- IMEC
  ('IMEC','MM-01',1),('IMEC','CB-11',2),('IMEC','MM-02',2),('IMEC','MM-03',3),('IMEC','MM-04',4),
  ('IMEC','MM-08',4),('IMEC','EE-01',4),('IMEC','MM-05',5),('IMEC','MM-07',5),('IMEC','MM-06',6),
  -- IMAT
  ('IMAT','CB-11',2),('IMAT','MT-01',2),('IMAT','MM-08',3),('IMAT','MM-04',4),('IMAT','MT-02',4),
  ('IMAT','MT-03',5),('IMAT','MT-04',5),('IMAT','MT-05',6),('IMAT','MT-06',7)
) as v(major_code, subject_code, semester)
join public.majors   m on m.code = v.major_code
join public.subjects s on s.code = v.subject_code
on conflict (major_id, subject_id) do update set semester = excluded.semester;

-- ---------- Professors ----------
-- The real roster lives in supabase/seed_professors.sql (generated from data/profesores_itch_limpio.csv).
-- professor_subjects is NOT seeded: it is filled automatically as students review
-- (trigger reviews_link_subject_trg in schema.sql).

// Cleans the raw professor list (name + department only) into a reviewable CSV.
// Usage: node scripts/clean-professors.mjs data/raw/misprofesores_itch.tsv data/profesores_itch_limpio.csv
import { readFileSync, writeFileSync } from 'node:fs';

const [, , input = 'data/raw/misprofesores_itch.tsv', output = 'data/profesores_itch_limpio.csv'] = process.argv;

// ---- Manual fixes for swapped / split / typo entries (raw name → corrected "Apellidos, Nombres")
const FIX = {
  'LUIS HERNAN, ARELLANO ULLOA': 'Arellano Ulloa, Luis Hernan',
  'GUILLERMO, PALOMINO QUIROGA': 'Palomino Quiroga, Guillermo',
  'SANDRA, BOLAÑOS': 'Bolaños, Sandra',
  'Hugo, Castellanos': 'Castellanos, Hugo',
  'Godina, Norberto': 'Valdiviezo Godina, Norberto', // surname leaked into the department column
  'Mora, Ricardo': 'Mora Lizaran, Ricardo', // idem
  'AVILA DELGADOACIO, FRANCISCO IGNACIO': 'Avila Delgado, Francisco Ignacio',
  'Vilanueva, Jaime': 'Villanueva, Jaime',
  'Gallegos Bañuelos, Jose Luis Gullermo': 'Gallegos Bañuelos, Jose Luis Guillermo',
  'Chacón Murguía, Mario Ignacion': 'Chacón Murguía, Mario Ignacio',
  'CERECERES ARVIZO , CESAR AUGUSTO': 'Cereceres Arvizo, Cesar Augusto',
};
// Departments that were really a surname (ignore as department)
const DEPT_IS_NAME = new Set(['Valdiviezo', 'Lizaran']);

// ---- Obvious trolls / non-professors → discarded
const REJECT_NAME = [/crilin/i, /\.ramires/i];
const REJECT_DEPT = [/veterinaria/i, /^alumno$/i, /progay/i, /facultat de chiguagua/i];
// ---- Plausible but suspicious → needs human review
const REVIEW_DEPT = [/mal amigo/i, /m[eé]dico/i, /gimnasio/i, /^ninguno$/i, /comunicaci[oó]n humana/i, /desarrollo acad/i, /educaci[oó]n a distancia/i, /planeaci[oó]n/i];
const REVIEW_NAME = { 'Arreguin Corral, Guillemo': 'Posible duplicado con errata de "Arreguin Carral, Guillermo"', 'Ubaldo Ramos, Ubaldo': 'Probablemente "Ramos Castro, Ubaldo"', 'Ramirez Ramire, Daniel Ernesto': 'Apellido con errata' };

// ---- Department normalization (order matters: first match wins)
const DEPTS = [
  [/posgrado|postgrado/i, 'Posgrado'],
  [/materiales/i, 'Ingeniería en Materiales'],
  [/qu[ií]mic|balance de materia/i, 'Química y Bioquímica'],
  [/administra|contabilidad|econ[oó]mi|gesti[oó]n de la calidad|planeaci/i, 'Ciencias Económico-Administrativas'],
  [/programaci|inform[aá]tica|c[oó]mputo/i, 'Sistemas y Computación'],
  [/dibujo industrial|industrial|insdustrial|indsutrial|control estad/i, 'Ingeniería Industrial'],
  [/el[eé]ctr|electromagnet|automatiz|ahorro de energ|mediciones/i, 'Eléctrica y Electrónica'],
  [/mec[aá]nica cl[aá]sica/i, 'Ciencias Básicas'],
  [/metal|mec[aá]nica|metrolog|m[aá]quinas|tolerancias/i, 'Metal-Mecánica'],
  [/ciencias b[aá]sicas|matem|c[aá]lculo|[aá]lgebra|f[ií]sica|termodin|an[aá]lisis num|investigaci[oó]n|[eé]tica|taller/i, 'Ciencias Básicas'],
];
const GENERIC = /^(itch|instituto|tec(nol[oó]gico)? de chihuahua|ingenier[ií]a)$/i;

const PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const titleCase = (s) =>
  s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && PARTICLES.has(w) ? w : w.replace(/(^|-)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())))
    .join(' ');

function mapDept(raw) {
  const d = (raw ?? '').trim();
  if (!d || DEPT_IS_NAME.has(d)) return null;
  if (GENERIC.test(strip(d).replace(/\s+/g, ' ')) || /instituto|itch|tec de chihuahua|tecnol[oó]gico de chihuahua/i.test(d)) {
    // "Instituto Tecnológico de Chihuahua /Administración" still carries info after the slash
    const after = d.split('/').slice(1).join('/');
    return after ? mapDept(after) : null;
  }
  for (const [re, name] of DEPTS) if (re.test(d)) return name;
  return null;
}

// ---- Parse
const rows = readFileSync(input, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((line) => {
    const [rawName, rawDept = ''] = line.split('\t');
    const fixed = FIX[rawName.trim()] ?? rawName.trim();
    const [sur = '', given = ''] = fixed.split(',').map((x) => x.trim());
    const surname = titleCase(sur);
    const givenName = titleCase(given);
    let status = 'ok';
    const notes = [];
    if (REJECT_NAME.some((r) => r.test(rawName)) || REJECT_DEPT.some((r) => r.test(rawDept))) {
      status = 'descartado';
      notes.push(`Entrada troll / no es profesor (depto: "${rawDept.trim()}")`);
    } else if (REVIEW_DEPT.some((r) => r.test(rawDept))) {
      status = 'revisar';
      notes.push(`Departamento dudoso: "${rawDept.trim()}"`);
    }
    if (REVIEW_NAME[rawName.trim()]) {
      status = status === 'descartado' ? status : 'revisar';
      notes.push(REVIEW_NAME[rawName.trim()]);
    }
    if (!givenName || surname.split(' ').length + givenName.split(' ').length < 2) {
      if (status === 'ok') status = 'revisar';
      notes.push('Nombre incompleto');
    }
    return {
      surname,
      givenName,
      full: titleCase(`${given} ${sur}`),
      dept: mapDept(rawDept),
      rawDept: rawDept.trim(),
      raw: rawName.trim(),
      status,
      notes,
    };
  });

// ---- Merge duplicates: B is absorbed by A when A's surnames start with B's and B's given names ⊆ A's.
const tokens = (s) => strip(s).split(/\s+/).filter((t) => t && !PARTICLES.has(t));
function subsumes(a, b) {
  const as = tokens(a.surname), bs = tokens(b.surname), ag = tokens(a.givenName), bg = tokens(b.givenName);
  if (!bs.length || bs.length > as.length || !bg.length) return false;
  if (!bs.every((t, i) => as[i] === t)) return false;
  return bg.every((t) => ag.includes(t));
}
const score = (r) => tokens(r.surname).length * 10 + tokens(r.givenName).length + (r.dept ? 0.5 : 0);

const live = rows.filter((r) => r.status !== 'descartado').sort((a, b) => score(b) - score(a));
const kept = [];
for (const r of live) {
  const host = kept.find((k) => subsumes(k, r));
  if (host) {
    host.merged.push(r.raw);
    if (!host.dept && r.dept) host.dept = r.dept;
    if (r.status === 'revisar') host.notes.push(...r.notes);
    if (strip(host.full) !== strip(r.full)) host.notes.push(`Fusionado con "${r.raw}" (verifica que sea la misma persona)`);
  } else {
    kept.push({ ...r, merged: [r.raw], notes: [...r.notes] });
  }
}
const discarded = rows.filter((r) => r.status === 'descartado').map((r) => ({ ...r, merged: [r.raw] }));

// ---- Write CSV
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const out = [...kept.sort((a, b) => a.surname.localeCompare(b.surname, 'es') || a.givenName.localeCompare(b.givenName, 'es')), ...discarded];
const csv = [
  'nombre_completo,apellidos,nombres,departamento,estado,entradas_originales,notas',
  ...out.map((r) =>
    [r.full, r.surname, r.givenName, r.dept ?? '', r.status, r.merged.join(' | '), [...new Set(r.notes)].join('; ')].map(esc).join(','),
  ),
].join('\n');
writeFileSync(output, '﻿' + csv, 'utf8'); // BOM so Excel opens accents correctly

const count = (s) => kept.filter((r) => r.status === s).length;
const byDept = {};
for (const r of kept) byDept[r.dept ?? '(sin departamento)'] = (byDept[r.dept ?? '(sin departamento)'] ?? 0) + 1;
console.log(JSON.stringify({ entradas: rows.length, profesores_unicos: kept.length, ok: count('ok'), revisar: count('revisar'), descartados: discarded.length, fusiones: rows.length - kept.length - discarded.length, por_departamento: byDept }, null, 2));

// Turns the Supabase structure export (structure.csv) into supabase/schema.sql
//   node scripts/make-schema.mjs path/to/structure.csv
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

let text = readFileSync(process.argv[2] || 'structure.csv', 'utf8').replace(/^\uFEFF/, '').trim();
text = text.slice(text.search(/["{]/)); // drop the header line
if (text.startsWith('"{') || text.startsWith('"structure')) {
  text = text.slice(text.indexOf('{') - 1).slice(1, -1).replace(/""/g, '"');
}
const s = JSON.parse(text);

const q = (name) => `"${name}"`;
const out = [
  '-- Database structure (no records). For an EMPTY Supabase project only.',
  'begin;', 'set check_function_bodies = off;', 'set search_path = public;', '',
];

const tables = {};
for (const [table, column, type, notNull, fallback] of s.columns) {
  (tables[table] ||= []).push(
    `  ${q(column)} ${type}${fallback ? ` default ${fallback}` : ''}${notNull ? ' not null' : ''}`);
}
for (const [table, cols] of Object.entries(tables)) {
  out.push(`create table public.${q(table)} (\n${cols.join(',\n')}\n);`, '');
}

// keys first, then the links between tables
const links = (c) => (c[2].startsWith('FOREIGN KEY') ? 1 : 0);
for (const [table, name, def] of [...s.constraints].sort((a, b) => links(a) - links(b))) {
  out.push(`alter table ${table} add constraint ${q(name)} ${def};`);
}
const made = new Set(s.constraints.map((c) => c[1]));
for (const index of s.indexes) {
  if (!made.has(index.split(' INDEX ')[1].split(' ')[0])) out.push(`${index};`);
}

// Supabase adds rls_auto_enable itself
const functions = s.functions.filter((f) => !f.includes('public.rls_auto_enable'));
out.push('', ...functions.map((f) => `${f.replace(/\r/g, '').trim()};\n`));
out.push(...s.triggers.map((t) => `${t};`), '');

out.push('grant usage on schema public to authenticated;',
  'grant select, insert, update, delete on all tables in schema public to authenticated;',
  'revoke execute on all functions in schema public from public, anon;',
  'grant execute on all functions in schema public to authenticated;', '');
for (const table of Object.keys(tables)) out.push(`alter table public.${q(table)} enable row level security;`);
out.push('');

for (const [id, isPublic] of s.buckets) {
  out.push(`insert into storage.buckets (id, name, public) values ('${id}', '${id}', ${isPublic}) on conflict (id) do nothing;`);
}
for (const p of s.policies) {
  const roles = Array.isArray(p.roles) ? p.roles.join(', ') : String(p.roles).replace(/[{}]/g, '');
  out.push(`create policy ${q(p.policyname)} on ${p.schemaname}.${p.tablename} for ${p.cmd} to ${roles}`
    + `${p.qual ? ` using (${p.qual})` : ''}${p.with_check ? ` with check (${p.with_check})` : ''};`);
}
out.push('', 'commit;', '');

mkdirSync('supabase', { recursive: true });
writeFileSync('supabase/schema.sql', out.join('\n'));
console.log(`supabase/schema.sql written: ${Object.keys(tables).length} tables, ${functions.length} functions, ${s.policies.length} rules`);
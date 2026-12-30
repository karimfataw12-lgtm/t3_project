// Restores a backup into the TEST project.
//   node scripts/restore.mjs ../DK_backups/<folder>
// 1) writes <folder>/restore.sql for the SQL Editor   2) uploads the files
import { existsSync, readFileSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';

// parents before children
const TABLES = [
  'projects', 'workers', 'store_items', 'store_item_variants', 'store_movements',
  'ppe_issues', 'ppe_issue_items', 'hazard_reports', 'hazard_report_actions',
  'incident_reports', 'incident_notifications',
  'safety_inspections', 'safety_inspection_findings',
  'toolbox_talks', 'toolbox_talk_attendance',
  'site_inductions', 'site_induction_attendees',
  'manhour_entries', 'manhour_settings', 'risk_assessments', 'risk_templates', 'option_lists', 'app_settings',
];
const NUMBERED = { toolbox_talks: 'F22', site_inductions: 'F23', ppe_issues: 'F24',
  hazard_reports: 'F25', incident_reports: 'F26', safety_inspections: 'F28' };

const fail = (message) => { console.error(message); process.exit(1); };
const readEnv = (file) => {
  const env = {};
  if (!existsSync(file)) return env;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(VITE_[A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return env;
};

const folder = process.argv[2];
if (!folder || !existsSync(path.join(folder, 'data'))) fail('Give the backup folder, e.g. ../DK_backups/2026-12-29-11-30');
const main = { ...readEnv('.env'), ...readEnv('.env.local') };
const test = readEnv('.env.testdb.local');
const clean = (url) => (url || '').replace(/\/+$/, '').toLowerCase();
if (!test.VITE_SUPABASE_URL || !test.VITE_SUPABASE_ANON_KEY) fail('.env.testdb.local is missing or incomplete.');
if (clean(test.VITE_SUPABASE_URL) === clean(main.VITE_SUPABASE_URL)) fail('The test settings point at your MAIN project. Stopped.');

// ---- 1. SQL for the records ----
const sql = [
  '-- TEST PROJECT ONLY: this replaces all records.',
  'begin;',
  "do $$ begin if to_regclass('public.this_is_test') is null then",
  "  raise exception 'Not marked as the test database. Nothing was changed.'; end if; end $$;",
  `truncate table ${TABLES.map((t) => `public.${t}`).join(', ')};`,
];
for (const table of TABLES) {
  const file = path.join(folder, 'data', `${table}.json`);
  if (!existsSync(file)) fail(`Backup is incomplete: ${table}.json is missing.`);
  const rows = JSON.parse(await readFile(file, 'utf8'));
  if (!rows.length) continue;
  const json = JSON.stringify(rows);
  if (json.includes('$dk$')) fail(`Unexpected text in ${table}.`);
  sql.push(
    `alter table public.${table} disable trigger user;`, // keep the original record numbers
    `insert into public.${table} select * from jsonb_populate_recordset(null::public.${table}, $dk$${json}$dk$::jsonb);`,
    `alter table public.${table} enable trigger user;`);
}
sql.push('delete from public.record_counters;');
for (const [table, form] of Object.entries(NUMBERED)) {
  sql.push(`insert into public.record_counters (form, last_no) select '${form}', `
    + `coalesce(max(nullif(regexp_replace(record_no, '\\D', '', 'g'), '')::int), 0) from public.${table};`);
}
sql.push('commit;', '');
await writeFile(path.join(folder, 'restore.sql'), sql.join('\n'));
console.log(`Written: ${path.join(folder, 'restore.sql')}`);

// ---- 2. files ----
function ask(question, hidden) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); if (hidden) console.log(); resolve(answer.trim()); });
    if (hidden) rl._writeToOutput = () => {};
  });
}
const supabase = createClient(test.VITE_SUPABASE_URL, test.VITE_SUPABASE_ANON_KEY);
const email = await ask('TEST project email: ');
const password = await ask('TEST project password (hidden): ', true);
const { error } = await supabase.auth.signInWithPassword({ email, password });
if (error) fail(`Sign in failed: ${error.message}`);

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const problems = [];
let sent = 0;
async function upload(bucket, dir, prefix = '') {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const local = path.join(dir, entry.name);
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { await upload(bucket, local, name); continue; }
    const result = await supabase.storage.from(bucket).upload(name, await readFile(local), {
      upsert: true, contentType: TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream',
    });
    if (result.error) problems.push(`${bucket}/${name}: ${result.error.message}`);
    else sent += 1;
  }
}
for (const bucket of ['signatures', 'evidence']) {
  const dir = path.join(folder, 'files', bucket);
  if (existsSync(dir)) await upload(bucket, dir);
}
await supabase.auth.signOut({ scope: 'local' });
if (problems.length) fail(`${sent} files uploaded, but some failed:\n${problems.join('\n')}`);
console.log(`${sent} files uploaded to the test project.`);

// Downloads every table and uploaded file to a dated folder outside the project.
// Run from the project root:  node scripts/backup.mjs
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';

// add new tables here when you add modules
const TABLES = [
  'hazard_reports', 'hazard_report_actions',
  'incident_reports', 'incident_notifications',
  'safety_inspections', 'safety_inspection_findings',
  'toolbox_talks', 'toolbox_talk_attendance',
  'site_inductions', 'site_induction_attendees',
  'ppe_issues', 'ppe_issue_items',
  'store_items', 'store_item_variants', 'store_movements',
  'manhour_entries', 'manhour_settings', 'projects', 'workers',
  'risk_assessments', 'risk_templates', 'option_lists', 'app_settings',
];
const BUCKETS = ['signatures', 'evidence'];

const env = {};
for (const file of ['.env', '.env.local']) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(VITE_[A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
  console.error('Supabase settings not found. Run this from the folder that has your .env file.');
  process.exit(1);
}

function ask(question, hidden) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); if (hidden) console.log(); resolve(answer.trim()); });
    if (hidden) rl._writeToOutput = () => {}; // don't show the password
  });
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
const email = await ask('App email: ');
const password = await ask('Password (hidden): ', true);
const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
if (loginError) {
  console.error('Sign in failed:', loginError.message);
  process.exit(1);
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
const out = path.resolve('..', 'DK_backups', stamp);
await mkdir(path.join(out, 'data'), { recursive: true });
const problems = [];

async function readAll(table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*').order(table === 'app_settings' ? 'key' : 'id').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

for (const table of TABLES) {
  try {
    const rows = await readAll(table);
    await writeFile(path.join(out, 'data', `${table}.json`), JSON.stringify(rows, null, 2));
    console.log(`${table}: ${rows.length} rows`);
  } catch (error) {
    problems.push(`${table}: ${error.message}`);
  }
}

async function copyFolder(bucket, folder) {
  let count = 0;
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(bucket)
      .list(folder, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error;
    for (const item of data) {
      const name = folder ? `${folder}/${item.name}` : item.name;
      if (!item.id) { count += await copyFolder(bucket, name); continue; }
      const file = await supabase.storage.from(bucket).download(name);
      if (file.error) { problems.push(`${bucket}/${name}: ${file.error.message}`); continue; }
      const target = path.join(out, 'files', bucket, name);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, Buffer.from(await file.data.arrayBuffer()));
      count += 1;
    }
    if (data.length < 1000) return count;
  }
}

for (const bucket of BUCKETS) {
  try {
    console.log(`${bucket}: ${await copyFolder(bucket, '')} files`);
  } catch (error) {
    problems.push(`${bucket}: ${error.message}`);
  }
}

await supabase.auth.signOut({ scope: 'local' });
if (problems.length) {
  console.error('\nBACKUP INCOMPLETE:\n' + problems.join('\n'));
  process.exit(1);
}
console.log(`\nBackup complete: ${out}`);

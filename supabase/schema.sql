-- Database structure (no records). For an EMPTY Supabase project only.
begin;
set check_function_bodies = off;
set search_path = public;

create table public."hazard_report_actions" (
  "id" uuid default gen_random_uuid() not null,
  "report_id" uuid,
  "row_no" integer,
  "action_required" text,
  "responsible_person" text,
  "due_date_time" text,
  "evidence_date_checked" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."hazard_reports" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "report_hazard" boolean default false,
  "report_near_miss" boolean default false,
  "report_unsafe_condition" boolean default false,
  "report_other" boolean default false,
  "report_other_text" text,
  "exact_location_activity" text,
  "time_seen" text,
  "person_notified_time" text,
  "what_happened" text,
  "immediate_response" text,
  "status" text default 'open'::text,
  "related_report_ref" text,
  "outstanding_closure" text,
  "sheet_of" text,
  "reported_by_name_role" text,
  "reported_by_signature" text,
  "reported_by_signature_url" text,
  "reported_by_date" date,
  "safety_review_name_role" text,
  "safety_review_signature" text,
  "safety_review_signature_url" text,
  "safety_review_date" date,
  "closeout_name_role" text,
  "closeout_signature" text,
  "closeout_signature_url" text,
  "closeout_date" date,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "related_report_evidence" jsonb default '[]'::jsonb,
  "outstanding_closure_evidence" jsonb default '[]'::jsonb,
  "project_id" uuid,
  "photo_captions" jsonb default '{}'::jsonb not null
);

create table public."incident_notifications" (
  "id" uuid default gen_random_uuid() not null,
  "report_id" uuid,
  "row_no" integer,
  "person_org_notified" text,
  "notified_by" text,
  "date_time" text,
  "method_reference" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."incident_reports" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "incident_datetime" text,
  "exact_location_activity" text,
  "person_equipment_id" text,
  "type_injury_illness" boolean default false,
  "type_property_damage" boolean default false,
  "type_environmental" boolean default false,
  "type_other" boolean default false,
  "type_other_text" text,
  "factual_description" text,
  "immediate_response" text,
  "witnesses_refs" text,
  "photo_evidence_refs" text,
  "related_permit_ref" text,
  "investigation_owner" text,
  "due_date" date,
  "official_report_ref" text,
  "sheet_of" text,
  "reported_by_name_role" text,
  "reported_by_signature" text,
  "reported_by_signature_url" text,
  "reported_by_date" date,
  "safety_officer_name_role" text,
  "safety_officer_signature" text,
  "safety_officer_signature_url" text,
  "safety_officer_date" date,
  "manager_name_role" text,
  "manager_signature" text,
  "manager_signature_url" text,
  "manager_date" date,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."manhour_entries" (
  "id" uuid default gen_random_uuid() not null,
  "date" date,
  "work_area" text,
  "workers" integer default 0,
  "hours" numeric default 0,
  "total_manhours" numeric default 0,
  "notes" text,
  "recorded_by" text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."manhour_settings" (
  "id" uuid default gen_random_uuid() not null,
  "starting_safe_manhours" numeric default 0,
  "last_lti_date" date,
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."option_lists" (
  "id" uuid default gen_random_uuid() not null,
  "list_key" text not null,
  "label" text not null,
  "position" integer default 0 not null
);

create table public."ppe_issue_items" (
  "id" uuid default gen_random_uuid() not null,
  "issue_id" uuid,
  "row_no" integer,
  "worker_name_id" text,
  "item_and_size" text,
  "qty" text,
  "new_or_replacement" text,
  "reason_old_item_returned" text,
  "worker_initials" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid,
  "lines" jsonb
);

create table public."ppe_issues" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "crew_subcontractor" text,
  "store_stock_card_ref" text,
  "requisition_ref" text,
  "damaged_action" text,
  "stock_balance" text,
  "outstanding_ppe" text,
  "person_following_up" text,
  "sheet_of" text,
  "issued_by_name_role" text,
  "issued_by_signature" text,
  "issued_by_signature_url" text,
  "issued_by_date" date,
  "supervisor_name_role" text,
  "supervisor_signature" text,
  "supervisor_signature_url" text,
  "supervisor_date" date,
  "status" text default 'submitted'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."projects" (
  "id" uuid default gen_random_uuid() not null,
  "name" text not null,
  "code" text,
  "site_line" text,
  "logo_url" text,
  "status" text default 'active'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "site_name" text,
  "location" text,
  "start_month" integer,
  "start_year" integer,
  "end_month" integer,
  "end_year" integer
);

create table public."record_counters" (
  "form" text not null,
  "last_no" integer default 0 not null
);

create table public."risk_assessments" (
  "id" uuid default gen_random_uuid() not null,
  "assessment_no" text,
  "title" text,
  "data" jsonb not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null
);

create table public."risk_templates" (
  "id" uuid default gen_random_uuid() not null,
  "name" text not null,
  "data" jsonb not null,
  "created_at" timestamp with time zone default now() not null
);

create table public."safety_inspection_findings" (
  "id" uuid default gen_random_uuid() not null,
  "inspection_id" uuid,
  "row_no" integer,
  "location_finding" text,
  "priority" text,
  "immediate_action" text,
  "owner_due_date" text,
  "evidence_date_verifier" text,
  "created_at" timestamp with time zone default now(),
  "evidence_urls" jsonb default '[]'::jsonb,
  "project_id" uuid
);

create table public."safety_inspections" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "inspection_type_time" text,
  "team_subcontractor" text,
  "checklist_ref" text,
  "scope_work_area" boolean default false,
  "scope_plant_tools" boolean default false,
  "scope_housekeeping" boolean default false,
  "scope_access" boolean default false,
  "scope_other" boolean default false,
  "scope_other_text" text,
  "issues_escalated" text,
  "related_f25_f26_ref" text,
  "outstanding_items" text,
  "closed_items" text,
  "sheet_of" text,
  "inspected_by_name_role" text,
  "inspected_by_signature" text,
  "inspected_by_signature_url" text,
  "inspected_by_date" date,
  "supervisor_name_role" text,
  "supervisor_signature" text,
  "supervisor_signature_url" text,
  "supervisor_date" date,
  "closeout_name_role" text,
  "closeout_signature" text,
  "closeout_signature_url" text,
  "closeout_date" date,
  "status" text default 'submitted'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "closed_items_evidence" jsonb default '[]'::jsonb,
  "project_id" uuid,
  "photo_captions" jsonb default '{}'::jsonb not null
);

create table public."site_induction_attendees" (
  "id" uuid default gen_random_uuid() not null,
  "induction_id" uuid,
  "row_no" integer,
  "name_id" text,
  "company_role" text,
  "plant_induction_ref" text,
  "date_expiry" text,
  "signature_text" text,
  "signature_url" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."site_inductions" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "group_new_starters" boolean default false,
  "group_visitors" boolean default false,
  "group_refresher" boolean default false,
  "group_transfer" boolean default false,
  "host_supervisor" text,
  "induction_ref_time" text,
  "language_interpreter" text,
  "topics_covered" text,
  "questions_check" text,
  "access_restrictions" text,
  "escort_action_due" text,
  "sheet_of" text,
  "led_by_name_role" text,
  "led_by_signature" text,
  "led_by_signature_url" text,
  "led_by_date" date,
  "host_name_role" text,
  "host_signature" text,
  "host_signature_url" text,
  "host_date" date,
  "status" text default 'submitted'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."store_item_variants" (
  "id" uuid default gen_random_uuid() not null,
  "item_id" uuid,
  "size" text,
  "quantity" numeric default 0,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."store_items" (
  "id" uuid default gen_random_uuid() not null,
  "description" text not null,
  "unit" text,
  "min_level" numeric default 0,
  "location" text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "has_sizes" boolean default false,
  "quantity" numeric default 0,
  "project_id" uuid
);

create table public."store_movements" (
  "id" uuid default gen_random_uuid() not null,
  "date" date,
  "type" text,
  "item_id" uuid,
  "variant_id" uuid,
  "item_description" text,
  "item_size" text,
  "qty" numeric default 0,
  "reference" text,
  "person" text,
  "note" text,
  "recorded_by_name_role" text,
  "signature_text" text,
  "signature_url" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid,
  "ppe_issue_id" uuid
);

create table public."toolbox_talk_attendance" (
  "id" uuid default gen_random_uuid() not null,
  "talk_id" uuid,
  "row_no" integer,
  "name_id" text,
  "trade_or_company" text,
  "signature_text" text,
  "signature_url" text,
  "created_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."toolbox_talks" (
  "id" uuid default gen_random_uuid() not null,
  "record_no" text,
  "date" date,
  "work_area" text,
  "activity_topic" text,
  "time_from" time without time zone,
  "time_to" time without time zone,
  "language_interpreter" text,
  "main_hazards" text,
  "agreed_controls" text,
  "crew_questions" text,
  "outstanding_action" text,
  "sheet_of" text,
  "led_by_name_role" text,
  "led_by_signature" text,
  "led_by_signature_url" text,
  "led_by_date" date,
  "supervisor_name_role" text,
  "supervisor_signature" text,
  "supervisor_signature_url" text,
  "supervisor_date" date,
  "status" text default 'submitted'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

create table public."workers" (
  "id" uuid default gen_random_uuid() not null,
  "worker_code" text,
  "full_name" text,
  "company" text,
  "trade" text,
  "id_number" text,
  "phone" text,
  "date_inducted" date,
  "status" text default 'active'::text,
  "notes" text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "project_id" uuid
);

alter table hazard_report_actions add constraint "hazard_report_actions_pkey" PRIMARY KEY (id);
alter table hazard_reports add constraint "hazard_reports_pkey" PRIMARY KEY (id);
alter table incident_notifications add constraint "incident_notifications_pkey" PRIMARY KEY (id);
alter table incident_reports add constraint "incident_reports_pkey" PRIMARY KEY (id);
alter table manhour_entries add constraint "manhour_entries_pkey" PRIMARY KEY (id);
alter table manhour_settings add constraint "manhour_settings_pkey" PRIMARY KEY (id);
alter table option_lists add constraint "option_lists_list_key_label_key" UNIQUE (list_key, label);
alter table option_lists add constraint "option_lists_pkey" PRIMARY KEY (id);
alter table ppe_issue_items add constraint "ppe_issue_items_pkey" PRIMARY KEY (id);
alter table ppe_issues add constraint "ppe_issues_pkey" PRIMARY KEY (id);
alter table projects add constraint "projects_pkey" PRIMARY KEY (id);
alter table record_counters add constraint "record_counters_pkey" PRIMARY KEY (form);
alter table risk_assessments add constraint "risk_assessments_pkey" PRIMARY KEY (id);
alter table risk_templates add constraint "risk_templates_pkey" PRIMARY KEY (id);
alter table safety_inspection_findings add constraint "safety_inspection_findings_pkey" PRIMARY KEY (id);
alter table safety_inspections add constraint "safety_inspections_pkey" PRIMARY KEY (id);
alter table site_induction_attendees add constraint "site_induction_attendees_pkey" PRIMARY KEY (id);
alter table site_inductions add constraint "site_inductions_pkey" PRIMARY KEY (id);
alter table store_item_variants add constraint "store_item_variants_pkey" PRIMARY KEY (id);
alter table store_items add constraint "store_items_pkey" PRIMARY KEY (id);
alter table store_movements add constraint "store_movements_pkey" PRIMARY KEY (id);
alter table toolbox_talk_attendance add constraint "toolbox_talk_attendance_pkey" PRIMARY KEY (id);
alter table toolbox_talks add constraint "toolbox_talks_pkey" PRIMARY KEY (id);
alter table workers add constraint "workers_pkey" PRIMARY KEY (id);
alter table workers add constraint "workers_worker_code_key" UNIQUE (worker_code);
alter table hazard_report_actions add constraint "hazard_report_actions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table hazard_report_actions add constraint "hazard_report_actions_report_id_fkey" FOREIGN KEY (report_id) REFERENCES hazard_reports(id) ON DELETE CASCADE;
alter table hazard_reports add constraint "hazard_reports_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table incident_notifications add constraint "incident_notifications_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table incident_notifications add constraint "incident_notifications_report_id_fkey" FOREIGN KEY (report_id) REFERENCES incident_reports(id) ON DELETE CASCADE;
alter table incident_reports add constraint "incident_reports_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table manhour_entries add constraint "manhour_entries_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table manhour_settings add constraint "manhour_settings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table ppe_issue_items add constraint "ppe_issue_items_issue_id_fkey" FOREIGN KEY (issue_id) REFERENCES ppe_issues(id) ON DELETE CASCADE;
alter table ppe_issue_items add constraint "ppe_issue_items_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table ppe_issues add constraint "ppe_issues_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table safety_inspection_findings add constraint "safety_inspection_findings_inspection_id_fkey" FOREIGN KEY (inspection_id) REFERENCES safety_inspections(id) ON DELETE CASCADE;
alter table safety_inspection_findings add constraint "safety_inspection_findings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table safety_inspections add constraint "safety_inspections_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table site_induction_attendees add constraint "site_induction_attendees_induction_id_fkey" FOREIGN KEY (induction_id) REFERENCES site_inductions(id) ON DELETE CASCADE;
alter table site_induction_attendees add constraint "site_induction_attendees_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table site_inductions add constraint "site_inductions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table store_item_variants add constraint "store_item_variants_item_id_fkey" FOREIGN KEY (item_id) REFERENCES store_items(id) ON DELETE CASCADE;
alter table store_item_variants add constraint "store_item_variants_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table store_items add constraint "store_items_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table store_movements add constraint "store_movements_item_id_fkey" FOREIGN KEY (item_id) REFERENCES store_items(id) ON DELETE SET NULL;
alter table store_movements add constraint "store_movements_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table store_movements add constraint "store_movements_variant_id_fkey" FOREIGN KEY (variant_id) REFERENCES store_item_variants(id) ON DELETE SET NULL;
alter table toolbox_talk_attendance add constraint "toolbox_talk_attendance_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table toolbox_talk_attendance add constraint "toolbox_talk_attendance_talk_id_fkey" FOREIGN KEY (talk_id) REFERENCES toolbox_talks(id) ON DELETE CASCADE;
alter table toolbox_talks add constraint "toolbox_talks_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
alter table workers add constraint "workers_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);
CREATE INDEX toolbox_talks_created_at_idx ON public.toolbox_talks USING btree (created_at DESC);
CREATE UNIQUE INDEX toolbox_talks_record_no_unique ON public.toolbox_talks USING btree (record_no);
CREATE INDEX site_inductions_created_at_idx ON public.site_inductions USING btree (created_at DESC);
CREATE UNIQUE INDEX site_inductions_record_no_unique ON public.site_inductions USING btree (record_no);
CREATE INDEX ppe_issues_created_at_idx ON public.ppe_issues USING btree (created_at DESC);
CREATE UNIQUE INDEX ppe_issues_record_no_unique ON public.ppe_issues USING btree (record_no);
CREATE INDEX store_items_created_at_idx ON public.store_items USING btree (created_at DESC);
CREATE INDEX store_movements_created_at_idx ON public.store_movements USING btree (created_at DESC);
CREATE INDEX hazard_reports_created_at_idx ON public.hazard_reports USING btree (created_at DESC);
CREATE UNIQUE INDEX hazard_reports_record_no_unique ON public.hazard_reports USING btree (record_no);
CREATE INDEX incident_reports_created_at_idx ON public.incident_reports USING btree (created_at DESC);
CREATE UNIQUE INDEX incident_reports_record_no_unique ON public.incident_reports USING btree (record_no);
CREATE INDEX safety_inspections_created_at_idx ON public.safety_inspections USING btree (created_at DESC);
CREATE UNIQUE INDEX safety_inspections_record_no_unique ON public.safety_inspections USING btree (record_no);
CREATE INDEX workers_created_at_idx ON public.workers USING btree (created_at DESC);
CREATE INDEX manhour_entries_date_idx ON public.manhour_entries USING btree (date DESC);

CREATE OR REPLACE FUNCTION public.assign_record_no()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n integer;
begin
  if tg_op = 'UPDATE' then
    new.record_no := old.record_no;  -- a number never changes
    return new;
  end if;
  insert into public.record_counters as c (form, last_no) values (tg_argv[0], 1)
  on conflict (form) do update set last_no = c.last_no + 1
  returning last_no into n;
  new.record_no := lpad(n::text, greatest(3, length(n::text)), '0');
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.delete_ppe_issue(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare m public.store_movements;
begin
  perform set_config('app.ppe_delete', 'on', true);
  for m in select * from public.store_movements where ppe_issue_id = p_id for update loop
    if m.variant_id is not null then
      update public.store_item_variants set quantity = coalesce(quantity, 0) + m.qty, updated_at = now() where id = m.variant_id;
    else
      update public.store_items set quantity = coalesce(quantity, 0) + m.qty, updated_at = now() where id = m.item_id;
    end if;
  end loop;
  delete from public.store_movements where ppe_issue_id = p_id;
  delete from public.ppe_issues where id = p_id;
  perform set_config('app.ppe_delete', 'off', true);
end $function$;

CREATE OR REPLACE FUNCTION public.lock_ppe_movement()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if old.ppe_issue_id is not null
     and current_setting('app.ppe_delete', true) is distinct from 'on' then
    raise exception 'This movement belongs to a PPE record. Delete the PPE record instead.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $function$;

CREATE OR REPLACE FUNCTION public.save_hazard_report(p_id uuid, p_report jsonb, p_actions jsonb)
 RETURNS hazard_reports
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  r public.hazard_reports;
  cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'hazard_reports'
    and column_name not in ('id', 'created_at')
    and p_report ? column_name;

  if p_id is null then
    execute format(
      'insert into public.hazard_reports (%1$s)
       select %1$s from jsonb_populate_record(null::public.hazard_reports, $1)
       returning *', cols) into r using p_report;
  else
    execute format(
      'update public.hazard_reports set (%1$s) =
         (select %1$s from jsonb_populate_record(null::public.hazard_reports, $1))
       where id = $2 returning *', cols) into r using p_report, p_id;
  end if;

  if r.id is null then
    raise exception 'The report could not be saved';
  end if;

  delete from public.hazard_report_actions where report_id = r.id;

  insert into public.hazard_report_actions
    (report_id, row_no, action_required, responsible_person, due_date_time, evidence_date_checked)
  select r.id, a.row_no, a.action_required, a.responsible_person, a.due_date_time, a.evidence_date_checked
  from jsonb_populate_recordset(null::public.hazard_report_actions, p_actions) a;

  return r;
end $function$;

CREATE OR REPLACE FUNCTION public.save_ppe_issue(p_record jsonb, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  cols text; saved jsonb; row_in jsonb; line jsonb; rows_out jsonb := '[]';
  item public.store_items; var public.store_item_variants; mv public.store_movements;
  q numeric; total numeric; txt text; have numeric; sz text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'ppe_issues'
    and column_name not in ('id', 'created_at') and p_record ? column_name;

  execute format(
    'insert into public.ppe_issues as t (%1$s)
     select %1$s from jsonb_populate_record(null::public.ppe_issues, $1)
     returning to_jsonb(t)', cols) into saved using p_record;

  for row_in in select * from jsonb_array_elements(p_rows) loop
    total := 0; txt := '';
    for line in select * from jsonb_array_elements(coalesce(row_in->'lines', '[]')) loop
      select * into item from public.store_items where id::text = line->>'item_id' for update;
      if not found then raise exception 'A chosen item is no longer in the store'; end if;
      q := coalesce(nullif(line->>'qty', '')::numeric, 0);
      if q <= 0 then raise exception 'Enter a quantity for %', item.description; end if;

      var := null; sz := null;
      if item.has_sizes then
        select * into var from public.store_item_variants
        where id::text = line->>'variant_id' and item_id = item.id for update;
        if not found then raise exception 'Choose a size for %', item.description; end if;
        sz := var.size; have := coalesce(var.quantity, 0);
      else
        have := coalesce(item.quantity, 0);
      end if;

      if have < q then
        raise exception 'Not enough stock: %, % left, % needed',
          item.description || coalesce(' (' || sz || ')', ''), have, q;
      end if;

      if item.has_sizes then
        update public.store_item_variants set quantity = have - q, updated_at = now() where id = var.id;
      else
        update public.store_items set quantity = have - q, updated_at = now() where id = item.id;
      end if;

      mv := jsonb_populate_record(null::public.store_movements, jsonb_build_object(
        'date', coalesce(p_record->>'date', current_date::text), 'type', 'issued',
        'item_id', item.id, 'variant_id', var.id, 'item_description', item.description,
        'item_size', coalesce(sz, ''), 'qty', q,
        'reference', 'T3-F24-' || (saved->>'record_no'),
        'person', coalesce(row_in->>'worker_name_id', ''), 'note', 'PPE issue',
        'recorded_by_name_role', coalesce(p_record->>'issued_by_name_role', '')));

      insert into public.store_movements
        (date, type, item_id, variant_id, item_description, item_size, qty,
         reference, person, note, recorded_by_name_role, ppe_issue_id)
      values (mv.date, mv.type, mv.item_id, mv.variant_id, mv.item_description, mv.item_size, mv.qty,
         mv.reference, mv.person, mv.note, mv.recorded_by_name_role, (saved->>'id')::uuid);

      total := total + q;
      txt := txt || case when txt = '' then '' else E'\n' end
             || item.description || coalesce(' (' || sz || ')', '') || ' × ' || q;
    end loop;

    rows_out := rows_out || jsonb_build_array(row_in || jsonb_build_object(
      'issue_id', saved->>'id', 'item_and_size', txt,
      'qty', case when total > 0 then total::text else '' end));
  end loop;

  insert into public.ppe_issue_items
    (issue_id, row_no, worker_name_id, item_and_size, qty, new_or_replacement,
     reason_old_item_returned, worker_initials, lines)
  select issue_id, row_no, worker_name_id, item_and_size, qty, new_or_replacement,
     reason_old_item_returned, worker_initials, lines
  from jsonb_populate_recordset(null::public.ppe_issue_items, rows_out);

  return saved;
end $function$;

CREATE OR REPLACE FUNCTION public.save_stock_movement(p_id uuid, p_movement jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  o public.store_movements;   -- movement being edited or deleted
  n public.store_movements;   -- new values (empty when deleting)
  m public.store_movements;
  d_old numeric := 0;
  d_new numeric := 0;
  d numeric;
  left_qty numeric;
  same boolean;
begin
  if p_id is not null then
    select * into o from public.store_movements where id = p_id for update;
    if not found then raise exception 'That movement no longer exists'; end if;
  end if;
  if p_movement is not null then
    n := jsonb_populate_record(null::public.store_movements, p_movement);
  end if;
  same := o.item_id is not distinct from n.item_id
      and o.variant_id is not distinct from n.variant_id;

  -- 1: undo the old movement, 2: apply the new one
  for step in 1..2 loop
    if step = 1 then m := o; else m := n; end if;
    continue when m.item_id is null;

    d := coalesce(m.qty, 0) *
         case when m.type in ('issued', 'damaged') then -1 else 1 end *
         case when step = 1 then -1 else 1 end;

    if m.variant_id is not null then
      update public.store_item_variants set quantity = coalesce(quantity, 0) + d, updated_at = now()
      where id = m.variant_id returning quantity into left_qty;
    else
      update public.store_items set quantity = coalesce(quantity, 0) + d, updated_at = now()
      where id = m.item_id returning quantity into left_qty;
    end if;
    if not found then
      if step = 2 then raise exception 'Stock item not found'; end if;
      continue;
    end if;
    if step = 1 then d_old := d; else d_new := d; end if;

    -- never let a change push stock below zero
    if step = 1 and not same and d < 0 and left_qty < 0 then
      raise exception 'Not enough stock to undo this movement';
    end if;
    if step = 2 and left_qty < 0 and d_new + (case when same then d_old else 0 end) < 0 then
      raise exception 'Not enough stock for this quantity';
    end if;
  end loop;

  -- deleting, or editing within the same item with nothing new to apply
  if p_movement is null then
    if d_old < 0 and left_qty < 0 then
      raise exception 'Not enough stock to undo this movement';
    end if;
    delete from public.store_movements where id = p_id;
  elsif p_id is null then
    insert into public.store_movements
      (date, type, item_id, variant_id, item_description, item_size, qty,
       reference, person, note, recorded_by_name_role)
    values
      (n.date, n.type, n.item_id, n.variant_id, n.item_description, n.item_size, n.qty,
       n.reference, n.person, n.note, n.recorded_by_name_role);
  else
    update public.store_movements set
      date = n.date, type = n.type, item_id = n.item_id, variant_id = n.variant_id,
      item_description = n.item_description, item_size = n.item_size, qty = n.qty,
      reference = n.reference, person = n.person, note = n.note,
      recorded_by_name_role = n.recorded_by_name_role
    where id = p_id;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.save_with_rows(p_form text, p_id uuid, p_record jsonb, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  parent text; child text; fk text;
  cols text; saved jsonb; new_id uuid; rows_in jsonb;
begin
  case p_form
    when 'safety_inspection' then
      parent := 'safety_inspections'; child := 'safety_inspection_findings'; fk := 'inspection_id';
    when 'incident_report' then
      parent := 'incident_reports'; child := 'incident_notifications'; fk := 'report_id';
    when 'toolbox_talk' then
      parent := 'toolbox_talks'; child := 'toolbox_talk_attendance'; fk := 'talk_id';
    when 'site_induction' then
      parent := 'site_inductions'; child := 'site_induction_attendees'; fk := 'induction_id';
    else raise exception 'Unknown form %', p_form;
  end case;

  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = parent
    and column_name not in ('id', 'created_at') and p_record ? column_name;

  if p_id is null then
    execute format(
      'insert into public.%1$I as t (%2$s)
       select %2$s from jsonb_populate_record(null::public.%1$I, $1)
       returning to_jsonb(t)', parent, cols) into saved using p_record;
  else
    execute format(
      'update public.%1$I as t set (%2$s) =
         (select %2$s from jsonb_populate_record(null::public.%1$I, $1))
       where t.id = $2 returning to_jsonb(t)', parent, cols) into saved using p_record, p_id;
  end if;

  if saved is null then
    raise exception 'The record could not be saved';
  end if;
  new_id := (saved->>'id')::uuid;

  execute format('delete from public.%I where %I = $1', child, fk) using new_id;

  select jsonb_agg(e || jsonb_build_object(fk, new_id)) into rows_in
  from jsonb_array_elements(p_rows) e;

  if rows_in is not null then
    select string_agg(quote_ident(column_name), ', ') into cols
    from information_schema.columns
    where table_schema = 'public' and table_name = child
      and column_name not in ('id', 'created_at')
      and exists (select 1 from jsonb_array_elements(rows_in) e where e ? column_name);

    execute format(
      'insert into public.%1$I (%2$s)
       select %2$s from jsonb_populate_recordset(null::public.%1$I, $1)', child, cols)
      using rows_in;
  end if;

  return saved;
end $function$;

CREATE TRIGGER hazard_record_no BEFORE INSERT OR UPDATE ON public.hazard_reports FOR EACH ROW EXECUTE FUNCTION assign_record_no('F25');
CREATE TRIGGER assign_no BEFORE INSERT OR UPDATE ON public.toolbox_talks FOR EACH ROW EXECUTE FUNCTION assign_record_no('F22');
CREATE TRIGGER assign_no BEFORE INSERT OR UPDATE ON public.site_inductions FOR EACH ROW EXECUTE FUNCTION assign_record_no('F23');
CREATE TRIGGER assign_no BEFORE INSERT OR UPDATE ON public.ppe_issues FOR EACH ROW EXECUTE FUNCTION assign_record_no('F24');
CREATE TRIGGER assign_no BEFORE INSERT OR UPDATE ON public.incident_reports FOR EACH ROW EXECUTE FUNCTION assign_record_no('F26');
CREATE TRIGGER assign_no BEFORE INSERT OR UPDATE ON public.safety_inspections FOR EACH ROW EXECUTE FUNCTION assign_record_no('F28');
CREATE TRIGGER lock_ppe_movement BEFORE DELETE OR UPDATE ON public.store_movements FOR EACH ROW EXECUTE FUNCTION lock_ppe_movement();

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

alter table public."hazard_report_actions" enable row level security;
alter table public."hazard_reports" enable row level security;
alter table public."incident_notifications" enable row level security;
alter table public."incident_reports" enable row level security;
alter table public."manhour_entries" enable row level security;
alter table public."manhour_settings" enable row level security;
alter table public."option_lists" enable row level security;
alter table public."ppe_issue_items" enable row level security;
alter table public."ppe_issues" enable row level security;
alter table public."projects" enable row level security;
alter table public."record_counters" enable row level security;
alter table public."risk_assessments" enable row level security;
alter table public."risk_templates" enable row level security;
alter table public."safety_inspection_findings" enable row level security;
alter table public."safety_inspections" enable row level security;
alter table public."site_induction_attendees" enable row level security;
alter table public."site_inductions" enable row level security;
alter table public."store_item_variants" enable row level security;
alter table public."store_items" enable row level security;
alter table public."store_movements" enable row level security;
alter table public."toolbox_talk_attendance" enable row level security;
alter table public."toolbox_talks" enable row level security;
alter table public."workers" enable row level security;

insert into storage.buckets (id, name, public) values ('signatures', 'signatures', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false) on conflict (id) do nothing;
create policy "auth read talks" on public.toolbox_talks for SELECT to authenticated using (true);
create policy "auth insert talks" on public.toolbox_talks for INSERT to authenticated with check (true);
create policy "auth update talks" on public.toolbox_talks for UPDATE to authenticated using (true);
create policy "auth read attendance" on public.toolbox_talk_attendance for SELECT to authenticated using (true);
create policy "auth insert attendance" on public.toolbox_talk_attendance for INSERT to authenticated with check (true);
create policy "auth update attendance" on public.toolbox_talk_attendance for UPDATE to authenticated using (true);
create policy "auth upload signatures" on storage.objects for INSERT to authenticated with check ((bucket_id = 'signatures'::text));
create policy "auth read signatures" on storage.objects for SELECT to authenticated using ((bucket_id = 'signatures'::text));
create policy "auth update signatures" on storage.objects for UPDATE to authenticated using ((bucket_id = 'signatures'::text));
create policy "auth delete signatures" on storage.objects for DELETE to authenticated using ((bucket_id = 'signatures'::text));
create policy "auth delete talks" on public.toolbox_talks for DELETE to authenticated using (true);
create policy "auth read site inductions" on public.site_inductions for SELECT to authenticated using (true);
create policy "auth insert site inductions" on public.site_inductions for INSERT to authenticated with check (true);
create policy "auth update site inductions" on public.site_inductions for UPDATE to authenticated using (true);
create policy "auth delete site inductions" on public.site_inductions for DELETE to authenticated using (true);
create policy "auth read site induction attendees" on public.site_induction_attendees for SELECT to authenticated using (true);
create policy "auth insert site induction attendees" on public.site_induction_attendees for INSERT to authenticated with check (true);
create policy "auth update site induction attendees" on public.site_induction_attendees for UPDATE to authenticated using (true);
create policy "auth read ppe issues" on public.ppe_issues for SELECT to authenticated using (true);
create policy "auth insert ppe issues" on public.ppe_issues for INSERT to authenticated with check (true);
create policy "auth update ppe issues" on public.ppe_issues for UPDATE to authenticated using (true);
create policy "auth delete ppe issues" on public.ppe_issues for DELETE to authenticated using (true);
create policy "auth read ppe issue items" on public.ppe_issue_items for SELECT to authenticated using (true);
create policy "auth insert ppe issue items" on public.ppe_issue_items for INSERT to authenticated with check (true);
create policy "auth update ppe issue items" on public.ppe_issue_items for UPDATE to authenticated using (true);
create policy "auth read store items" on public.store_items for SELECT to authenticated using (true);
create policy "auth insert store items" on public.store_items for INSERT to authenticated with check (true);
create policy "auth update store items" on public.store_items for UPDATE to authenticated using (true);
create policy "auth delete store items" on public.store_items for DELETE to authenticated using (true);
create policy "auth read store variants" on public.store_item_variants for SELECT to authenticated using (true);
create policy "auth insert store variants" on public.store_item_variants for INSERT to authenticated with check (true);
create policy "auth update store variants" on public.store_item_variants for UPDATE to authenticated using (true);
create policy "auth delete store variants" on public.store_item_variants for DELETE to authenticated using (true);
create policy "auth read store movements" on public.store_movements for SELECT to authenticated using (true);
create policy "auth insert store movements" on public.store_movements for INSERT to authenticated with check (true);
create policy "auth update store movements" on public.store_movements for UPDATE to authenticated using (true);
create policy "auth delete store movements" on public.store_movements for DELETE to authenticated using (true);
create policy "auth read safety inspections" on public.safety_inspections for SELECT to authenticated using (true);
create policy "auth insert safety inspections" on public.safety_inspections for INSERT to authenticated with check (true);
create policy "auth update safety inspections" on public.safety_inspections for UPDATE to authenticated using (true);
create policy "auth delete safety inspections" on public.safety_inspections for DELETE to authenticated using (true);
create policy "auth read safety findings" on public.safety_inspection_findings for SELECT to authenticated using (true);
create policy "auth insert safety findings" on public.safety_inspection_findings for INSERT to authenticated with check (true);
create policy "auth update safety findings" on public.safety_inspection_findings for UPDATE to authenticated using (true);
create policy "auth read hazard reports" on public.hazard_reports for SELECT to authenticated using (true);
create policy "auth insert hazard reports" on public.hazard_reports for INSERT to authenticated with check (true);
create policy "auth update hazard reports" on public.hazard_reports for UPDATE to authenticated using (true);
create policy "auth delete hazard reports" on public.hazard_reports for DELETE to authenticated using (true);
create policy "auth read hazard actions" on public.hazard_report_actions for SELECT to authenticated using (true);
create policy "auth insert hazard actions" on public.hazard_report_actions for INSERT to authenticated with check (true);
create policy "auth update hazard actions" on public.hazard_report_actions for UPDATE to authenticated using (true);
create policy "auth insert projects" on public.projects for INSERT to authenticated with check (true);
create policy "auth upload evidence" on storage.objects for INSERT to authenticated with check ((bucket_id = 'evidence'::text));
create policy "auth read evidence" on storage.objects for SELECT to authenticated using ((bucket_id = 'evidence'::text));
create policy "auth update evidence" on storage.objects for UPDATE to authenticated using ((bucket_id = 'evidence'::text));
create policy "auth delete evidence" on storage.objects for DELETE to authenticated using ((bucket_id = 'evidence'::text));
create policy "auth read incident reports" on public.incident_reports for SELECT to authenticated using (true);
create policy "auth insert incident reports" on public.incident_reports for INSERT to authenticated with check (true);
create policy "auth update incident reports" on public.incident_reports for UPDATE to authenticated using (true);
create policy "auth delete incident reports" on public.incident_reports for DELETE to authenticated using (true);
create policy "auth read incident notifications" on public.incident_notifications for SELECT to authenticated using (true);
create policy "auth insert incident notifications" on public.incident_notifications for INSERT to authenticated with check (true);
create policy "auth update incident notifications" on public.incident_notifications for UPDATE to authenticated using (true);
create policy "auth delete incident notifications" on public.incident_notifications for DELETE to authenticated using (true);
create policy "auth read workers" on public.workers for SELECT to authenticated using (true);
create policy "auth insert workers" on public.workers for INSERT to authenticated with check (true);
create policy "auth update workers" on public.workers for UPDATE to authenticated using (true);
create policy "auth delete workers" on public.workers for DELETE to authenticated using (true);
create policy "auth read manhour entries" on public.manhour_entries for SELECT to authenticated using (true);
create policy "auth insert manhour entries" on public.manhour_entries for INSERT to authenticated with check (true);
create policy "auth update manhour entries" on public.manhour_entries for UPDATE to authenticated using (true);
create policy "auth delete manhour entries" on public.manhour_entries for DELETE to authenticated using (true);
create policy "auth read manhour settings" on public.manhour_settings for SELECT to authenticated using (true);
create policy "auth insert manhour settings" on public.manhour_settings for INSERT to authenticated with check (true);
create policy "auth update manhour settings" on public.manhour_settings for UPDATE to authenticated using (true);
create policy "auth read projects" on public.projects for SELECT to authenticated using (true);
create policy "auth update projects" on public.projects for UPDATE to authenticated using (true);
create policy "auth delete projects" on public.projects for DELETE to authenticated using (true);
create policy "signed in users manage risk assessments" on public.risk_assessments for ALL to authenticated using (true) with check (true);
create policy "auth delete hazard actions" on public.hazard_report_actions for DELETE to authenticated using (true);
create policy "auth delete safety findings" on public.safety_inspection_findings for DELETE to authenticated using (true);
create policy "signed in users manage risk templates" on public.risk_templates for ALL to authenticated using (true) with check (true);
create policy "signed in users manage option lists" on public.option_lists for ALL to authenticated using (true) with check (true);

commit;

-- Staff workspace. No confirmation or message-send capability is introduced.
alter table public.customers add column emergency_name text not null default '', add column emergency_phone text not null default '', add column vet text not null default '', add column version integer not null default 1;
alter table public.pets add column version integer not null default 1;
alter table public.staff_members add column display_name text not null default 'Staff';
alter table public.booking_requests add column assigned_staff uuid references public.staff_members(user_id);
alter table public.documents drop constraint documents_review_status_check;
update public.documents set review_status=case review_status when 'unreviewed' then 'pending' when 'needs follow-up' then 'needs replacement' else review_status end;
alter table public.documents alter column review_status set default 'pending';
alter table public.documents add constraint documents_review_status_check check(review_status in ('pending','accepted','needs replacement'));
alter table public.documents add column scan_status text not null default 'unconfigured' check(scan_status in ('unconfigured','pending','clean','infected','error')), add column scan_provider text, add column scanned_at timestamptz, add column reviewed_by uuid references auth.users(id), add column reviewed_at timestamptz, add column review_reason text, add column vaccine_dates jsonb not null default '[]', add column version integer not null default 1;
alter table public.operational_history add column customer_id uuid references public.customers(id), add column pet_id uuid references public.pets(id), add column document_id uuid references public.documents(id), add column details jsonb not null default '{}';
create table public.request_notes(id uuid primary key default gen_random_uuid(),request_id uuid not null references public.booking_requests(id),actor uuid not null references auth.users(id),body text not null check(length(body) between 1 and 4000),created_at timestamptz not null default now());
alter table public.request_notes enable row level security;
create policy staff_read on public.request_notes for select to authenticated using(public.is_staff());
create index customer_search_name on public.customers(lower(name));
create index request_sort on public.booking_requests(created_at desc,id);
create index request_customer on public.booking_requests(customer_id);
create index pet_customer on public.pets(customer_id);
create index document_request on public.documents(request_id);
create index history_request on public.operational_history(request_id,created_at);
-- Populate contacts for existing requests, then capture contacts on future intake inserts.
update public.customers c set emergency_name=coalesce(b.payload->>'emergencyName',''),emergency_phone=coalesce(b.payload->>'emergencyPhone',''),vet=coalesce(b.payload->>'vet','') from public.booking_requests b where b.customer_id=c.id;
create function public.capture_intake_contacts() returns trigger language plpgsql security definer set search_path=public as $$ begin
 update customers set emergency_name=coalesce(new.payload->>'emergencyName',''),emergency_phone=coalesce(new.payload->>'emergencyPhone',''),vet=coalesce(new.payload->>'vet','') where id=new.customer_id;
 return new; end $$;
create trigger capture_contacts after insert on public.booking_requests for each row execute function public.capture_intake_contacts();
-- Immutable request snapshots; edits only affect current customer/pet records.
create function public.protect_request_snapshot() returns trigger language plpgsql as $$ begin
 if new.payload is distinct from old.payload or new.customer_id<>old.customer_id or new.idempotency_key<>old.idempotency_key or new.payload_hash<>old.payload_hash then raise exception 'request snapshot is immutable'; end if; return new; end $$;
create trigger immutable_request before update on public.booking_requests for each row execute function public.protect_request_snapshot();
create function public.edit_customer(p_id uuid,p_version integer,p_data jsonb,p_reason text) returns void language plpgsql security definer set search_path=public as $$
declare previous customers; begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 if length(trim(p_reason)) not between 1 and 1000 or p_reason is null then raise exception 'reason required'; end if;
 if length(trim(coalesce(p_data->>'name',''))) not between 1 and 200 or length(coalesce(p_data->>'email','')) not between 3 and 254 or length(coalesce(p_data->>'phone','')) not between 7 and 30 or length(coalesce(p_data->>'emergency_name',''))>200 or length(coalesce(p_data->>'emergency_phone',''))>30 or length(coalesce(p_data->>'vet',''))>500 then raise exception 'invalid customer'; end if;
 select * into previous from customers where id=p_id for update;
 if not found or p_version is null or previous.version<>p_version then raise exception 'stale customer; refresh'; end if;
 update customers set name=trim(p_data->>'name'),email=lower(trim(p_data->>'email')),phone=p_data->>'phone',emergency_name=coalesce(p_data->>'emergency_name',''),emergency_phone=coalesce(p_data->>'emergency_phone',''),vet=coalesce(p_data->>'vet',''),version=version+1 where id=p_id;
 insert into operational_history(customer_id,actor,action,details) values(p_id,auth.uid(),'Customer updated',jsonb_build_object('reason',p_reason,'before',to_jsonb(previous),'after',p_data));
end $$;
create function public.edit_pet(p_id uuid,p_version integer,p_data jsonb,p_reason text) returns void language plpgsql security definer set search_path=public as $$
declare previous pets; begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 if length(trim(p_reason)) not between 1 and 1000 or p_reason is null then raise exception 'reason required'; end if;
 if length(trim(coalesce(p_data->>'name',''))) not between 1 and 200 or coalesce(p_data->>'species','') not in ('dog','cat') or length(coalesce(p_data->>'care',''))>3000 or length(coalesce(p_data->>'breed',''))>200 or length(coalesce(p_data->>'age',''))>200 then raise exception 'invalid pet'; end if;
 select * into previous from pets where id=p_id for update;
 if not found or p_version is null or previous.version<>p_version then raise exception 'stale pet; refresh'; end if;
 update pets set name=trim(p_data->>'name'),species=p_data->>'species',breed=p_data->>'breed',age=p_data->>'age',care=p_data->>'care',version=version+1 where id=p_id;
 insert into operational_history(customer_id,pet_id,actor,action,details) values(previous.customer_id,p_id,auth.uid(),'Pet updated',jsonb_build_object('reason',p_reason,'before',to_jsonb(previous),'after',p_data));
end $$;
create function public.add_pet(p_customer uuid,p_data jsonb,p_reason text) returns uuid language plpgsql security definer set search_path=public as $$
declare pid uuid; begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 if p_reason is null or length(trim(p_reason)) not between 1 and 1000 or length(trim(coalesce(p_data->>'name',''))) not between 1 and 200 or coalesce(p_data->>'species','') not in ('dog','cat') or length(coalesce(p_data->>'care',''))>3000 or length(coalesce(p_data->>'breed',''))>200 or length(coalesce(p_data->>'age',''))>200 then raise exception 'invalid pet'; end if;
 insert into pets(customer_id,name,species,breed,age,care) values(p_customer,trim(p_data->>'name'),p_data->>'species',p_data->>'breed',p_data->>'age',p_data->>'care') returning id into pid;
 insert into operational_history(customer_id,pet_id,actor,action,details) values(p_customer,pid,auth.uid(),'Pet added',jsonb_build_object('reason',p_reason)); return pid;
end $$;
create function public.review_document(p_id uuid,p_version integer,p_status text,p_reason text,p_dates jsonb) returns void language plpgsql security definer set search_path=public as $$
declare doc documents; item jsonb; begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 if p_status is null or p_status not in ('pending','accepted','needs replacement') or p_reason is null or length(trim(p_reason)) not between 1 and 1000 or jsonb_typeof(p_dates) is distinct from 'array' or jsonb_array_length(p_dates)>20 then raise exception 'invalid review'; end if;
 select * into doc from documents where id=p_id for update;
 if not found or p_version is null or doc.version<>p_version then raise exception 'stale document; refresh'; end if;
 if p_status='accepted' and doc.scan_status<>'clean' then raise exception 'clean scan required'; end if;
 for item in select * from jsonb_array_elements(p_dates) loop
  if length(trim(coalesce(item->>'vaccine',''))) not between 1 and 100 or not exists(select 1 from request_pets where request_id=doc.request_id and pet_id=(item->>'pet_id')::uuid) or coalesce(item->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid vaccine entry'; end if;
  perform (item->>'date')::date;
 end loop;
 update documents set review_status=p_status,reviewed_by=auth.uid(),reviewed_at=now(),review_reason=p_reason,vaccine_dates=p_dates,version=version+1 where id=p_id;
 insert into operational_history(request_id,document_id,actor,action,details) values(doc.request_id,p_id,auth.uid(),'Document reviewed',jsonb_build_object('status',p_status,'reason',p_reason,'dates',p_dates,'previous_status',doc.review_status));
end $$;
create function public.annotate_request(p_id uuid,p_note text,p_assignee uuid,p_change_assignment boolean) returns void language plpgsql security definer set search_path=public as $$ begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 perform 1 from booking_requests where id=p_id for update; if not found then raise exception 'missing request'; end if;
 if length(coalesce(p_note,''))>4000 then raise exception 'note too long'; end if;
 if length(trim(coalesce(p_note,'')))>0 then
 insert into request_notes(request_id,actor,body) values(p_id,auth.uid(),trim(p_note));
 insert into operational_history(request_id,actor,action) values(p_id,auth.uid(),'Internal note added'); end if;
 if p_change_assignment then
 if p_assignee is not null and not exists(select 1 from staff_members where user_id=p_assignee) then raise exception 'invalid assignee'; end if;
 update booking_requests set assigned_staff=p_assignee where id=p_id;
 insert into operational_history(request_id,actor,action,details) values(p_id,auth.uid(),'Assignment updated',jsonb_build_object('assigned_staff',p_assignee)); end if;
end $$;
-- Use invoker view so staff RLS applies to joined document status filtering.
create view public.request_workspace with (security_invoker=true) as select b.*,coalesce((select array_agg(distinct d.review_status) from documents d where d.request_id=b.id),array[]::text[]) as document_statuses from booking_requests b;
grant select on public.request_workspace to authenticated;
do $$ declare signature text; begin foreach signature in array array['edit_customer(uuid,integer,jsonb,text)','edit_pet(uuid,integer,jsonb,text)','add_pet(uuid,jsonb,text)','review_document(uuid,integer,text,text,jsonb)','annotate_request(uuid,text,uuid,boolean)'] loop execute 'revoke all on function public.'||signature||' from public,anon'; execute 'grant execute on function public.'||signature||' to authenticated'; end loop; end $$;
grant select on public.request_notes to authenticated;

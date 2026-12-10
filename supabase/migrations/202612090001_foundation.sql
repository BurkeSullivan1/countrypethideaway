-- Apply to a dedicated development Supabase project. No messaging triggers.
create extension if not exists pgcrypto;
create table public.staff_members(user_id uuid primary key references auth.users(id), role text not null check(role in ('owner','staff')));
create function public.is_staff() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from staff_members where user_id=auth.uid()) $$;
create table public.households(id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now());
create table public.customers(id uuid primary key default gen_random_uuid(),household_id uuid not null references public.households(id),name text not null,email text not null,phone text not null,ghl_contact_id text unique,created_at timestamptz not null default now());
-- Never merge unverified customers by email alone. Staff-assisted identity resolution is pending.
create table public.pets(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.customers(id),name text not null,species text not null check(species in ('dog','cat')),breed text,age text,care text,vaccine_status text not null default 'unreviewed');
create table public.booking_requests(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.customers(id),idempotency_key uuid not null unique,payload_hash text not null,kind text not null check(kind in ('stay','grooming')),status text not null default 'Requested' check(status in ('Requested','In review','Declined','Cancelled')),payload jsonb not null,created_at timestamptz not null default now());
create table public.request_pets(request_id uuid references public.booking_requests(id),pet_id uuid references public.pets(id),primary key(request_id,pet_id));
create table public.documents(id uuid primary key default gen_random_uuid(),request_id uuid not null references public.booking_requests(id),storage_path text not null unique,review_status text not null default 'unreviewed' check(review_status in ('unreviewed','accepted','needs follow-up')),created_at timestamptz not null default now());
create table public.consent_events(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.customers(id),purpose text not null,channel text not null check(channel in ('email','sms')),granted boolean not null,source text not null,disclosure_version text not null,recorded_at timestamptz not null default now());
create table public.operational_history(id uuid primary key default gen_random_uuid(),request_id uuid references public.booking_requests(id),actor uuid references auth.users(id),action text not null,created_at timestamptz not null default now());
create table public.tasks(id uuid primary key default gen_random_uuid(),request_id uuid references public.booking_requests(id),title text not null,completed boolean not null default false);
create table public.integration_events(id uuid primary key default gen_random_uuid(),provider text not null,external_id text not null,event_type text not null,status text not null default 'pending',error text,unique(provider,external_id));
create table public.campaign_drafts(id uuid primary key default gen_random_uuid(),name text not null,purpose text not null,body text not null,status text not null default 'Draft' check(status='Draft'));
-- Intake is a single transaction. Only the server service role can execute it.
create function public.submit_request(p_payload jsonb,p_hash text,p_document text default null) returns jsonb language plpgsql security definer set search_path=public as $$
declare existing booking_requests; hid uuid; cid uuid; rid uuid; pid uuid; pet jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_payload->>'idempotencyKey',0));
 select * into existing from booking_requests where idempotency_key=(p_payload->>'idempotencyKey')::uuid;
 if found then
  if existing.payload_hash<>p_hash then raise exception 'idempotency conflict'; end if;
  return jsonb_build_object('id',existing.id,'duplicate',true);
 end if;
 insert into households default values returning id into hid;
 insert into customers(household_id,name,email,phone) values(hid,p_payload->>'name',lower(p_payload->>'email'),p_payload->>'phone') returning id into cid;
 insert into booking_requests(customer_id,idempotency_key,payload_hash,kind,payload) values(cid,(p_payload->>'idempotencyKey')::uuid,p_hash,p_payload->>'kind',p_payload) returning id into rid;
 for pet in select * from jsonb_array_elements(p_payload->'pets') loop
  insert into pets(customer_id,name,species,breed,age,care) values(cid,pet->>'name',pet->>'species',pet->>'breed',pet->>'age',pet->>'care') returning id into pid;
  insert into request_pets values(rid,pid);
 end loop;
 if p_document is not null then insert into documents(request_id,storage_path) values(rid,p_document); end if;
 insert into consent_events(customer_id,purpose,channel,granted,source,disclosure_version) values
 (cid,'request updates','email',(p_payload->>'operationalEmail')::boolean,'website intake','2026-12-draft-1'),
 (cid,'promotional email','email',(p_payload->>'marketingEmail')::boolean,'website intake','2026-12-draft-1'),
 (cid,'promotional SMS interest only — not send authorization','sms',(p_payload->>'marketingSms')::boolean,'website intake','2026-12-draft-1');
 insert into operational_history(request_id,action) values(rid,'Requested');
 return jsonb_build_object('id',rid,'duplicate',false);
end $$;
revoke all on function public.submit_request(jsonb,text,text) from public,anon,authenticated;
grant execute on function public.submit_request(jsonb,text,text) to service_role;
create function public.review_request(p_id uuid,p_status text) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_staff() then raise exception 'unauthorized'; end if;
 if p_status not in ('In review','Declined','Cancelled') then raise exception 'approval disabled pending capacity policy'; end if;
 update booking_requests set status=p_status where id=p_id and status in ('Requested','In review');
 if not found then raise exception 'request not found or terminal'; end if;
 insert into operational_history(request_id,actor,action) values(p_id,auth.uid(),p_status);
end $$;
revoke all on function public.review_request(uuid,text) from public,anon;
grant execute on function public.review_request(uuid,text) to authenticated;
do $$ declare t text; begin
 foreach t in array array['staff_members','households','customers','pets','booking_requests','request_pets','documents','consent_events','operational_history','tasks','integration_events','campaign_drafts'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())',t);
 end loop;
end $$;
-- No direct authenticated writes; reviewed mutations must use narrowly scoped RPCs.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('vaccinations','vaccinations',false,5242880,array['application/pdf','image/jpeg','image/png']) on conflict(id) do nothing;
-- No public or authenticated Storage policies: server authorizes each signed URL.

create table public.intake_limits(key_hash text primary key,window_start timestamptz not null,hits integer not null);
alter table public.intake_limits enable row level security;
create function public.take_rate_limit(p_key text,p_limit integer,p_seconds integer) returns boolean language plpgsql security definer set search_path=public as $$
declare n integer; begin
 if p_limit<1 or p_seconds<1 then raise exception 'invalid rate limit'; end if;
 insert into intake_limits values(p_key,now(),1) on conflict(key_hash) do update set hits=case when intake_limits.window_start<now()-make_interval(secs=>p_seconds) then 1 else intake_limits.hits+1 end,window_start=case when intake_limits.window_start<now()-make_interval(secs=>p_seconds) then now() else intake_limits.window_start end returning hits into n; return n<=p_limit;
end $$;
revoke all on function public.take_rate_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.take_rate_limit(text,integer,integer) to service_role;
-- Ledger precedes object upload. In-flight entries cannot be cleaned while finalizing intake.
create table public.upload_ledger(path text primary key,status text not null default 'uploading' check(status in ('uploading','attached','cleanup','deleted')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.upload_ledger enable row level security;
create function public.attach_upload() returns trigger language plpgsql security definer set search_path=public as $$ begin
 update upload_ledger set status='attached',updated_at=now() where path=new.storage_path and status='uploading';
 if not found then raise exception 'upload lease missing or expired'; end if;
 return new; end $$;
create trigger attach_private_upload before insert on public.documents for each row execute function public.attach_upload();
create function public.claim_orphan(p_path text,p_before timestamptz) returns boolean language plpgsql security definer set search_path=public as $$ begin
 update upload_ledger set status='cleanup',updated_at=now() where path=p_path and status in ('uploading','cleanup') and created_at<p_before and not exists(select 1 from documents where storage_path=p_path); return found;
end $$;
revoke all on function public.claim_orphan(text,timestamptz) from public,anon,authenticated;
grant execute on function public.claim_orphan(text,timestamptz) to service_role;
-- No retention periods are assumed. Policies remain disabled until explicitly configured.
create table public.retention_policies(category text primary key check(category in ('documents','requests','rate_limits')),enabled boolean not null default false,retain_days integer check(retain_days>0),approved_by uuid references public.staff_members(user_id),approved_at timestamptz,check(not enabled or (retain_days is not null and approved_by is not null and approved_at is not null)));
alter table public.retention_policies enable row level security;
create policy staff_read on public.retention_policies for select to authenticated using(public.is_staff());
insert into public.retention_policies(category) values('documents'),('requests'),('rate_limits');

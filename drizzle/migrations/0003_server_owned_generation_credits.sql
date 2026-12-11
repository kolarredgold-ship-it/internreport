alter table public.reports
  add column if not exists generation_credit_consumed boolean not null default false,
  add column if not exists generated_sections_count integer not null default 0;

create or replace function public.protect_profile_generation_counter()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then
      new.generations_used := old.generations_used;
    else
      new.generations_used := 0;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_generation_counter on public.profiles;
create trigger protect_profile_generation_counter
  before insert or update on public.profiles
  for each row execute function public.protect_profile_generation_counter();

create or replace function public.protect_report_credit_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then
      new.generation_credit_consumed := old.generation_credit_consumed;
      new.generated_sections_count := old.generated_sections_count;
      new.user_id := old.user_id;
    else
      new.generation_credit_consumed := false;
      new.generated_sections_count := 0;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_report_credit_columns on public.reports;
create trigger protect_report_credit_columns
  before insert or update on public.reports
  for each row execute function public.protect_report_credit_columns();

create or replace function public.claim_report_generation_credit(p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_report public.reports;
  v_is_admin boolean;
  v_current integer;
  v_topups integer;
  v_allowance integer;
begin
  if v_user is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required', 'generations_used', 0);
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found or v_report.user_id <> v_user then
    return jsonb_build_object('success', false, 'error', 'Report not found', 'generations_used', 0);
  end if;

  if v_report.generation_credit_consumed then
    return jsonb_build_object(
      'success', true,
      'generations_used', coalesce((select generations_used from public.profiles where user_id = v_user), 0),
      'already_claimed', true
    );
  end if;

  select exists(
    select 1 from public.user_roles where user_id = v_user and role = 'admin'
  ) into v_is_admin;

  select generations_used into v_current from public.profiles where user_id = v_user for update;
  if v_current is null then
    return jsonb_build_object('success', false, 'error', 'User profile not found', 'generations_used', 0);
  end if;

  select count(*) into v_topups
  from public.payments
  where user_id = v_user and status = 'verified' and payment_type = 'topup';

  v_allowance := 1 + (coalesce(v_topups, 0) * 3);

  if not v_is_admin and v_current >= v_allowance then
    return jsonb_build_object(
      'success', false,
      'error', 'Generation limit reached. Please top up.',
      'generations_used', v_current
    );
  end if;

  update public.profiles set generations_used = v_current + 1 where user_id = v_user;
  update public.reports set generation_credit_consumed = true where id = p_report_id;

  return jsonb_build_object('success', true, 'generations_used', v_current + 1);
end;
$$;

create or replace function public.refund_report_generation_credit(p_report_id uuid, p_user_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := coalesce(auth.uid(), p_user_id);
  v_report public.reports;
  v_current integer;
begin
  if v_user is null then
    return jsonb_build_object('success', false, 'error', 'Authentication required');
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found or v_report.user_id <> v_user then
    return jsonb_build_object('success', false, 'error', 'Report not found');
  end if;

  if not v_report.generation_credit_consumed then
    return jsonb_build_object('success', true, 'refunded', false, 'reason', 'No credit was claimed');
  end if;

  if v_report.generated_sections_count > 0 then
    return jsonb_build_object('success', true, 'refunded', false, 'reason', 'Content was delivered');
  end if;

  select generations_used into v_current from public.profiles where user_id = v_user for update;
  if v_current is null then
    return jsonb_build_object('success', false, 'error', 'User profile not found');
  end if;

  update public.profiles set generations_used = greatest(v_current - 1, 0) where user_id = v_user;
  update public.reports set generation_credit_consumed = false where id = p_report_id;

  return jsonb_build_object('success', true, 'refunded', true, 'generations_used', greatest(v_current - 1, 0));
end;
$$;

create or replace function public.record_report_delivery(p_report_id uuid, p_user_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := coalesce(auth.uid(), p_user_id);
begin
  if v_user is null then
    return;
  end if;
  update public.reports
     set generated_sections_count = generated_sections_count + 1
   where id = p_report_id and user_id = v_user;
end;
$$;

revoke execute on function public.claim_report_generation_credit(uuid) from public, anon;
revoke execute on function public.refund_report_generation_credit(uuid, uuid) from public, anon;
revoke execute on function public.record_report_delivery(uuid, uuid) from public, anon;

grant execute on function public.claim_report_generation_credit(uuid) to authenticated, service_role;
grant execute on function public.refund_report_generation_credit(uuid, uuid) to authenticated, service_role;
grant execute on function public.record_report_delivery(uuid, uuid) to authenticated, service_role;
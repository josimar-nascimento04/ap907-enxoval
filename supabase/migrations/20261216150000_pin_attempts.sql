-- Proteção contra tentativa e erro na senha de acesso (PIN).
-- Guarda só o horário das tentativas erradas; 10 erros em 15 minutos bloqueiam novas tentativas por um tempo.
create table if not exists private.pin_failures (
  id bigint generated always as identity primary key,
  at timestamptz not null default now()
);

create or replace function public.pin_locked()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select count(*) >= 10 from private.pin_failures where at > now() - interval '15 minutes';
$$;

create or replace function public.pin_register_failure()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.pin_failures where at < now() - interval '1 day';
  insert into private.pin_failures default values;
$$;

revoke all on function public.pin_locked() from public;
revoke all on function public.pin_register_failure() from public;
grant execute on function public.pin_locked() to anon, authenticated;
grant execute on function public.pin_register_failure() to anon, authenticated;

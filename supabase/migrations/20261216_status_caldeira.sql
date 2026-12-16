alter table public.caldeiras
  add column if not exists status text not null default 'em_operacao';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'caldeiras_status_check'
      and conrelid = 'public.caldeiras'::regclass
  ) then
    alter table public.caldeiras
      add constraint caldeiras_status_check
      check (status in ('em_montagem', 'em_operacao', 'fora_de_operacao'));
  end if;
end;
$$;

-- Foundation smoke test only; there are no tenant tables or RLS policies yet.
begin;
select plan(2);
select has_schema('public', 'The public schema exists');
select is(
  (select count(*)::integer from pg_tables where schemaname = 'public'),
  0,
  'Phase 0 does not create product tables'
);
select * from finish();
rollback;

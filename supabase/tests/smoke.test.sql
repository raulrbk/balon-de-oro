-- Comprueba que pgTAP funciona. Los tests reales llegan con las primeras tablas, en `identity`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

select has_schema('public', 'el esquema public existe');

select * from finish();
rollback;

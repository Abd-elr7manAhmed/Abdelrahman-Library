-- شغّل الملف ده مرة واحدة في Supabase > SQL Editor (بعد store.sql)

-- مفتاح ترخيص لكل اشتراك/شراء (بيتعمل تلقائياً، حتى للطلبات اللي اتقبلت قبل كده)
alter table public.entitlements add column if not exists license_key uuid not null default gen_random_uuid();
create unique index if not exists entitlements_license_key_idx on public.entitlements (license_key);

-- الموقع المتسلَّم بيسأل هنا كل شوية: الترخيص لسه شغّال ولا انتهى؟
-- بيرجّع حالة بس، ومفيش أي بيانات تانية بتتسرّب، والمفتاح نفسه عشوائي طويل.
create or replace function public.check_license(p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e public.entitlements; pr text; ok boolean;
begin
  begin
    select * into e from public.entitlements where license_key = p_key::uuid;
  exception when others then
    return jsonb_build_object('active', false, 'reason', 'invalid');
  end;
  if not found then return jsonb_build_object('active', false, 'reason', 'invalid'); end if;
  select name into pr from public.products where id = e.product_id;
  ok := (e.expires_at is null or e.expires_at > now());
  return jsonb_build_object(
    'active', ok,
    'reason', case when ok then 'ok' else 'expired' end,
    'plan', e.plan,
    'expires_at', e.expires_at,
    'product', pr);
end $$;
grant execute on function public.check_license(text) to anon, authenticated;

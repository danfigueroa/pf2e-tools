-- Sessão anônima (de antes do login) não é participante: não ouve o tempo real, não anuncia presença, não envia nem baixa
-- arquivo. As linhas antigas em `mesa_members` deixam de valer por aqui, sem depender de apagá-las.
create policy "só conta de verdade ouve" on realtime.messages as restrictive for select to authenticated
    using (coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) is false);
create policy "só conta de verdade anuncia" on realtime.messages as restrictive for insert to authenticated
    with check (coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) is false);
create policy "só conta de verdade participa" on public.mesa_members as restrictive for all to authenticated
    using (coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) is false);
create policy "só conta de verdade usa arquivos" on storage.objects as restrictive for all to authenticated
    using (coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) is false);

-- O cliente nunca usa estes privilégios; ficaram do padrão do projeto.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;

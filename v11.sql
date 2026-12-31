begin;
alter table pompes add column if not exists trace jsonb, add column if not exists photo text check (length(photo) < 20000),
  add column if not exists maj timestamptz not null default now();
grant insert (trace, photo), update (trace, photo) on pompes to authenticated;
create or replace function video_changee() returns trigger language plpgsql as $$
begin
  if new.nb is distinct from old.nb then new.valide_par := null; new.maj := now(); end if;
  return new;
end; $$;
create or replace function valider_pompes(p_user uuid, p_jour date) returns void
language sql security definer set search_path = public as $$
  update pompes set valide_par = auth.uid() where user_id = p_user and jour = p_jour and nb > 0 and p_user <> auth.uid() and coequipier(p_user);
$$;
create or replace function retirer_membre(p_equipe uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not createur_equipe(p_equipe, auth.uid()) or p_user = auth.uid() then raise exception 'Action non autorisée'; end if;
  delete from equipe_membres where equipe_id = p_equipe and user_id = p_user;
end; $$;
revoke execute on function retirer_membre(uuid, uuid) from public, anon;
grant execute on function retirer_membre(uuid, uuid) to authenticated;
drop policy if exists "supprimer" on messages;
create policy "supprimer" on messages for delete to authenticated using (auteur = auth.uid() and acces_espace(espace));
grant delete on messages to authenticated;

create or replace function notifier_pompes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if new.nb > 0 and (tg_op = 'INSERT' or coalesce(old.nb, 0) = 0) then
      insert into notifications (destinataire, type, titre)
      select distinct m.user_id, 'grille', (select nom from profils where id = new.user_id) || ' a fait sa série de pompes'
      from equipe_membres m join equipe_membres moi on moi.equipe_id = m.equipe_id and moi.user_id = new.user_id and moi.statut = 'accepte'
      where m.statut = 'accepte' and m.user_id <> new.user_id;
    end if;
  exception when others then raise warning '%', sqlerrm;
  end;
  return new;
end; $$;
drop trigger if exists notif_pompes on pompes;
create trigger notif_pompes after insert or update on pompes for each row execute function notifier_pompes();
commit;

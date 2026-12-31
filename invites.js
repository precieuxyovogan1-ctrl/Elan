// Invitations visibles sur l'accueil, les objectifs et le profil, actualisées toutes seules
const boiteInvites = el("div", { id: "invites" });
$("app").prepend(boiteInvites);
let signature = null;

async function lireInvitations() {
  if (!moi || document.hidden) return;
  const [a, m] = await Promise.all([
    db.from("amis").select("id,demandeur").eq("destinataire", moi.id).eq("statut", "en_attente"),
    db.from("equipe_membres").select("equipe_id,invite_par").eq("user_id", moi.id).eq("statut", "en_attente")]);
  if (a.error || m.error) return dire("Invitations illisibles : " + (a.error || m.error).message);
  const amis = a.data || [], equipes = m.data || [];
  const cle = JSON.stringify([amis, equipes]);
  if (cle === signature) return;
  const change = signature !== null;
  signature = cle;
  const ids = [...amis.map((x) => x.demandeur), ...equipes.map((x) => x.invite_par)].filter(Boolean);
  const [p, e] = await Promise.all([
    ids.length ? db.from("profils").select("id,nom").in("id", ids) : { data: [] },
    equipes.length ? db.from("equipes").select("id,nom").in("id", equipes.map((x) => x.equipe_id)) : { data: [] }]);
  const nom = (id) => p.data?.find((x) => x.id === id)?.nom || "Quelqu’un";

  // .select() permet de vérifier que la base a vraiment changé quelque chose
  const repondre = async (bouton, requete, accepte) => {
    bouton.disabled = true;
    const { data, error } = await requete.select();
    bouton.disabled = false;
    if (error) return dire("Réponse impossible : " + error.message);
    if (!data?.length) return dire("Rien n’a changé : droits manquants dans Supabase.");
    dire(accepte ? "Invitation acceptée." : "Invitation refusée.");
    signature = ""; espacesLus = 0; grillesDe = null;
    await chargerAmis(); await chargerEquipes(); await chargerGrilles(); lireInvitations();
  };
  const carte = (texte, requete) => el("div", { className: "widget invite" }, el("p", { textContent: texte }), el("div", { className: "ligne" },
    el("button", { type: "button", textContent: "Accepter", onclick: (ev) => repondre(ev.currentTarget, requete("accepte"), true) }),
    el("button", { type: "button", className: "secondaire", textContent: "Refuser", onclick: (ev) => repondre(ev.currentTarget, requete("refuse"), false) })));

  boiteInvites.replaceChildren(
    ...amis.map((x) => carte(`${nom(x.demandeur)} vous invite en duo.`, (statut) => db.from("amis").update({ statut, repondu_le: new Date().toISOString() }).eq("id", x.id))),
    ...equipes.map((x) => carte(`${nom(x.invite_par)} vous invite dans l’équipe « ${e.data?.find((t) => t.id === x.equipe_id)?.nom || "Équipe"} ».`,
      (statut) => db.from("equipe_membres").update({ statut }).eq("equipe_id", x.equipe_id).eq("user_id", moi.id))));
  if (change) { await chargerAmis(); await chargerEquipes(); espacesLus = 0; }
}
setInterval(lireInvitations, 10000);
document.addEventListener("visibilitychange", lireInvitations);
document.querySelectorAll("#bas button[data-vers]").forEach((b) => b.addEventListener("click", lireInvitations));
const premierePasse = setInterval(() => { if (moi) { clearInterval(premierePasse); lireInvitations(); } }, 500);

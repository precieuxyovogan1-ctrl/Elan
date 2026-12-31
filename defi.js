// Assistant de création d'une grille + défi pompes en équipe
const champVide = (aide) => el("input", { placeholder: aide, maxLength: 160, ariaLabel: aide });

function assistant() {
  const vision = champVide("Ma vision (ex. : être en pleine forme)");
  const objs = [...Array(8)].map((_, i) => champVide("Objectif " + (i + 1)));
  const fond = el("section", { className: "modal" });
  fond.append(el("div", { className: "modal-carte" }, el("h2", { textContent: "Nouvelle grille" }),
    el("p", { className: "mini", textContent: "1. Votre vision" }), vision,
    el("button", { type: "button", className: "secondaire", textContent: "✨ Proposer les 8 objectifs avec l’IA", onclick: async () => {
      if (!vision.value.trim()) return dire("Écrivez d’abord votre vision.");
      const r = await appelerGemini(`Méthode Harada. Vision : "${vision.value}". Donne 8 objectifs différents qui en rapprochent, 4 mots maximum chacun, en français. JSON : {"objectifs": ["..."]}`);
      r?.objectifs?.slice(0, 8).forEach((t, i) => (objs[i].value = String(t)));
    } }),
    el("p", { className: "mini", textContent: "2. Les 8 objectifs qui vous en rapprochent" }), ...objs,
    el("button", { type: "button", textContent: "3. Créer ma grille", onclick: async () => {
      const v = vision.value.trim().slice(0, 80);
      if (!v || objs.some((o) => !o.value.trim())) return dire("Remplissez la vision et les 8 objectifs.");
      await chargerGrilles();
      const cle = "perso:" + v;
      if (grilles[cle]) return dire("Cette vision existe déjà.");
      ajouterPerso(cle);
      const i = SECTEURS.findIndex((x) => x.court === cle);
      const g = nouvelleGrille(i);
      g.domaines.forEach((d, k) => (d.nom = objs[k].value.trim()));
      secteurChoisi = i; sauver(g); fond.remove(); ouvrirGrille(i);
    } }),
    el("button", { type: "button", className: "secondaire", textContent: "Annuler", onclick: () => fond.remove() })));
  document.body.append(fond);
}
$("plus").onclick = assistant;

// ---------- Défi pompes : jour N de l'année = N pompes ----------
const numeroJour = () => { const d = new Date(jour() + "T00:00:00Z"); return Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1; };

function compteurNez(cible, depart, fini) {
  let n = depart, dernier = 0;
  const debut = Date.now();
  const gros = el("button", { type: "button", className: "nez" });
  const maj = () => (gros.textContent = `${n} / ${cible}\nTouchez avec le nez`);
  gros.onpointerdown = () => {
    if (Date.now() - dernier < 1200 || n >= cible) return; // une vraie pompe prend plus d’une seconde
    dernier = Date.now(); n++; maj(); navigator.vibrate?.(60);
    if (n === cible) feter();
  };
  const fond = el("section", { className: "modal plein" }, gros, el("button", { type: "button", className: "secondaire", textContent: "Enregistrer ma série",
    onclick: () => { fond.remove(); fini(n, Math.round((Date.now() - debut) / 1000)); } }));
  maj(); document.body.append(fond);
}

async function dessinerDefi() {
  const zone = $("defi");
  if (!moi || !zone) return;
  const { data: equipes } = await db.from("equipes").select("id,nom");
  if (!equipes?.length) return zone.replaceChildren(el("div", { className: "widget" }, el("h2", { textContent: "💪 Défi pompes" }),
    el("p", { textContent: "Créez une équipe de sport et invitez vos amis." }),
    el("button", { textContent: "Créer mon équipe", onclick: () => { aller("profil"); $("panneau_equipes").open = true; } })));
  const eq = equipes.find((e) => e.id === localStorage.getItem("rise_equipe")) || equipes[0];
  const [{ data: membres }, { data: v, error }] = await Promise.all([
    db.from("equipe_membres").select("user_id").eq("equipe_id", eq.id).eq("statut", "accepte"),
    db.from("defi_equipe").select("vision").eq("equipe_id", eq.id).maybeSingle()]);
  if (error) return zone.replaceChildren(el("p", { className: "widget", textContent: "Exécutez defi.sql dans Supabase pour activer le défi." }));
  const ids = [...new Set([moi.id, ...(membres || []).map((m) => m.user_id)])];
  const [{ data: noms }, { data: series }] = await Promise.all([
    db.from("profils").select("id,nom").in("id", ids),
    db.from("pompes").select("*").in("user_id", ids).eq("jour", jour())]);
  const N = numeroJour(), parti = jour() >= "2027-01-01";
  const moiAujourdhui = series?.find((s) => s.user_id === moi.id) || { user_id: moi.id, jour: jour(), nb: 0, secondes: 0 };
  const enregistrer = async (champs) => {
    const { error } = await db.from("pompes").upsert({ ...moiAujourdhui, ...champs });
    dire(error ? "Non enregistré : " + error.message : "Série enregistrée.");
    dessinerDefi();
  };
  const video = el("input", { type: "file", accept: "video/*", capture: "user", ariaLabel: "Vidéo preuve", onchange: async () => {
    const f = video.files[0];
    if (!f || f.size > 52428800) return dire("Vidéo de 50 Mo maximum.");
    dire("Envoi en cours…");
    const chemin = `${moi.id}/${jour()}-${Date.now()}.${f.name.split(".").pop()}`;
    const up = await db.storage.from("pompes").upload(chemin, f);
    up.error ? dire(up.error.message) : enregistrer({ video: chemin });
  } });
  const lignes = ids.map((id) => {
    const s = series?.find((x) => x.user_id === id);
    const pct = Math.min(100, Math.round((100 * (s?.nb || 0)) / N));
    const barre = el("div", { className: "barre-score" }, el("i"));
    barre.style.setProperty("--w", pct + "%");
    return el("div", { className: "rang" }, el("span", { textContent: (noms?.find((p) => p.id === id)?.nom || "Membre") + (s?.nb >= N ? " 🏅" : "") }), barre,
      s?.video ? el("button", { type: "button", className: "puce", textContent: "🎥 " + s.nb, onclick: async () => {
        const { data } = await db.storage.from("pompes").createSignedUrl(s.video, 600);
        if (data) open(data.signedUrl, "_blank");
      } }) : el("span", { textContent: `${s?.nb || 0}` }));
  });
  const choix = el("select", { ariaLabel: "Équipe", onchange: () => { localStorage.setItem("rise_equipe", choix.value); dessinerDefi(); } },
    ...equipes.map((e) => el("option", { value: e.id, textContent: e.nom })));
  choix.value = eq.id;
  const vision = el("input", { value: v?.vision || "", placeholder: "Vision de l’équipe", maxLength: 160, onchange: async () => {
    const r = await db.from("defi_equipe").upsert({ equipe_id: eq.id, vision: vision.value });
    dire(r.error ? r.error.message : "Vision enregistrée.");
  } });
  zone.replaceChildren(el("div", { className: "widget" }, el("h2", { textContent: "💪 Défi pompes" }), choix, vision,
    el("p", { textContent: parti ? `Jour ${N} : ${N} pompe(s), en plusieurs séries si besoin.` : "Départ le 1er janvier 2027 : 1 pompe." }),
    ...(parti ? [el("button", { textContent: "▶ Compter mes pompes", onclick: () => compteurNez(N, moiAujourdhui.nb, (nb, s) => enregistrer({ nb, secondes: moiAujourdhui.secondes + s })) }),
      el("p", { className: "mini", textContent: "Preuve vidéo (dites votre nom et la date) :" }), video] : []),
    ...lignes, el("p", { className: "mini", textContent: "Arrêtez en cas de douleur ou de malaise. Les pompes sur les genoux sont permises." })));
}
new MutationObserver(() => { if (["defi", "aujourdhui"].includes(document.body.dataset.ecran)) dessinerDefi(); })
  .observe(document.body, { attributes: true, attributeFilter: ["data-ecran"] });
const attenteDefi = setInterval(() => { if (moi) { clearInterval(attenteDefi); dessinerDefi(); } }, 400);

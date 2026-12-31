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
      g.domaines.forEach((d, k) => { d.nom = objs[k].value.trim(); d.pompes = /pompe/i.test(d.nom); });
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

async function membresEspace() {
  const [type, a, b] = espaceG.split(":");
  if (type === "duo") return [a, b];
  if (type !== "equipe") return [moi.id];
  const { data } = await db.from("equipe_membres").select("user_id").eq("equipe_id", a).eq("statut", "accepte");
  return [...new Set([moi.id, ...(data || []).map((m) => m.user_id)])];
}

// Bloc « pompes » affiché dans l’objectif d’une vision
async function blocPompes(zone) {
  const ids = await membresEspace();
  const [{ data: noms }, { data: series, error }] = await Promise.all([
    db.from("profils").select("id,nom").in("id", ids),
    db.from("pompes").select("*").in("user_id", ids).eq("jour", jour())]);
  if (error) return zone.replaceChildren(el("p", { className: "mini", textContent: "Exécutez espaces.sql dans Supabase pour activer les pompes." }));
  const N = numeroJour(), parti = jour() >= "2027-01-01";
  const mien = series.find((s) => s.user_id === moi.id) || { user_id: moi.id, jour: jour(), nb: 0, secondes: 0 };
  const enregistrer = async (champs) => {
    const r = await db.from("pompes").upsert({ ...mien, ...champs });
    dire(r.error ? "Non enregistré : " + r.error.message : "Série enregistrée.");
    blocPompes(zone);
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
    const s = series.find((x) => x.user_id === id);
    const barre = el("div", { className: "barre-score" }, el("i"));
    barre.style.setProperty("--w", Math.min(100, (100 * (s?.nb || 0)) / N) + "%");
    return el("div", { className: "rang" }, el("span", { textContent: (noms?.find((p) => p.id === id)?.nom || "Membre") + (s?.nb >= N ? " 🏅" : "") }), barre,
      s?.video ? el("button", { type: "button", className: "puce", textContent: "🎥 " + s.nb, onclick: async () => {
        const { data } = await db.storage.from("pompes").createSignedUrl(s.video, 600);
        if (data) location.assign(data.signedUrl);
      } }) : el("span", { textContent: String(s?.nb || 0) }));
  });
  zone.replaceChildren(el("div", { className: "pompes" }, el("h3", { textContent: "💪 Défi pompes" }),
    el("p", { textContent: parti ? `Jour ${N} : ${N} pompe(s), en plusieurs séries si besoin.` : "Départ le 1er janvier 2027 : 1 pompe, puis une de plus chaque jour." }),
    ...(parti ? [el("button", { type: "button", textContent: "▶ Compter mes pompes", onclick: () => compteurNez(N, mien.nb, (nb, s) => enregistrer({ nb, secondes: mien.secondes + s })) }),
      el("p", { className: "mini", textContent: "Preuve vidéo (dites votre nom et la date) :" }), video] : []),
    ...lignes, el("p", { className: "mini", textContent: "Arrêtez en cas de douleur ou de malaise. Les pompes sur les genoux sont permises." })));
}

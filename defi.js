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

// Défi pompes : jour N = N pompes, vidéo avec code du jour, validation par l'équipe
const DEBUT = "2027-01-01";
async function blocPompes(zone) {
  const ids = await membresEspace();
  const [n, s, p] = await Promise.all([db.from("profils").select("id,nom").in("id", ids),
    db.from("pompes").select("*").in("user_id", ids).gte("jour", DEBUT), db.from("punitions").select("*").in("user_id", ids)]);
  if (s.error || p.error) return zone.replaceChildren(el("p", { className: "mini", textContent: "Exécutez pompes.sql dans Supabase." }));
  const nom = (id) => n.data?.find((x) => x.id === id)?.nom || "Membre";
  const N = numeroJour(), auj = jour(), parti = auj >= DEBUT, seul = ids.length === 1;
  const code = "RISE-" + ((N * 7919) % 900 + 100);
  const ligne = s.data.find((x) => x.user_id === moi.id && x.jour === auj);
  const mien = { user_id: moi.id, jour: auj, nb: ligne?.nb || 0, secondes: ligne?.secondes || 0, video: ligne?.video || null, excuse: ligne?.excuse || null };
  const noter = async (requete) => { const { error } = await requete; dire(error ? error.message : "Enregistré."); blocPompes(zone); };
  const enregistrer = (champs) => noter(db.from("pompes").upsert({ ...mien, ...champs }));
  const video = el("input", { type: "file", accept: "video/*", capture: "user", ariaLabel: "Vidéo preuve", onchange: async () => {
    const chemin = await envoyerFichier(video.files[0]);
    if (chemin) enregistrer({ video: chemin });
  } });
  const bouton = (texte, action, cls = "puce") => el("button", { type: "button", className: cls, textContent: texte, onclick: action });
  const equipe = ids.map((id) => {
    const series = s.data.filter((x) => x.user_id === id);
    const reussis = series.filter((x) => x.video && (seul || x.valide_par)).length;
    const couverts = series.filter((x) => x.jour < auj && (x.video || x.excuse)).length;
    const passes = parti ? Math.round((new Date(auj) - new Date(DEBUT)) / 864e5) : 0;
    const rates = Math.max(0, passes - couverts);
    const recues = p.data.filter((x) => x.user_id === id);
    const s0 = series.find((x) => x.jour === auj);
    const bloc = el("div", { className: "etape" }, el("b", { textContent: nom(id) }),
      el("p", { className: "mini", textContent: `${reussis}/365 jours réussis · ${rates} raté(s) · aujourd’hui : ${s0?.excuse ? "repos" : (s0?.nb || 0) + "/" + N}` }));
    if (s0?.video) bloc.append(bouton("🎥 Voir la vidéo", () => voirFichier(s0.video)));
    if (s0?.video && !s0.valide_par && id !== moi.id) bloc.append(bouton("✅ Valider (code et nombre vérifiés)", () => noter(db.rpc("valider_pompes", { p_user: id, p_jour: auj }))));
    if (Math.floor(rates / 3) > recues.length && id !== moi.id) {
      const choix = el("select", { ariaLabel: "Punition" }, ...["Envoyer un message d’encouragement à chaque membre", "Organiser la prochaine séance d’équipe", "Faire 20 minutes de marche et la raconter", "Préparer un conseil santé pour l’équipe"].map((t) => el("option", { textContent: t })));
      bloc.append(el("p", { textContent: "⚠️ 3 jours ratés : choisissez sa punition." }), choix,
        bouton("Donner la punition", () => noter(db.from("punitions").insert({ user_id: id, texte: choix.value })), ""));
    }
    recues.filter((x) => !x.confirme_par).forEach((x) => {
      bloc.append(el("p", { textContent: "⚖️ " + x.texte + (x.preuve ? " — fait : " + x.preuve : "") }));
      if (id === moi.id && !x.preuve) {
        const preuve = el("input", { placeholder: "Ce que j’ai fait", maxLength: 200 });
        bloc.append(preuve, bouton("J’ai fait ma punition", () => preuve.value.trim() && noter(db.from("punitions").update({ preuve: preuve.value.trim() }).eq("id", x.id))));
      } else if (id !== moi.id && x.preuve) bloc.append(bouton("Confirmer", () => noter(db.from("punitions").update({ confirme_par: moi.id }).eq("id", x.id))));
    });
    return bloc;
  });
  zone.replaceChildren(el("div", { className: "pompes" }, el("h3", { textContent: "💪 Défi pompes 2027" }),
    el("p", { textContent: parti ? `Jour ${N}/365 : ${N} pompe(s), en plusieurs séries si besoin.` : "Départ le 1er janvier : 1 pompe, puis une de plus chaque jour." }),
    ...(parti ? [el("p", { className: "code" }, "Code à dire dans la vidéo", el("strong", { textContent: code })),
      bouton("▶ Compter mes pompes", () => compteurNez(N, mien.nb, (nb, sec) => enregistrer({ nb, secondes: mien.secondes + sec })), ""),
      el("p", { className: "mini", textContent: "Vidéo : dites votre nom, la date et le code, puis montrez vos pompes." }), video,
      bouton("🤒 Malade ou blessé : repos aujourd’hui", () => enregistrer({ excuse: "repos santé" }), "secondaire")] : []),
    ...equipe));
}

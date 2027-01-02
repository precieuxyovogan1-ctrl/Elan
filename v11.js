// Compteur à la caméra : le visage qui descend assombrit l'image, puis elle s'éclaircit
async function compteurCamera(cible, depart, fini) {
  let n = depart, base = 0, bas = false, dernier = Date.now(), flux = null, boucle = 0, photo = null;
  const debut = Date.now(), temps = [];
  const video = el("video", { muted: true, playsInline: true, autoplay: true, className: "media" });
  const gros = el("button", { type: "button", className: "nez" });
  const toile = el("canvas", { width: 96, height: 72 }), x = toile.getContext("2d", { willReadFrequently: true });
  const maj = () => (gros.textContent = `${n} / ${cible}\n${flux ? "Descendez vers le téléphone" : "Touchez avec le nez"}`);
  const compter = (camera) => {
    const t = Date.now();
    if (t - dernier < 1200 || n >= cible) return;
    temps.push((t - dernier) / 1000); dernier = t; n++; maj(); navigator.vibrate?.(60);
    if (camera && !photo) photo = toile.toDataURL("image/jpeg", 0.5); // une seule petite photo témoin
    if (n === cible) feter();
  };
  const fermer = () => { clearInterval(boucle); flux?.getTracks().forEach((p) => p.stop()); fond.remove(); };
  const fond = el("section", { className: "modal plein" }, video, gros, el("button", { type: "button", className: "secondaire", textContent: "Enregistrer ma série", onclick: () => {
    fermer();
    const moyenne = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : 0;
    fini(n, Math.round((Date.now() - debut) / 1000), { mode: flux ? "caméra" : "tactile", cadence: +moyenne.toFixed(1) }, photo);
  } }), el("button", { type: "button", className: "secondaire", textContent: "Annuler", onclick: fermer }));
  document.body.append(fond);
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    if (!fond.isConnected) return flux.getTracks().forEach((p) => p.stop());
    video.srcObject = flux;
    boucle = setInterval(() => {
      if (!video.videoWidth) return;
      x.drawImage(video, 0, 0, 96, 72);
      const d = x.getImageData(0, 0, 96, 72).data;
      let lumiere = 0;
      for (let i = 0; i < d.length; i += 4) lumiere += d[i] + d[i + 1] + d[i + 2];
      base = Math.max(lumiere, base * 0.995);
      if (lumiere < base * 0.65) bas = true;
      else if (bas && lumiere > base * 0.85) { bas = false; compter(true); }
    }, 100);
  } catch { video.remove(); gros.onpointerdown = () => compter(false); }
  maj();
}

const jourPlus = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

blocPompes = async (zone) => {
  const ids = await membresEspace();
  const [n, s, p] = await Promise.all([db.from("profils").select("id,nom").in("id", ids),
    db.from("pompes").select("*").in("user_id", ids).gte("jour", DEBUT).order("jour"), db.from("punitions").select("*").in("user_id", ids)]);
  if (s.error || p.error) return zone.replaceChildren(el("p", { className: "mini", textContent: "Exécutez les scripts pompes.sql et v11.sql." }));
  const auj = jour(), parti = auj >= DEBUT, N = numeroJour(), seul = ids.length === 1;
  // arrivé après la première semaine : on commence à 10, puis +3 par jour jusqu'à rejoindre l'équipe
  const plan = (id) => {
    const premier = s.data.find((r) => r.user_id === id)?.jour || auj;
    const arrivee = premier > "2027-01-07" ? premier : DEBUT;
    return { arrivee, cible: !parti ? 1 : arrivee === DEBUT ? N : Math.min(N, 10 + 3 * jourPlus(arrivee, auj)) };
  };
  const mon = plan(moi.id);
  const ligne = s.data.find((r) => r.user_id === moi.id && r.jour === auj);
  const noter = async (requete) => { const { error } = await requete; dire(error ? error.message : "Enregistré."); blocPompes(zone); };
  const enregistrer = (champs) => noter(db.from("pompes").upsert({ user_id: moi.id, jour: auj, nb: ligne?.nb || 0, secondes: ligne?.secondes || 0, ...champs }));
  const bouton = (texte, action, cls = "puce") => el("button", { type: "button", className: cls, textContent: texte, onclick: action });
  const membres = ids.map((id) => {
    const series = s.data.filter((r) => r.user_id === id), du = series.find((r) => r.jour === auj), { arrivee, cible } = plan(id);
    const reussis = series.filter((r) => r.nb > 0 && (seul || r.valide_par)).length;
    const passes = parti ? Math.max(0, jourPlus(arrivee, auj)) : 0;
    const rates = Math.max(0, passes - series.filter((r) => r.jour < auj && (r.nb > 0 || r.excuse)).length);
    const bloc = el("div", { className: "etape" }, el("b", { textContent: n.data?.find((m) => m.id === id)?.nom || "Membre" }),
      el("p", { className: "mini", textContent: `Aujourd’hui ${du?.excuse ? "repos" : `${du?.nb || 0}/${cible}`} · ${reussis} jour(s) validé(s) · ${rates} raté(s)` }));
    if (du?.nb) bloc.append(el("p", { className: "mini", textContent: `Preuve à ${new Date(du.maj).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · ${du.trace?.mode || ""} · ${du.secondes} s · une pompe toutes les ${du.trace?.cadence || "?"} s${du.trace?.confiance ? " · confiance " + du.trace.confiance + " %" : ""}${du.valide_par ? " · ✅ validée" : ""}` }));
    if (du?.photo) bloc.append(el("img", { className: "temoin", src: du.photo, alt: "Photo témoin" }));
    if (du?.nb && !du.valide_par && id !== moi.id) bloc.append(bouton("✅ Valider", () => noter(db.rpc("valider_pompes", { p_user: id, p_jour: auj }))));
    const recues = p.data.filter((r) => r.user_id === id);
    if (Math.floor(rates / 3) > recues.length && id !== moi.id) bloc.append(bouton("⚠️ 3 ratés : punition (animer la prochaine séance)", () => noter(db.from("punitions").insert({ user_id: id, texte: "Animer la prochaine séance d’équipe" }))));
    recues.filter((r) => !r.confirme_par).forEach((r) => {
      bloc.append(el("p", { textContent: "⚖️ " + r.texte + (r.preuve ? " : " + r.preuve : "") }));
      if (id === moi.id && !r.preuve) bloc.append(bouton("J’ai fait ma punition", () => noter(db.from("punitions").update({ preuve: "Fait le " + auj }).eq("id", r.id))));
      if (id !== moi.id && r.preuve) bloc.append(bouton("Confirmer", () => noter(db.from("punitions").update({ confirme_par: moi.id }).eq("id", r.id))));
    });
    return bloc;
  });
  const anneau = el("div", { className: "anneau-grand" }, el("span", { textContent: `${ligne?.nb || 0}/${mon.cible}` }));
  anneau.style.setProperty("--p", Math.min(100, (100 * (ligne?.nb || 0)) / mon.cible) + "%");
  const total = s.data.filter((r) => r.user_id === moi.id).reduce((t, r) => t + r.nb, 0);
  zone.replaceChildren(el("div", { className: "pompes" }, el("h3", { textContent: "💪 Défi pompes 2027" }),
    el("div", { className: "tete" }, anneau, el("div", {}, el("b", { textContent: `${total} pompes en 2027` }),
      el("p", { className: "mini", textContent: !parti ? "Départ le 1er janvier : 1 pompe." : mon.cible < N ? `Rattrapage progressif : l’équipe est à ${N}.` : `Jour ${N} : en plusieurs séries si besoin.` }))),
    ...(parti ? [bouton("▶ Compter avec la caméra", () => compteurCamera(mon.cible, ligne?.nb || 0, (nb, sec, trace, photo) => enregistrer({ nb, secondes: (ligne?.secondes || 0) + sec, trace, ...(photo ? { photo } : {}) })), ""),
      el("p", { className: "mini", textContent: "Posez le téléphone au sol sous votre visage, dans une pièce éclairée." }),
      bouton("🤒 Malade ou blessé : repos", () => enregistrer({ excuse: "repos santé" }), "secondaire")] : []),
    ...membres));
};

// Retirer un membre (créateur de l'équipe)
const membresAncien = dessinerMembres;
dessinerMembres = async () => {
  await membresAncien();
  const [type, equipe] = espaceG.split(":");
  if (type !== "equipe") return;
  const { data: e } = await db.from("equipes").select("createur").eq("id", equipe).maybeSingle();
  if (e?.createur !== moi.id) return;
  const { data: m } = await db.from("equipe_membres").select("user_id").eq("equipe_id", equipe).neq("user_id", moi.id);
  if (!m?.length) return;
  const { data: noms } = await db.from("profils").select("id,nom").in("id", m.map((r) => r.user_id));
  $("membres").firstChild?.append(...m.map((r) => el("button", { type: "button", className: "secondaire", textContent: "Retirer " + (noms?.find((p) => p.id === r.user_id)?.nom || "ce membre"), onclick: async () => {
    if (!confirm("Retirer ce membre de l’équipe ?")) return;
    const { error } = await db.rpc("retirer_membre", { p_equipe: equipe, p_user: r.user_id });
    dire(error ? error.message : "Membre retiré.");
    dessinerMembres();
  } })));
};

// Messagerie : toucher son propre message pour le supprimer
document.addEventListener("click", async (ev) => {
  const bulle = ev.target.closest(".bulle.mienne");
  if (!bulle?.dataset.id || !confirm("Supprimer ce message ?")) return;
  const { error } = await db.from("messages").delete().eq("id", bulle.dataset.id);
  if (error) return dire(error.message);
  bulle.remove();
});

// Mises à jour automatiques
if (navigator.serviceWorker) {
  const deja = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!deja) return;
    setTimeout(() => location.reload(), 1200);
  });
  document.addEventListener("visibilitychange", async () => { if (!document.hidden) (await navigator.serviceWorker.getRegistration())?.update(); });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Vision → objectifs (4 au moins) → sous-objectifs (2 au moins) avec preuves, paliers, notes, IA et épargne
const GENRES_PREUVE = { note: "📝 Note", description: "🗒️ Description", lien: "🔗 Lien", livre: "📚 Livre", chiffre: "🔢 Chiffre", photo: "📷 Photo" };
const SUGGESTIONS = [[/lect|livre|culture|histoire/i, ["livre", "note", "description"]], [/sport|corps|gainage|course|jambe|force/i, ["chiffre", "photo", "note"]],
  [/épargne|budget|finance|vente|argent/i, ["chiffre", "photo", "description"]], [/code|program|web|informatique|données/i, ["lien", "photo", "note"]]];
const ouvertes = new Set();
const sousDe = (d) => d.actions || (d.actions = []);
const avance = (d) => (sousDe(d).length ? Math.round((100 * sousDe(d).filter((a) => a.ok).length) / sousDe(d).length) : 0);
const barreDe = (pct) => { const b = el("div", { className: "barre-score" }, el("i")); b.style.setProperty("--w", pct + "%"); return b; };
const petit = (texte, action, cls = "puce") => el("button", { type: "button", className: cls, textContent: texte, onclick: action });
const paliers = (pct) => el("div", { className: "paliers" }, ...[25, 50, 75, 100].map((p) => el("span", { className: pct >= p ? "atteint" : "", textContent: p + " %" })));

// ---------- Cotisation hebdomadaire ----------
const montantSemaine = (mode, n) => Math.round(mode === "compose" ? 200 * 1.125 ** (n - 1) : 200 + 25 * (n - 1));
const totalSemaines = (mode, n) => [...Array(n)].reduce((t, _, i) => t + montantSemaine(mode, i + 1), 0);
const semaineDe = (debut) => Math.max(1, Math.floor((Date.parse(jour()) - Date.parse(debut)) / 6048e5) + 1);
const fcfa = (n) => n.toLocaleString("fr-FR") + " F";

function blocEpargne(g, d) {
  const e = d.epargne, n = semaineDe(e.debut), payes = e.payes?.[moi.id] || {};
  const mode = el("select", { ariaLabel: "Calcul", onchange: () => { e.mode = mode.value; sauver(g); } },
    el("option", { value: "fixe", textContent: "+ 25 F par semaine (12,5 % de 200 F)" }), el("option", { value: "compose", textContent: "+ 12,5 % sur la semaine précédente" }));
  mode.value = e.mode;
  const retard = [...Array(Math.min(n, 52))].map((_, i) => i + 1).filter((s) => !payes[s]);
  const verse = Object.values(payes).reduce((a, b) => a + b, 0);
  return el("div", { className: "pompes" }, el("h3", { textContent: "💰 Cotisation hebdomadaire" }), mode,
    el("p", { textContent: `Semaine ${n} : ${fcfa(montantSemaine(e.mode, n))} · versé : ${fcfa(verse)}` }),
    el("p", { className: "mini", textContent: `Semaine 52 : ${fcfa(montantSemaine(e.mode, 52))} · total sur 52 semaines : ${fcfa(totalSemaines(e.mode, 52))}` }),
    barreDe(Math.min(100, (100 * verse) / totalSemaines(e.mode, 52))),
    ...retard.slice(0, 4).map((s) => petit(`J’ai mis de côté la semaine ${s} : ${fcfa(montantSemaine(e.mode, s))}`, () => {
      ((e.payes ||= {})[moi.id] ||= {})[s] = montantSemaine(e.mode, s); sauver(g); feter();
    }, "")));
}

// ---------- Sous-objectif ----------
function carteSous(g, d, a, i) {
  const cle = `${secteurChoisi}/${domaineOuvert}/${i}`, ouvert = ouvertes.has(cle);
  const etat = a.ok ? "✓ Terminé" : a.debut ? "En cours" : "À démarrer";
  const tete = petit("", () => { ouvert ? ouvertes.delete(cle) : ouvertes.add(cle); dessinerGrille(); }, "sous-tete");
  tete.append(el("b", { textContent: a.t }), el("small", { textContent: `${etat} · ${a.preuves?.length || 0} preuve(s)` }));
  const bloc = el("div", { className: "sous" + (a.ok ? " fait" : a.debut ? " encours" : "") }, tete);
  if (!ouvert) return bloc;
  const titre = el("input", { value: a.t, maxLength: 160, ariaLabel: "Sous-objectif", onchange: () => { a.t = titre.value.trim() || a.t; sauver(g); } });
  const conseils = SUGGESTIONS.find(([r]) => r.test(d.nom + " " + a.t))?.[1] || ["note", "description", "lien"];
  const genre = el("select", { ariaLabel: "Type de preuve" }, ...[...new Set([...conseils, ...Object.keys(GENRES_PREUVE)])].map((k) =>
    el("option", { value: k, textContent: GENRES_PREUVE[k] + (conseils.includes(k) ? " (conseillé)" : "") })));
  const texte = el("textarea", { placeholder: "Votre preuve : note, lien, titre du livre, résultat…", maxLength: 500 });
  const photo = el("input", { type: "file", accept: "image/*", ariaLabel: "Photo", hidden: true });
  genre.onchange = () => (photo.hidden = genre.value !== "photo");
  genre.onchange();
  const notes = el("textarea", { value: a.notes || "", placeholder: "Mes notes", maxLength: 1500, onchange: () => { a.notes = notes.value; sauver(g); } });
  const aide = el("div", { className: "reponse", textContent: a.aide || "" });
  bloc.append(titre,
    petit("✨ Détails et idées de preuves (IA)", async (ev) => {
      ev.currentTarget.disabled = true; aide.textContent = "L’IA réfléchit…";
      const r = await appelerGemini(`Vision : "${g.objectif}". Objectif : "${d.nom}". Sous-objectif : "${a.t}". En français simple, explique en 60 mots comment l'atteindre puis propose 3 preuves adaptées au sujet. N'invente ni titre de livre ni lien. JSON : {"detail": "...", "preuves": ["..."]}`);
      if (r?.detail) { a.aide = r.detail + "\nPreuves possibles : " + [].concat(r.preuves || []).join(" · "); sauver(g); }
      else aide.textContent = "IA indisponible. Preuves conseillées : " + conseils.map((k) => GENRES_PREUVE[k]).join(", ");
    }, "secondaire"), aide,
    ...(a.preuves || []).map((p) => el("div", { className: "amis-ligne" }, el("span", { className: "mini", textContent: `${GENRES_PREUVE[p.type]} · ${dateFr(p.date)} · ${p.type === "photo" ? "" : p.texte}` }),
      p.type === "photo" ? petit("Voir", () => voirFichier(p.texte)) : "")));
  if (!a.debut) bloc.append(petit("▶ Démarrer", () => { a.debut = jour(); sauver(g); }, ""));
  else bloc.append(genre, photo, texte, petit("Ajouter la preuve", async () => {
    let t = texte.value.trim();
    if (genre.value === "photo") t = await envoyerFichier(photo.files[0]);
    else if (genre.value === "lien" && !/^https:\/\/\S+\.\S+/.test(t)) return dire("Le lien doit commencer par https://");
    if (!t) return dire("Écrivez ou ajoutez votre preuve.");
    (a.preuves ||= []).push({ type: genre.value, texte: t, date: jour(), par: moi.id }); sauver(g);
  }, ""), petit(a.ok ? "Rouvrir" : "Terminer", () => {
    if (!a.ok && !a.preuves?.length) return dire("Ajoutez au moins une preuve.");
    a.ok = !a.ok; if (a.ok) feter(); sauver(g);
  }, "secondaire"));
  bloc.append(notes);
  return bloc;
}

function panneauObjectif(g, d) {
  const nom = el("input", { value: d.nom, ariaLabel: "Objectif", maxLength: 80, onchange: () => { d.nom = nom.value.trim() || d.nom; sauver(g); } });
  const box = el("div", { className: "bloc" }, el("p", { className: "mini", textContent: "Objectif de cette vision" }), nom);
  if (estPompes(d)) {
    const zone = el("div"); box.append(zone); blocPompes(zone);
    return box;
  }
  const pct = avance(d);
  box.append(el("div", { className: "tl-resume" }, el("h3", { textContent: "Progrès" }), el("b", { textContent: pct + " %" })), barreDe(pct), paliers(pct));
  if (d.epargne) box.append(blocEpargne(g, d));
  else if (/épargne|cotis/i.test(d.nom + " " + g.objectif)) box.append(petit("💰 Démarrer la cotisation hebdomadaire", () => { d.epargne = { mode: "fixe", debut: jour(), payes: {} }; sauver(g); }, ""));
  box.append(el("h3", { textContent: "Sous-objectifs" }), ...sousDe(d).map((a, i) => carteSous(g, d, a, i)),
    petit("+ Ajouter un sous-objectif", () => { sousDe(d).push({ t: "Nouveau sous-objectif", ok: false }); sauver(g); }, "secondaire"));
  return box;
}

const grilleAvant = dessinerGrille;
dessinerGrille = () => {
  grilleAvant();
  const s = SECTEURS[secteurChoisi], g = grilles[s.court] || nouvelleGrille(secteurChoisi);
  const d = g.domaines[domaineOuvert];
  if (!d || !$("harada").lastChild) return;
  $("harada").querySelectorAll(".case-h:not(.centre-h)").forEach((c, i) => {
    const x = g.domaines[i], pct = estPompes(x) ? null : avance(x);
    c.querySelector("small").textContent = pct === null ? "💪 défi" : pct + " %";
    c.style.setProperty("--p", (pct || 0) + "%");
  });
  const grille = $("harada").querySelector(".grille-h");
  grille.after(petit("+ Ajouter un objectif à cette vision", () => {
    g.domaines.push({ nom: "Nouvel objectif", actions: [{ t: "Premier pas", ok: false }, { t: "Deuxième pas", ok: false }] });
    domaineOuvert = g.domaines.length - 1; sauver(g);
  }, "secondaire"));
  $("harada").lastChild.replaceWith(panneauObjectif(g, d));
};

// ---------- Nouvelle vision : au moins 4 objectifs et 2 sous-objectifs ----------
assistant = () => {
  const vision = el("input", { placeholder: "Ma vision", maxLength: 80 });
  const zone = el("div"), lignes = [];
  const ajouter = () => {
    const nom = el("input", { placeholder: "Objectif " + (lignes.length + 1), maxLength: 80 });
    const sous = el("textarea", { placeholder: "Sous-objectifs : un par ligne (2 au moins)", maxLength: 1500 });
    lignes.push({ nom, sous }); zone.append(el("div", { className: "sous" }, nom, sous));
  };
  for (let i = 0; i < 4; i++) ajouter();
  const fond = el("section", { className: "modal" });
  fond.append(el("div", { className: "modal-carte" }, el("h2", { textContent: "Nouvelle vision" }), vision,
    petit("✨ Proposer avec l’IA", async () => {
      if (!vision.value.trim()) return dire("Écrivez d’abord la vision.");
      dire("L’IA réfléchit…");
      const r = await appelerGemini(`Vision : "${vision.value}". Propose ${lignes.length} objectifs avec 3 sous-objectifs concrets chacun, en français simple. JSON : {"objectifs": [{"nom": "...", "sous": ["..."]}]}`);
      r?.objectifs?.slice(0, lignes.length).forEach((o, i) => { lignes[i].nom.value = o.nom || ""; lignes[i].sous.value = [].concat(o.sous || []).join("\n"); });
    }, "secondaire"), zone, petit("+ Un objectif de plus", ajouter, "secondaire"),
    petit("Créer ma vision", async () => {
      const v = vision.value.trim();
      const domaines = lignes.filter((l) => l.nom.value.trim()).map((l) => ({ nom: l.nom.value.trim(), pompes: /pompe/i.test(l.nom.value),
        actions: l.sous.value.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => ({ t: t.slice(0, 160), ok: false })) }));
      if (!v || domaines.length < 4 || domaines.some((d) => !d.pompes && d.actions.length < 2)) return dire("Il faut une vision, 4 objectifs et 2 sous-objectifs chacun.");
      await chargerGrilles();
      const cle = "perso:" + v;
      if (grilles[cle]) return dire("Cette vision existe déjà.");
      ajouterPerso(cle);
      secteurChoisi = SECTEURS.findIndex((x) => x.court === cle);
      await sauver({ objectif: v, domaines }); fond.remove(); ouvrirGrille(secteurChoisi);
    }, ""), petit("Annuler", () => fond.remove(), "secondaire")));
  document.body.append(fond);
};
$("plus").onclick = () => assistant();

// ---------- Accueil : sous-objectifs démarrés ----------
const blocEnCours = el("div", { id: "encours" });
$("mes_grilles").before(blocEnCours);
const tousDemarres = () => SECTEURS.flatMap((s, i) => (grilles[s.court]?.domaines || []).flatMap((d, k) =>
  sousDe(d).map((a, j) => ({ i, k, j, d, a, g: grilles[s.court] })).filter((x) => x.a.debut && !x.a.ok)));
const listeSansAccueil = dessinerListe;
dessinerListe = () => {
  listeSansAccueil();
  const l = tousDemarres();
  blocEnCours.replaceChildren(el("div", { className: "widget" }, el("h3", { textContent: `Mes sous-objectifs en cours (${l.length})` }),
    ...(l.length ? l.map((x) => { const b = petit("", () => { ouvertes.add(`${x.i}/${x.k}/${x.j}`); ouvrirGrille(x.i); domaineOuvert = x.k; dessinerGrille(); }, "sous-tete");
      b.append(el("b", { textContent: x.a.t }), el("small", { textContent: `${x.d.nom} · ${x.g.objectif}` })); return el("div", { className: "sous encours" }, b); })
      : [el("p", { className: "mini", textContent: "Ouvrez une vision, choisissez un objectif, puis démarrez un sous-objectif." })])));
};

// ---------- Libellés « Visions » ----------
TITRES.objectifs = "Visions"; majTitre();
document.querySelector('#bas [data-vers="objectifs"] span').textContent = "Visions";
raccourcis.firstChild.textContent = "Mes visions";

// ---------- Rappels (application ouverte) ----------
async function rappels() {
  if (!moi) return;
  const messages = [];
  const epargnes = Object.values(grilles).flatMap((g) => g.domaines).filter((d) => d.epargne && !d.epargne.payes?.[moi.id]?.[semaineDe(d.epargne.debut)]);
  epargnes.forEach((d) => messages.push(`Cotisation de la semaine : ${fcfa(montantSemaine(d.epargne.mode, semaineDe(d.epargne.debut)))}`));
  const n = tousDemarres().length;
  if (n) messages.push(`${n} sous-objectif(s) en cours à faire avancer`);
  let vu = ""; try { vu = localStorage.getItem("rise_rappel"); } catch (e) {}
  if (!messages.length || vu === jour()) return;
  try { localStorage.setItem("rise_rappel", jour()); } catch (e) {}
  dire("🔔 " + messages[0]);
  if (window.Notification?.permission === "granted") {
    const sw = await navigator.serviceWorker?.getRegistration();
    messages.forEach((m) => sw?.showNotification("Rise", { body: m, icon: "icon-192.png" }));
  }
}
setTimeout(rappels, 5000);
setInterval(rappels, 36e5);

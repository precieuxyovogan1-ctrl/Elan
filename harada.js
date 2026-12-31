// Grille japonaise (méthode Harada) : 1 objectif, 8 domaines, 8 actions par domaine
const DOMAINES = [
 "Vision,Écoute,Communication,Décision,Délégation,Motivation,Conflits,Exemplarité",
 "Problème client,Offre,Marché,Vente,Finances,Marketing,Organisation,Cadre légal",
 "Utilisateurs,Vision produit,Priorités,Feuille de route,Prototype,Tests,Données,Lancement",
 "Cible,Message,Réseaux sociaux,Publicité,Référencement,E-mail,Vente,Mesure",
 "Oral,Écrit,Écoute,Storytelling,Persuasion,Négociation,Présence en ligne,Retours",
 "Confiance,Écoute,Empathie,Posture,Voix,Émotions,Respect,Conversation",
 "Tenues,Couleurs,Hygiène,Posture,Budget vêtements,Entretien,Image en ligne,Confiance",
 "Algorithmique,Programmation,Bases de données,Web,Réseaux,Sécurité,MERISE,Gestion d’entreprise",
 "Budget,Épargne,Dettes,Comptabilité,Investissement,Revenus,Fiscalité,Risques",
 "Objectifs,Planning,Priorités,Concentration,Habitudes,Outils,Rangement,Bilan",
 "Force,Endurance,Souplesse,Alimentation,Sommeil,Hydratation,Régularité,Récupération",
 "Sommeil,Stress,Routine,Gratitude,Écrans,Entourage,Demander de l’aide,Repos",
 "Vocabulaire,Grammaire,Écoute,Oral,Lecture,Écriture,Culture,Usage professionnel",
 "Habitude,Histoire,Sciences,Économie,Littérature,Actualité,Notes,Partage",
 "Observation,Idées,Écriture,Storytelling,Style,Relecture,Publication,Inspiration",
 "Photo,Vidéo,Lumière,Son,Montage,Scénario,Publication,Audience",
 "Cuisine,Ménage,Réparations,Couture,Premiers secours,Mobilité,Numérique,Démarches",
 "Famille,Amis,Mentors,Rencontres,Entraide,Contacts,Communauté,Réseau professionnel",
 "Dessin,Musique,Danse,Théâtre,Artisanat,Culture artistique,Exposition,Vente d’œuvres",
 "Logement,Budget,Repas,Santé,Transport,Documents,Organisation,Sécurité",
].map((d) => d.split(","));
const MODELES_ACTIONS = ["Apprendre les bases", "Observer un modèle", "M’exercer 15 minutes", "Relever un défi de 7 jours",
  "Réaliser un petit projet", "Terrain : demander un retour", "Contenu : partager ce que j’apprends", "Revenu : trouver une utilité payante"];

const grilles = {};
let espaceG = "moi", listeEspaces = [], grillesDe = null, secteurChoisi = 0, domaineOuvert = 0;

const NB_SECTEURS = SECTEURS.length;
const nom = (x) => x.label || x.court;
function ajouterPerso(cle) {
  if (SECTEURS.some((x) => x.court === cle)) return;
  const titre = cle.slice(6);
  SECTEURS.push({ court: cle, label: titre, icone: "⭐", titre, perso: true });
  DOMAINES.push("Apprendre,Pratiquer,Projet,Terrain,Contenu,Revenu,Réseau,Discipline".split(","));
}
function ouvrirGrille(i) { secteurChoisi = i; domaineOuvert = 0; aller("grille"); dessinerGrille(); }
async function nouvelObjectif() {
  const titre = (prompt("Votre nouvel objectif :") || "").trim().slice(0, 80);
  if (!titre) return;
  await chargerGrilles();
  const cle = "perso:" + titre;
  ajouterPerso(cle);
  ouvrirGrille(SECTEURS.findIndex((x) => x.court === cle));
  if (!grilles[cle]) sauver(nouvelleGrille(secteurChoisi));
}
function dessinerListe() {
  const tout = voirModeles && !partage() && document.body.dataset.ecran === "objectifs";
  const ordre = SECTEURS.map((x, i) => i).sort((a, b) => !!grilles[SECTEURS[b].court] - !!grilles[SECTEURS[a].court]);
  const cartes = ordre.map((i) => {
    const x = SECTEURS[i];
    if (!grilles[x.court] && !tout) return null;
    const g = grilles[x.court] || nouvelleGrille(i);
    const total = g.domaines.reduce((n, d) => n + d.actions.length, 0);
    const pct = Math.round((100 * g.domaines.reduce((n, d) => n + faits(d), 0)) / total);
    const anneau = el("div", { className: "anneau" }, el("span", { textContent: pct + "%" }));
    anneau.style.setProperty("--p", pct + "%");
    return el("div", { className: "bloc carte-g", tabIndex: 0, onclick: () => ouvrirGrille(i) },
      el("div", { className: "tete" }, anneau, el("div", {}, el("h3", { textContent: g.objectif }), el("p", { className: "mini", textContent: x.icone + " " + nom(x) }))));
  }).filter(Boolean);
  $("mes_grilles").replaceChildren(el("div", { className: "titre-section" }, el("h2", { textContent: tout ? "Mes visions" : "Mes visions en cours" })),
    el("div", { className: "liste-g" }, ...(cartes.length ? cartes : [el("p", { className: "vide", textContent: "Aucune vision pour le moment. Touchez + pour créer la première." })])),
    partage() ? (espaceG.startsWith("equipe:") ? el("button", { type: "button", textContent: "💪 Vision pompes de l’équipe", onclick: () => visionPompes() }) : "")
      : el("button", { type: "button", className: "secondaire", textContent: voirModeles ? "Masquer les secteurs" : "📚 Voir les 20 secteurs", onclick: () => { voirModeles = !voirModeles; dessinerListe(); } }),
    el("button", { type: "button", className: "secondaire", textContent: "👥 Objectif duo ou équipe (avec validation)", onclick: () => ($("creer").hidden = false) }));
}
const nouvelleGrille = (i) => ({ objectif: SECTEURS[i].titre,
  domaines: DOMAINES[i].map((nom) => ({ nom, actions: MODELES_ACTIONS.map((t) => ({ t, ok: false })) })) });
const faits = (d) => d.actions.filter((a) => a.ok).length;

const partage = () => espaceG !== "moi";
let demande = 0, espacesLus = 0, voirModeles = false;
const table = () => db.from(partage() ? "grilles_partagees" : "grilles");

async function chargerEspaces() {
  const [{ data: eq }, { data: am }] = await Promise.all([db.from("equipes").select("id,nom"),
    db.from("amis").select("demandeur,destinataire").eq("statut", "accepte")]);
  const ids = (am || []).map((a) => (a.demandeur === moi.id ? a.destinataire : a.demandeur));
  const { data: noms } = ids.length ? await db.from("profils").select("id,nom").in("id", ids) : { data: [] };
  listeEspaces = [{ cle: "moi", nom: "Moi", type: "Mon espace" },
    ...ids.map((id) => ({ cle: "duo:" + [moi.id, id].sort().join(":"), nom: noms?.find((p) => p.id === id)?.nom || "Ami", type: "Duo" })),
    ...(eq || []).map((e) => ({ cle: "equipe:" + e.id, nom: e.nom, type: "Équipe" }))];
}

function dessinerEspaces() {
  $("espaces_g").replaceChildren(...listeEspaces.map((e) => el("button", { type: "button",
    className: "espace" + (e.cle === espaceG ? " actif" : ""), onclick: (ev) => { $("espaces_g").querySelector(".actif")?.classList.remove("actif"); ev.currentTarget.classList.add("actif"); espaceG = e.cle; grillesDe = null; chargerGrilles(); } },
    el("span", { className: "avatar " + e.cle.split(":")[0], textContent: e.nom[0].toUpperCase() }),
    el("b", { textContent: e.nom }), el("small", { textContent: e.type }))),
    el("button", { type: "button", className: "espace", onclick: () => aller("profil") },
      el("span", { className: "avatar", textContent: "+" }), el("b", { textContent: "Inviter" }), el("small", { textContent: "Ami, équipe" })));
}

async function dessinerMembres() {
  const zone = $("membres");
  const [type, equipe] = espaceG.split(":");
  if (type !== "equipe") return zone.replaceChildren();
  const { data: m } = await db.from("equipe_membres").select("user_id,statut").eq("equipe_id", equipe);
  const ids = (m || []).map((x) => x.user_id);
  const { data: noms } = ids.length ? await db.from("profils").select("id,nom").in("id", ids) : { data: [] };
  const email = el("input", { type: "email", placeholder: "E-mail du nouveau membre", maxLength: 254 });
  zone.replaceChildren(el("div", { className: "widget" }, el("h3", { textContent: "Membres de l’équipe" }),
    ...(m || []).map((x) => el("p", { className: "mini", textContent: (noms?.find((p) => p.id === x.user_id)?.nom || "Membre") + (x.statut === "accepte" ? " ✓" : " (" + x.statut.replace("_", " ") + ")") })),
    email, el("button", { type: "button", textContent: "➕ Ajouter à l’équipe", onclick: async () => {
      const adresse = email.value.trim().toLowerCase();
      if (!adresse) return dire("Écrivez son e-mail.");
      const { error } = await db.rpc("inviter_dans_equipe", { p_equipe: equipe, p_email: adresse });
      if (error) return dire("Invitation impossible : " + error.message);
      dire("Invitation envoyée. La personne doit l’accepter dans son Profil.");
      dessinerMembres();
    } })));
}

async function chargerGrilles() {
  if (!moi) return;
  const tour = ++demande;
  const cle = moi.id + espaceG;
  if (grillesDe === cle) { dessinerEspaces(); dessinerListe(); if (document.body.dataset.ecran === "grille") dessinerGrille(); }
  if (Date.now() - espacesLus > 30000) { await chargerEspaces(); espacesLus = Date.now(); }
  // un espace partagé est toujours relu, pour voir le travail des autres
  if (grillesDe !== cle || partage()) {
    const requete = table().select("secteur,cases");
    const { data, error } = await (partage() ? requete.eq("espace", espaceG) : requete.eq("user_id", moi.id));
    if (tour !== demande) return; // un autre espace a été choisi entre-temps
    Object.keys(grilles).forEach((k) => delete grilles[k]);
    if (error) dire("Grilles non chargées : exécutez les scripts SQL dans Supabase.");
    if (grillesDe !== cle) { SECTEURS.splice(NB_SECTEURS); DOMAINES.splice(NB_SECTEURS); secteurChoisi = 0; domaineOuvert = 0; }
    (data || []).forEach((l) => { grilles[l.secteur] = l.cases; if (l.secteur.startsWith("perso:")) ajouterPerso(l.secteur); });
    grillesDe = error ? null : cle;
  }
  dessinerEspaces();
  dessinerMembres();
  dessinerGrille();
  dessinerListe();
}

async function sauver(g) {
  const secteur = SECTEURS[secteurChoisi].court;
  grilles[secteur] = g;
  dessinerGrille();
  dessinerListe();
  const { error } = await table().upsert(partage() ? { espace: espaceG, secteur, cases: g } : { user_id: moi.id, secteur, cases: g });
  if (error) dire("Non enregistré : " + error.message);
}

function dessinerGrille() {
  const s = SECTEURS[secteurChoisi];
  const g = grilles[s.court] || nouvelleGrille(secteurChoisi);
  const choix = el("div", { className: "filtres sect-puces" }, ...SECTEURS.map((x, i) => !grilles[x.court] && i !== secteurChoisi ? "" : el("button", { type: "button",
    className: "puce" + (i === secteurChoisi ? " active" : ""), textContent: `${x.icone} ${nom(x)}${grilles[x.court] ? " ✓" : ""}`,
    onclick: () => { secteurChoisi = i; domaineOuvert = 0; dessinerGrille(); } })));
  const total = g.domaines.reduce((n, d) => n + d.actions.length, 0);
  const fait = g.domaines.reduce((n, d) => n + faits(d), 0);

  const cases = g.domaines.map((d, i) => el("button", { type: "button", className: "case-h" + (i === domaineOuvert ? " actif" : ""),
    onclick: () => { domaineOuvert = i; dessinerGrille(); } },
    el("span", { textContent: d.nom }), el("small", { textContent: `${faits(d)}/${d.actions.length}` })));
  cases.splice(4, 0, el("div", { className: "case-h centre-h" }, el("span", { textContent: s.icone + " " + nom(s) }), el("small", { textContent: `${fait}/${total}` })));

  const d = g.domaines[domaineOuvert];
  const champ = (valeur, aide, ecrire) => el("input", { value: valeur, ariaLabel: aide, maxLength: 160,
    onchange: (e) => { ecrire(e.target.value.trim() || valeur); sauver(g); } });

  const retirer = s.perso ? el("button", { type: "button", className: "secondaire", textContent: "Supprimer cette grille", onclick: async () => {
    if (!confirm("Supprimer définitivement cette grille ?")) return;
    const { error } = await table().delete().eq(partage() ? "espace" : "user_id", partage() ? espaceG : moi.id).eq("secteur", s.court);
    if (error) return dire("Suppression impossible : " + error.message);
    grillesDe = null; aller("objectifs");
  } }) : "";
  const zonePompes = el("div");
  if (d.pompes) blocPompes(zonePompes);
  else zonePompes.append(el("button", { type: "button", className: "secondaire", textContent: "💪 Ajouter le défi pompes à cet objectif", onclick: () => { d.pompes = true; sauver(g); } }));
  $("harada").replaceChildren(el("div", { className: "bloc" },
    el("h2", { textContent: "Ma grille japonaise" }), choix, el("button", { type: "button", textContent: "+ Nouvel objectif", onclick: () => assistant() }), retirer,
    el("p", { className: "mini", textContent: "Ma vision" }), champ(g.objectif, "Ma vision", (v) => (g.objectif = v)),
    el("div", { className: "grille-h" }, ...cases)),
  el("div", { className: "bloc" },
    el("p", { className: "mini", textContent: "Objectif (modifiable)" }), champ(d.nom, "Nom de l’objectif", (v) => (d.nom = v)), zonePompes,
    d.debut ? el("p", { className: "mini", textContent: `Suivi démarré le ${d.debut} · ${faits(d)}/${d.actions.length} étapes, ${d.actions.filter((a) => a.ok && a.preuve).length} avec preuve` })
      : el("button", { type: "button", textContent: "▶ Démarrer le suivi", onclick: () => { d.debut = jour(); sauver(g); } }),
    ...d.actions.map((a, i) => el("div", { className: "action-h" + (a.ok ? " fait" : "") },
      el("input", { type: "checkbox", checked: a.ok, disabled: !d.debut, ariaLabel: "Fait", onchange: (e) => { a.ok = e.target.checked; sauver(g); if (a.ok) feter(); } }),
      champ(a.t, "Étape " + (i + 1), (v) => (a.t = v)),
      d.debut ? el("button", { type: "button", className: "puce", textContent: a.preuve ? "📎✓" : "📎", ariaLabel: "Preuve", onclick: () => {
        const p = prompt("Preuve : ce que j’ai fait, ou un lien", a.preuve || "");
        if (p !== null) { a.preuve = p.trim().slice(0, 300); sauver(g); }
      } }) : "")),
    el("button", { type: "button", className: "secondaire", textContent: "+ Ajouter une action", onclick: () => {
      if (d.actions.length >= 16) return dire("16 actions au maximum par domaine.");
      d.actions.push({ t: "Nouvelle action", ok: false }); sauver(g);
    } }),
    el("button", { type: "button", textContent: "✨ 8 actions proposées par l’IA", onclick: async (e) => {
      e.currentTarget.disabled = true;
      const r = await appelerGemini(`Méthode Harada. Objectif : "${g.objectif}". Domaine : "${d.nom}". Donne 8 petites actions concrètes et vérifiables, en français simple, 12 mots maximum chacune. JSON : {"actions": ["..."]}`);
      if (Array.isArray(r?.actions)) {
        // les actions déjà cochées sont conservées
        const gardees = d.actions.filter((a) => a.ok);
        d.actions = gardees.concat(r.actions.slice(0, Math.max(0, 8 - gardees.length)).map((t) => ({ t: String(t).slice(0, 160), ok: false })));
        sauver(g);
      } else dessinerGrille();
    } })));
  const actif = choix.querySelector(".active");
  if (actif) choix.scrollLeft = actif.offsetLeft - choix.offsetLeft;
}

new MutationObserver(() => { if (["grille", "objectifs", "aujourdhui"].includes(document.body.dataset.ecran)) chargerGrilles(); })
  .observe(document.body, { attributes: true, attributeFilter: ["data-ecran"] });
$("plus").onclick = nouvelObjectif;
const attente = setInterval(() => { if (moi) { clearInterval(attente); chargerGrilles(); } }, 400);

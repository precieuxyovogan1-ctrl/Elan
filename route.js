// Feuille de route : étapes dans l'ordre, chacune avec une preuve différente
const GENRES = [["texte", "📝 Raconter"], ["photo", "📷 Photo"], ["chiffre", "🔢 Chiffre"], ["video", "🎥 Vidéo"], ["lien", "🔗 Lien"]];

async function envoyerFichier(f) {
  if (!f || f.size > 52428800) return dire("Fichier de 50 Mo maximum."), null;
  if (f.type.startsWith("image/")) f = await compresser(f, 800);
  dire("Envoi en cours…");
  const chemin = `${moi.id}/${jour()}-${Date.now()}.${f.name.split(".").pop()}`;
  const { error } = await db.storage.from("pompes").upload(chemin, f);
  return error ? (dire(error.message), null) : chemin;
}
async function voirFichier(chemin) {
  const { data } = await db.storage.from("pompes").createSignedUrl(chemin, 600);
  if (data) location.assign(data.signedUrl);
}

// Un seul défi par jour et par objectif, avec une preuve
const DEFIS = [[/cardio|course/i, "20 minutes de marche rapide ou de course"], [/jambe/i, "20 squats"], [/gainage/i, "30 secondes de gainage"],
  [/souplesse/i, "5 minutes d’étirements doux"], [/sommeil/i, "Me coucher à mon heure prévue"], [/aliment/i, "Ajouter un fruit ou un légume à un repas"],
  [/équipe/i, "Encourager un coéquipier"]];
const defiDe = (d) => d.defi || DEFIS.find(([r]) => r.test(d.nom))?.[1] || "Avancer 15 minutes sur : " + d.nom;

function defiDuJour(g, d) {
  const auj = jour(), journal = d.journal || {}, mien = journal[auj]?.[moi.id];
  const numero = Math.floor(Date.parse(auj) / 864e5);
  const choisies = GENRES.filter(([k]) => k !== "video");
  const [genre, libelle] = choisies.find(([k]) => k === d.genre) || choisies[numero % choisies.length];
  const jours = Object.keys(journal).filter((j) => journal[j][moi.id]).sort().reverse();
  const texte = el("p", { className: "tl-titre", textContent: defiDe(d) });
  const zone = el("div", { className: "tl courante" }, el("div", { className: "tl-corps" },
    el("div", { className: "tl-tete" }, texte, el("button", { type: "button", className: "tl-crayon", textContent: "✏️", ariaLabel: "Modifier le défi", onclick: () => {
      const champ = el("textarea", { value: defiDe(d), maxLength: 160, ariaLabel: "Défi", onchange: () => { d.defi = champ.value.trim(); sauver(g); } });
      texte.replaceWith(champ); champ.focus();
    } }))));
  const corps = zone.firstChild;
  const methode = el("select", { ariaLabel: "Manière de prouver", onchange: () => { d.genre = methode.value; sauver(g); } },
    el("option", { value: "", textContent: "Preuve variée" }), ...choisies.map(([k, t]) => el("option", { value: k, textContent: "Toujours : " + t })));
  methode.value = d.genre || "";
  corps.append(methode);
  if (mien) corps.append(el("p", { textContent: "✅ Fait aujourd’hui. Revenez demain !" }));
  else {
    const fichier = genre === "photo" || genre === "video";
    const saisie = el("input", fichier ? { type: "file", accept: genre + "/*", ariaLabel: libelle }
      : { type: genre === "chiffre" ? "number" : genre === "lien" ? "url" : "text", ariaLabel: libelle, maxLength: 300,
          placeholder: { texte: "Ce que j’ai fait (20 caractères au moins)", chiffre: "Mon résultat en chiffre", lien: "https://…" }[genre] });
    corps.append(el("span", { className: "tl-genre", textContent: "Preuve du jour : " + libelle }), saisie,
      el("button", { type: "button", textContent: "Valider mon défi", onclick: async (ev) => {
        const bouton = ev.currentTarget;
        let p = saisie.value.trim();
        if (genre === "texte" && p.length < 20) return dire("Racontez en au moins 20 caractères.");
        if (genre === "lien" && !/^https:\/\/\S+\.\S+/.test(p)) return dire("Le lien doit commencer par https://");
        bouton.disabled = true;
        if (fichier) p = await envoyerFichier(saisie.files[0]);
        bouton.disabled = false;
        if (!p) return dire("Ajoutez la preuve.");
        ((d.journal ||= {})[auj] ||= {})[moi.id] = { preuve: p, fichier };
        feter(); sauver(g);
      } }));
  }
  const preuves = Object.entries(journal[auj] || {}).map(([id, x]) => el("div", { className: "amis-ligne" },
    el("span", { textContent: id === moi.id ? "Ma preuve" : "Preuve d’un coéquipier" }),
    x.fichier ? el("button", { type: "button", className: "puce", textContent: "Voir", onclick: () => voirFichier(x.preuve) }) : el("span", { className: "mini", textContent: x.preuve })));
  return el("div", {}, el("div", { className: "tl-resume" }, el("h3", { textContent: "Défi du jour" }), el("b", { textContent: `${jours.length} jour(s) réussi(s)` })), zone, ...preuves);
}

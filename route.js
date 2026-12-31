// Feuille de route : étapes dans l'ordre, chacune avec une preuve différente
const GENRES = [["texte", "📝 Raconter"], ["photo", "📷 Photo"], ["chiffre", "🔢 Chiffre"], ["video", "🎥 Vidéo"], ["lien", "🔗 Lien"]];

async function envoyerFichier(f) {
  if (!f || f.size > 52428800) return dire("Fichier de 50 Mo maximum."), null;
  if (f.type.startsWith("image/")) f = await compresser(f);
  dire("Envoi en cours…");
  const chemin = `${moi.id}/${jour()}-${Date.now()}.${f.name.split(".").pop()}`;
  const { error } = await db.storage.from("pompes").upload(chemin, f);
  return error ? (dire(error.message), null) : chemin;
}
async function voirFichier(chemin) {
  const { data } = await db.storage.from("pompes").createSignedUrl(chemin, 600);
  if (data) location.assign(data.signedUrl);
}

function etapeRoute(g, d, a, i) {
  const [genre, libelle] = GENRES[i % GENRES.length];
  const ouverte = d.debut && !a.ok && d.actions.findIndex((x) => !x.ok) === i;
  const titre = el("p", { className: "tl-titre", textContent: a.t });
  const corps = el("div", { className: "tl-corps" }, el("div", { className: "tl-tete" }, titre,
    el("button", { type: "button", className: "tl-crayon", textContent: "✏️", ariaLabel: "Modifier l’étape " + (i + 1), onclick: () => {
      const zone = el("textarea", { value: a.t, maxLength: 160, ariaLabel: "Étape " + (i + 1), onchange: () => { a.t = zone.value.trim() || a.t; sauver(g); } });
      titre.replaceWith(zone); zone.focus();
    } })),
    el("span", { className: "tl-genre", textContent: a.ok ? "Validée" + (a.le ? " le " + a.le.split("-").reverse().join("/") : "") : "Preuve : " + libelle }));
  const bloc = el("div", { className: "tl" + (a.ok ? " faite" : ouverte ? " courante" : " fermee") },
    el("span", { className: "tl-rond", textContent: a.ok ? "✓" : String(i + 1) }), corps);
  if (a.ok && a.preuve) corps.append(a.fichier
    ? el("button", { type: "button", className: "puce", textContent: "Voir la preuve", onclick: () => voirFichier(a.preuve) })
    : el("p", { className: "mini", textContent: a.preuve }));
  if (!ouverte) return bloc;
  const fichier = genre === "photo" || genre === "video";
  const saisie = el("input", fichier ? { type: "file", accept: genre + "/*", ariaLabel: libelle }
    : { type: genre === "chiffre" ? "number" : genre === "lien" ? "url" : "text", ariaLabel: libelle,
        placeholder: { texte: "Ce que j’ai fait (20 caractères au moins)", chiffre: "Mon résultat en chiffre", lien: "https://…" }[genre], maxLength: 300 });
  corps.append(saisie, el("button", { type: "button", textContent: "Valider l’étape", onclick: async (ev) => {
    const bouton = ev.currentTarget;
    let p = saisie.value.trim();
    if (genre === "texte" && p.length < 20) return dire("Racontez en au moins 20 caractères.");
    if (genre === "lien" && !/^https:\/\/\S+\.\S+/.test(p)) return dire("Le lien doit commencer par https://");
    bouton.disabled = true;
    if (fichier) p = await envoyerFichier(saisie.files[0]);
    bouton.disabled = false;
    if (!p) return dire("Ajoutez la preuve.");
    Object.assign(a, { ok: true, preuve: p, fichier, le: jour() });
    feter(); sauver(g);
  } }));
  return bloc;
}

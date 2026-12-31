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
  const ouverte = d.debut && (i === 0 || d.actions[i - 1].ok);
  const titre = el("input", { value: a.t, maxLength: 160, ariaLabel: "Étape " + (i + 1), onchange: () => { a.t = titre.value.trim() || a.t; sauver(g); } });
  const bloc = el("div", { className: "etape" + (a.ok ? " reussie" : ouverte ? " en_cours" : " verrou") },
    el("b", { textContent: `${a.ok ? "✅" : ouverte ? "▶" : "🔒"} Étape ${i + 1} · preuve : ${libelle}` }), titre);
  if (a.ok && a.preuve) bloc.append(a.fichier
    ? el("button", { type: "button", className: "puce", textContent: "Voir la preuve", onclick: () => voirFichier(a.preuve) })
    : el("p", { className: "mini", textContent: a.preuve }));
  if (a.ok || !ouverte) return bloc;
  const fichier = genre === "photo" || genre === "video";
  const saisie = el("input", fichier ? { type: "file", accept: genre + "/*", ariaLabel: libelle }
    : { type: genre === "chiffre" ? "number" : genre === "lien" ? "url" : "text", placeholder: libelle, maxLength: 300 });
  bloc.append(saisie, el("button", { type: "button", textContent: "Valider cette étape", onclick: async () => {
    let p = saisie.value.trim();
    if (genre === "texte" && p.length < 20) return dire("Racontez en au moins 20 caractères.");
    if (genre === "lien" && !/^https:\/\/\S+\.\S+/.test(p)) return dire("Le lien doit commencer par https://");
    if (fichier) p = await envoyerFichier(saisie.files[0]);
    if (!p) return dire("Ajoutez la preuve.");
    Object.assign(a, { ok: true, preuve: p, fichier, le: jour() });
    feter(); sauver(g);
  } }));
  return bloc;
}

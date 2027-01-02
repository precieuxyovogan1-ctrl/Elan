// Rattraper 1 ou 2 jours ratés (au 3e, la pénalité de l'équipe s'applique), et accueil harmonisé
const pompesAvant = blocPompes;
blocPompes = async (zone) => {
  await pompesAvant(zone);
  const boite = zone.querySelector(".pompes");
  if (!boite || jour() <= DEBUT) return;
  const { data, error } = await db.from("pompes").select("jour,nb,excuse").eq("user_id", moi.id).gte("jour", DEBUT).order("jour");
  if (error || boite.querySelector(".rattrapage")) return;
  const premier = data[0]?.jour || jour(), arrivee = premier > "2027-01-07" ? premier : DEBUT;
  const rates = [];
  for (let d = arrivee; d < jour(); d = ajouterJours(d, 1)) if (!data.some((r) => r.jour === d && (r.nb > 0 || r.excuse))) rates.push(d);
  if (!rates.length || rates.length >= 3) return;
  const d = rates[0], numero = jourPlus(DEBUT, d) + 1;
  const cible = arrivee === DEBUT ? numero : Math.min(numero, 10 + 3 * jourPlus(arrivee, d));
  boite.querySelector("h3").after(el("button", { type: "button", className: "rattrapage", textContent: `Rattraper le ${dateFr(d)} : ${cible} pompe(s)`, onclick: () =>
    compteurCamera(cible, 0, async (nb, sec, trace) => {
      if (nb < cible) return dire(`Il faut les ${cible} pompes pour rattraper.`);
      const r = await db.rpc("rattraper_pompes", { p_jour: d, p_nb: nb, p_secondes: sec, p_trace: { ...trace, rattrapage: true } });
      dire(r.error ? r.error.message : "Jour rattrapé.");
      blocPompes(zone);
    }) }));
};

// Accueil, Objectifs et Profil : même en-tête ; l'accueil résume et renvoie aux deux autres
const TITRES = { aujourdhui: "Accueil", objectifs: "Objectifs", profil: "Profil" };
const titrePage = el("h2", { className: "titre-page" });
const raccourcis = el("div", { id: "raccourcis", className: "ligne" },
  el("button", { type: "button", textContent: "Mes objectifs", onclick: () => aller("objectifs") }),
  el("button", { type: "button", className: "secondaire", textContent: "Mon profil et mes amis", onclick: () => aller("profil") }));
$("app").prepend(titrePage);
$("espaces_g").before(raccourcis);
const majTitre = () => (titrePage.textContent = TITRES[document.body.dataset.ecran] || "Ma grille");
new MutationObserver(majTitre).observe(document.body, { attributes: true, attributeFilter: ["data-ecran"] });
majTitre();

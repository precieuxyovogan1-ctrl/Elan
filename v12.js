// Ma semaine, invitation et encouragements
const listeAncienne = dessinerListe;
dessinerListe = () => {
  listeAncienne();
  if (partage()) return;
  const jours = [6, 5, 4, 3, 2, 1, 0].map((n) => ajouterJours(jour(), -n));
  const defis = Object.values(grilles).flatMap((g) => g.domaines);
  $("mes_grilles").prepend(el("div", { className: "widget" }, el("h3", { textContent: "Mes 7 derniers jours" }),
    el("div", { className: "semaine" }, ...jours.map((d) => el("span", { className: defis.some((x) => x.journal?.[d]?.[moi.id]) ? "fait" : "", textContent: d.slice(8) })))));
};

const salleAncienne = dessinerSalle;
dessinerSalle = async () => {
  await salleAncienne();
  if (!partage() || onglet !== "membres") return;
  const widget = $("salle").querySelector(".widget");
  if (!widget || widget.querySelector(".bravo")) return;
  widget.append(el("button", { type: "button", className: "bravo", textContent: "👏 Encourager l’équipe", onclick: async () => {
    const { error } = await db.from("messages").insert({ espace: espaceG, texte: "👏 Courage à tous, on continue !" });
    dire(error ? "Message non envoyé." : "Encouragement envoyé dans la discussion.");
  } }));
};

$("panneau_amis").append(el("button", { type: "button", textContent: "Partager Rise avec un ami", onclick: async () => {
  const lien = location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({ title: "Rise", text: "Rejoins-moi sur Rise", url: lien });
    else { await navigator.clipboard.writeText(lien); dire("Lien copié."); }
  } catch {}
} }));

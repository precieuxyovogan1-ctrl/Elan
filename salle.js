// Icônes SVG, navigation à 3 boutons, salle de classe (discussion et membres)
const TRACES = { home: "M3 11 12 3l9 8M5 10v10h14V10", cible: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6", users: "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M17 14c3 0 4 3 4 6",
  chat: "M4 5h16v11H9l-5 4z", plus: "M12 5v14M5 12h14", grille: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", cloche: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  force: "M3 9v6M6 7v10M6 12h12M18 7v10M21 9v6", play: "M7 4l13 8-13 8z", livre: "M4 5h7v15H4zM13 5h7v15h-7z", etoile: "M12 3l3 6 6 1-4.500 4 1 7-5.500-3-5.500 3 1-7L3 10l6-1z",
  coeur: "M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z", video: "M3 6h12v12H3zM15 10l6-3v10l-6-3", check: "M4 12l5 5L20 6" };
function icone(nom) {
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ic"); s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", TRACES[nom]); s.append(p); return s;
}
// remplace les émojis en début de bouton ou de titre par des icônes
const EMOJIS = { "💪": "force", "▶": "play", "👥": "users", "📚": "livre", "✨": "etoile", "➕": "plus", "🔔": "cloche", "🤒": "coeur", "🎥": "video", "✅": "check" };
function decorer() {
  document.querySelectorAll("button,h3").forEach((b) => {
    const t = b.firstChild;
    if (t?.nodeType !== 3) return;
    const e = Object.keys(EMOJIS).find((k) => t.textContent.startsWith(k));
    if (e) { t.textContent = t.textContent.slice(e.length).trimStart(); b.prepend(icone(EMOJIS[e])); }
  });
}
let prevu = false;
new MutationObserver(() => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; decorer(); }); } }).observe(document.body, { childList: true, subtree: true });
[["aujourdhui", "home", "Accueil"], ["objectifs", "cible", "Objectifs"], ["profil", "user", "Profil"]].forEach(([v, i, t]) =>
  document.querySelector(`#bas [data-vers="${v}"]`).replaceChildren(icone(i), el("span", { textContent: t })));
// le bouton « + » quitte la barre du bas
$("plus").replaceChildren(icone("plus"), "Nouvelle vision");
$("mes_grilles").before($("plus"));

let onglet = "visions", salleDe = "";
const salle = el("div", { id: "salle" });
$("espaces_g").after(salle);

async function dessinerSalle() {
  if (salleDe !== espaceG) { salleDe = espaceG; onglet = "visions"; }
  document.body.dataset.salle = partage() ? onglet : "visions";
  if (!partage()) return salle.replaceChildren();
  const barre = el("div", { className: "onglets-salle" }, ...[["visions", "grille", "Visions"], ["discussion", "chat", "Discussion"], ["membres", "users", "Membres"]].map(([k, i, t]) =>
    el("button", { type: "button", className: k === onglet ? "actif" : "", onclick: () => { onglet = k; dessinerSalle(); } }, icone(i), t)));
  if (onglet === "discussion") {
    if (salle.dataset.cle === espaceG && salle.querySelector(".fil")) return;
    const fil = el("div", { className: "fil" });
    const texte = el("input", { placeholder: "Écrire un message", maxLength: 500 });
    const envoyer = async () => {
      const t = texte.value.trim();
      if (!t) return;
      texte.value = "";
      const { error } = await db.from("messages").insert({ espace: espaceG, texte: t });
      if (error) { texte.value = t; return dire("Message non envoyé. Avez-vous exécuté salle.sql ?"); }
      lireMessages();
    };
    texte.onkeydown = (e) => e.key === "Enter" && envoyer();
    salle.dataset.cle = espaceG;
    salle.replaceChildren(barre, el("div", { className: "widget" }, fil, texte, el("button", { type: "button", textContent: "Envoyer", onclick: envoyer })));
    return lireMessages();
  }
  if (onglet !== "membres") return salle.replaceChildren(barre);
  const ids = await membresEspace();
  const [n, s] = await Promise.all([db.from("profils").select("id,nom").in("id", ids), db.from("pompes").select("user_id,nb,video").in("user_id", ids).eq("jour", jour())]);
  salle.replaceChildren(barre, el("div", { className: "widget" }, el("h3", { textContent: `Aujourd’hui · ${ids.length} membre(s)` }), ...ids.map((id) => {
    const p = s.data?.find((x) => x.user_id === id);
    const defis = Object.values(grilles).flatMap((g) => g.domaines).filter((d) => d.journal?.[jour()]?.[id]).length;
    return el("div", { className: "amis-ligne" }, el("b", { textContent: n.data?.find((x) => x.id === id)?.nom || "Membre" }),
      el("span", { className: "mini", textContent: `${p?.nb || 0} pompe(s)${p?.video ? " avec vidéo" : ""} · ${defis} défi(s)` }));
  })));
}

const marquer = (id, b) => { b.dataset.id = id; return b; };
async function lireMessages() {
  const fil = salle.querySelector(".fil");
  if (!fil || document.hidden) return;
  const cle = espaceG;
  const { data } = await db.from("messages").select("*").eq("espace", cle).order("cree", { ascending: false }).limit(50);
  if (!data || cle !== espaceG || fil.dataset.dernier === String(data[0]?.id)) return;
  fil.dataset.dernier = String(data[0]?.id);
  const ids = [...new Set(data.map((m) => m.auteur))];
  const { data: noms } = ids.length ? await db.from("profils").select("id,nom").in("id", ids) : { data: [] };
  fil.replaceChildren(...(data.length ? data.reverse().map((m) => marquer(m.id, el("div", { className: "bulle" + (m.auteur === moi.id ? " mienne" : "") },
    el("small", { textContent: `${noms?.find((x) => x.id === m.auteur)?.nom || "Membre"} · ${new Date(m.cree).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` }),
    el("span", { textContent: m.texte })))) : [el("p", { className: "mini", textContent: "Lancez la discussion." })]));
  fil.scrollTop = fil.scrollHeight;
}
setInterval(lireMessages, 5000);
const espacesAncien = dessinerEspaces;
dessinerEspaces = () => { espacesAncien(); dessinerSalle(); };

// Pompes : anneau du jour, total de l'année et séries conseillées
const pompesAncien = blocPompes;
blocPompes = async (zone) => {
  await pompesAncien(zone);
  const { data } = await db.from("pompes").select("jour,nb").eq("user_id", moi.id).gte("jour", DEBUT);
  const boite = zone.querySelector(".pompes");
  if (!data || !boite) return;
  const N = numeroJour(), fait = jour() >= DEBUT ? data.find((x) => x.jour === jour())?.nb || 0 : 0;
  const anneau = el("div", { className: "anneau-grand" }, el("span", { textContent: `${fait}/${jour() >= DEBUT ? N : 1}` }));
  anneau.style.setProperty("--p", Math.min(100, (100 * fait) / (jour() >= DEBUT ? N : 1)) + "%");
  const series = Math.max(1, Math.ceil(N / 15));
  boite.querySelector("h3").after(el("div", { className: "tete" }, anneau, el("div", {},
    el("b", { textContent: `${data.reduce((t, x) => t + x.nb, 0)} pompes en 2027` }),
    el("p", { className: "mini", textContent: jour() >= DEBUT ? `Conseil : ${series} série(s) d’environ ${Math.ceil(N / series)}, avec des pauses.` : "Échauffez-vous et apprenez la bonne posture." }))));
};

// Les 20 secteurs modèles sont désactivés par défaut (à activer dans Profil)
const caseModeles = el("input", { type: "checkbox", checked: localStorage.getItem("rise_modeles") === "1", onchange: () => {
  localStorage.setItem("rise_modeles", caseModeles.checked ? "1" : "0");
  document.body.classList.toggle("modeles", caseModeles.checked);
} });
document.body.classList.toggle("modeles", caseModeles.checked);
$("panneau_profil").append(el("label", { className: "case" }, caseModeles, "Proposer les 20 secteurs modèles"));
decorer();

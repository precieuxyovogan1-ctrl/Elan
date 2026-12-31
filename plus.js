// Vision pompes de l'équipe
async function visionPompes() {
  const cle = "perso:En pleine forme ensemble";
  ajouterPerso(cle);
  const i = SECTEURS.findIndex((x) => x.court === cle);
  if (!grilles[cle]) {
    const g = nouvelleGrille(i);
    ["Séries de pompes", "Course et cardio", "Force des jambes", "Gainage", "Souplesse", "Sommeil", "Alimentation", "Esprit d’équipe"]
      .forEach((nom, k) => (g.domaines[k].nom = nom));
    g.domaines[0].pompes = true;
    g.domaines[0].debut = jour();
    ["1 pompe le 1er janvier", "Ajouter 1 pompe chaque jour", "Apprendre la bonne posture", "Fractionner en petites séries",
      "Filmer ma série", "Voir les séries de l’équipe", "Me reposer en cas de douleur", "Faire le point chaque dimanche"]
      .forEach((t, k) => (g.domaines[0].actions[k].t = t));
    secteurChoisi = i;
    await sauver(g);
  }
  ouvrirGrille(i);
}

// Notifications : liste à jour et alerte sur l'appareil tant que l'application est ouverte
let dejaVues = null;
async function surveiller() {
  if (!moi) return;
  const { data } = await db.from("notifications").select("id,titre,lue").eq("destinataire", moi.id).eq("lue", false).limit(20);
  if (!data) return;
  const nouvelles = dejaVues ? data.filter((n) => !dejaVues.has(n.id)) : [];
  dejaVues = new Set(data.map((n) => n.id));
  if (!nouvelles.length) return;
  chargerNotifications();
  dire("🔔 " + nouvelles[0].titre);
  if (window.Notification?.permission === "granted") {
    const sw = await navigator.serviceWorker?.getRegistration();
    nouvelles.forEach((n) => sw?.showNotification("Rise", { body: n.titre, icon: "icon-192.png" }));
  }
}
setInterval(surveiller, 15000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) surveiller(); });
$("cloche").addEventListener("click", () => moi && chargerNotifications());
$("panneau_notifs").append(el("button", { type: "button", textContent: "🔔 Activer les alertes sur cet appareil", onclick: async () => {
  if (!window.Notification) return dire("Sur iPhone, ajoutez d’abord Rise à l’écran d’accueil.");
  dire((await Notification.requestPermission()) === "granted" ? "Alertes activées." : "Alertes refusées dans les réglages du navigateur.");
} }));
if (window.Notification) navigator.serviceWorker?.register("sw.js").catch(() => {});

// Un clic sur une alerte de grille ouvre les visions
const ouvrirAncienne = ouvrirNotification;
ouvrirNotification = async (n) => {
  if (n.type !== "grille") return ouvrirAncienne(n);
  if (!n.lue) await db.from("notifications").update({ lue: true }).eq("id", n.id);
  aller("objectifs");
  chargerNotifications();
};

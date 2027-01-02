import { demarrerDetection } from "./pushup-core.js";
const secours = window.compteurCamera; // ancien compteur, si l'IA ne peut pas se charger
const creer = (tag, props = {}, ...enfants) => { const e = Object.assign(document.createElement(tag), props); e.append(...enfants); return e; };

window.compteurCamera = (cible, depart, fini) => {
  const video = creer("video", { muted: true, playsInline: true, hidden: true }), toile = creer("canvas", { className: "ia-toile" });
  const gros = creer("p", { className: "ia-compte", textContent: `${depart} / ${cible}` });
  const etat = creer("p", { textContent: "Téléphone posé à 2 m, corps vu de côté." }), debug = creer("p", { className: "mini", hidden: true });
  let session = null, debut = 0, photo = null;
  const fermer = () => { session?.arreter(); session = null; fond.remove(); };
  const lancer = creer("button", { type: "button", textContent: "Démarrer la détection", onclick: async () => {
    lancer.disabled = true; etat.textContent = "Chargement de l’IA…";
    try {
      const s = await demarrerDetection(video, toile, (info, compteur) => {
        gros.textContent = `${depart + compteur.reps} / ${cible}`;
        etat.textContent = info.message || `Phase : ${info.phase} · confiance ${compteur.confiance()} %`;
        debug.textContent = `coude ${info.coude ?? "-"}° · corps ${info.corps ?? "-"}° · hanche y ${info.hanche ?? "-"}`;
        if (info.rep != null) { navigator.vibrate?.(60); photo ||= miniature(); }
      });
      if (!fond.isConnected) return s.arreter();
      session = s; debut = Date.now(); lancer.hidden = terminer.disabled = false; lancer.hidden = true;
    } catch (e) {
      fermer();
      if (e.name === "NotAllowedError") return window.dire("Autorisez la caméra dans le navigateur.");
      window.dire("IA indisponible : compteur simple utilisé."); secours(cible, depart, fini);
    }
  } });
  const miniature = () => { const c = creer("canvas", { width: 160, height: 120 }); c.getContext("2d").drawImage(video, 0, 0, 160, 120); return c.toDataURL("image/jpeg", 0.4); };
  const terminer = creer("button", { type: "button", textContent: "Terminer et envoyer la série", disabled: true, onclick: () => {
    const c = session.compteur, duree = Math.round((Date.now() - debut) / 1000);
    if (!c.reps) return window.dire("Aucune pompe détectée.");
    fermer();
    fini(depart + c.reps, duree, { mode: "IA", cadence: +(duree / c.reps).toFixed(1), confiance: c.confiance() }, photo);
  } });
  const fond = creer("section", { className: "modal plein ia" }, video, toile, gros, etat, debug, lancer, terminer,
    creer("button", { type: "button", className: "secondaire", textContent: "Mode debug", onclick: () => (debug.hidden = !debug.hidden) }),
    creer("button", { type: "button", className: "secondaire", textContent: "Annuler", onclick: fermer }));
  document.body.append(fond);
};

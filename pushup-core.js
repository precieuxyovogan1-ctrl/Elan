// Détection de pompes dans le navigateur (aucune image envoyée à un serveur)
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODELE = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const SEUILS = { bas: 100, haut: 150, dureeMin: 600, visibilite: 0.5 }; // volontairement tolérants

const angle = (a, b, c) => {
  const u = [a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)], v = [c.x - b.x, c.y - b.y, (c.z || 0) - (b.z || 0)];
  const cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
};

/** Machine à états haut → bas → haut. points : repères image (0-1), monde : repères 3D. */
export function creerCompteur() {
  let phase = "attente", lisse = null, debut = 0, min = 180, hauteurHaut = 0, hauteurMin = 9, droit = [], vis = [], perdu = 0;
  const etat = { reps: 0, scores: [] };
  const raz = () => { phase = "attente"; lisse = null; };
  etat.lire = (points, monde, t) => {
    if (!points) { perdu ||= t; if (t - perdu > 1000) raz(); return { phase, message: "Personne non détectée" }; }
    const cote = (g) => (g ? [11, 13, 15, 23, 27, 25] : [12, 14, 16, 24, 28, 26]);
    const moyenne = (ids) => ids.slice(0, 4).reduce((s, i) => s + (points[i].visibility ?? 0), 0) / 4;
    const [e, c, p, h, ch, g] = cote(moyenne(cote(true)) >= moyenne(cote(false)));
    const visibilite = (points[e].visibility + points[c].visibility + points[p].visibility) / 3;
    if (!(visibilite >= SEUILS.visibilite)) return { phase, message: "Montrez l’épaule, le coude et le poignet" };
    if ([e, c, p].some((i) => points[i].x < 0 || points[i].x > 1 || points[i].y < 0 || points[i].y > 1)) return { phase, message: "Vous sortez du cadre : reculez" };
    const torse = Math.hypot(points[e].x - points[h].x, points[e].y - points[h].y);
    if (torse < 0.08) return { phase, message: "Trop loin : rapprochez-vous" };
    perdu = 0;
    const brut = angle(monde[e], monde[c], monde[p]);
    lisse = lisse === null ? brut : lisse * 0.5 + brut * 0.5;
    const jambe = (points[ch].visibility ?? 0) > 0.5 ? ch : g; // pompes sur les genoux acceptées
    const corps = angle(monde[e], monde[h], monde[jambe]);
    const hauteur = points[p].y - points[e].y; // l'épaule doit vraiment descendre vers les mains
    const infos = { coude: Math.round(lisse), corps: Math.round(corps), hanche: points[h].y.toFixed(2) };
    if (lisse > SEUILS.haut && hauteur > 0) {
      let rep = null;
      if (phase === "bas" && t - debut >= SEUILS.dureeMin && hauteurMin < hauteurHaut * 0.75) {
        const moy = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
        const amplitude = Math.max(0, Math.min(1, (130 - min) / 40)), alignement = Math.max(0, Math.min(1, (moy(droit) - 120) / 45));
        rep = Math.round(100 * (0.4 * moy(vis) + 0.35 * amplitude + 0.25 * alignement));
        etat.reps++; etat.scores.push(rep);
      }
      phase = "haut"; hauteurHaut = hauteur; debut = t; min = 180; hauteurMin = 9; droit = []; vis = [];
      return { phase, rep, ...infos };
    }
    if (phase !== "attente") { min = Math.min(min, lisse); hauteurMin = Math.min(hauteurMin, hauteur); droit.push(corps); vis.push(visibilite); }
    if (phase !== "attente" && lisse < SEUILS.bas) phase = "bas";
    return { phase: phase === "bas" ? "bas" : phase === "haut" ? "transition" : "attente", ...infos, message: phase === "attente" ? "Mettez-vous en position haute" : "" };
  };
  etat.confiance = () => (etat.scores.length ? Math.round(etat.scores.reduce((a, b) => a + b, 0) / etat.scores.length) : 0);
  return etat;
}

/** Démarre la caméra et l'analyse. Renvoie { compteur, arreter }. */
export async function demarrerDetection(video, toile, surImage) {
  const { FilesetResolver, PoseLandmarker } = await import(`${CDN}/vision_bundle.mjs`);
  const modele = await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(`${CDN}/wasm`), {
    baseOptions: { modelAssetPath: MODELE }, runningMode: "VIDEO", numPoses: 1 });
  const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: false });
  video.srcObject = flux;
  await video.play();
  const compteur = creerCompteur(), x = toile.getContext("2d"), petite = document.createElement("canvas").getContext("2d");
  let actif = true, dernier = 0, lumiere = 255, n = 0;
  const boucle = (t) => {
    if (!actif) return;
    requestAnimationFrame(boucle);
    if (t - dernier < 66 || !video.videoWidth) return; // 15 images/s suffisent
    dernier = t;
    toile.width = video.videoWidth; toile.height = video.videoHeight;
    x.drawImage(video, 0, 0);
    if (n++ % 30 === 0) {
      petite.drawImage(video, 0, 0, 32, 24);
      const d = petite.getImageData(0, 0, 32, 24).data;
      lumiere = d.reduce((s, v, i) => (i % 4 === 1 ? s + v : s), 0) / 768;
    }
    const r = modele.detectForVideo(video, t), pts = r.landmarks[0];
    if (pts) {
      x.strokeStyle = "#4ade80"; x.lineWidth = 4;
      for (const { start, end } of PoseLandmarker.POSE_CONNECTIONS) {
        x.beginPath(); x.moveTo(pts[start].x * toile.width, pts[start].y * toile.height); x.lineTo(pts[end].x * toile.width, pts[end].y * toile.height); x.stroke();
      }
    }
    const info = compteur.lire(pts, r.worldLandmarks[0], t);
    if (lumiere < 45) info.message = "Lumière trop faible";
    surImage(info, compteur);
  };
  requestAnimationFrame(boucle);
  return { compteur, arreter: () => { actif = false; flux.getTracks().forEach((p) => p.stop()); modele.close(); } };
}

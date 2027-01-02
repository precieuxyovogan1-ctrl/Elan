import { useEffect, useRef, useState } from "react";
import { demarrerDetection } from "./pushup-core.js";

/** <PushUpDetector onFinish={({ reps, confiance, duree }) => ...} /> */
export default function PushUpDetector({ onFinish }) {
  const video = useRef(null), toile = useRef(null), session = useRef(null), debut = useRef(0), monte = useRef(true);
  const [actif, setActif] = useState(false), [info, setInfo] = useState({}), [reps, setReps] = useState(0), [debug, setDebug] = useState(false), [erreur, setErreur] = useState("");
  const arreter = () => { session.current?.arreter(); session.current = null; setActif(false); };
  useEffect(() => { monte.current = true; return () => { monte.current = false; session.current?.arreter(); }; }, []);
  const demarrer = async () => {
    setActif(true); setErreur("");
    try {
      const s = await demarrerDetection(video.current, toile.current, (i, c) => { setInfo({ ...i, confiance: c.confiance() }); setReps(c.reps); });
      if (!monte.current) return s.arreter();
      session.current = s; debut.current = Date.now();
    } catch (e) { setActif(false); setErreur(e.message); }
  };
  const terminer = () => {
    const c = session.current?.compteur;
    if (!c) return;
    onFinish({ reps: c.reps, confiance: c.confiance(), duree: Math.round((Date.now() - debut.current) / 1000) });
    arreter();
  };
  return (
    <div>
      <video ref={video} muted playsInline hidden />
      <canvas ref={toile} style={{ width: "100%" }} />
      <p style={{ fontSize: "4rem", textAlign: "center" }}>{reps}</p>
      <p>{erreur || info.message || (actif ? `Phase : ${info.phase ?? "…"} · confiance ${info.confiance ?? 0} %` : "Corps vu de côté, à 2 m.")}</p>
      {debug && <p>coude {info.coude}° · corps {info.corps}° · hanche y {info.hanche}</p>}
      {actif ? <button onClick={terminer}>Terminer et envoyer</button> : <button onClick={demarrer}>Démarrer la détection</button>}
      <button onClick={() => setDebug(!debug)}>Mode debug</button>
    </div>
  );
}

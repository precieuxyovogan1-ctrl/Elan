// Création de compte, connexion et mot de passe
const champMdp2 = el("input", { type: "password", placeholder: "Confirmez le mot de passe", maxLength: 128, hidden: true, autocomplete: "new-password" });
const voirMdp = el("input", { type: "checkbox", onchange: () => ($("mdp").type = champMdp2.type = voirMdp.checked ? "text" : "password") });
const aideMdp = el("p", { className: "mini", hidden: true, textContent: "8 caractères au moins, avec une lettre et un chiffre." });
$("inscription_nom").placeholder = "Votre prénom";
$("email").before($("inscription_nom"));
$("mdp").after(champMdp2, aideMdp, el("label", { className: "case" }, voirMdp, "Afficher le mot de passe"));

const mdpValide = (m) => m.length >= 8 && /\p{L}/u.test(m) && /\d/.test(m);
const enFrancais = (m) => /already registered/i.test(m) ? "Un compte existe déjà avec cet e-mail."
  : /invalid login/i.test(m) ? "E-mail ou mot de passe incorrect."
  : /not confirmed/i.test(m) ? "E-mail pas encore confirmé."
  : /signups? not allowed|disabled/i.test(m) ? "Les inscriptions sont fermées : demandez à l’administrateur."
  : /rate limit/i.test(m) ? "Trop d’essais. Patientez un peu." : "Erreur : " + m;

$("basculer").onclick = () => {
  inscription = !inscription;
  $("titre_connexion").textContent = inscription ? "Créer un compte" : "Connexion";
  $("inscription_nom").hidden = champMdp2.hidden = aideMdp.hidden = !inscription;
  $("entrer").textContent = inscription ? "Créer mon compte" : "Se connecter";
  $("basculer").textContent = inscription ? "J’ai déjà un compte" : "Créer un compte";
  $("mdp").autocomplete = inscription ? "new-password" : "current-password";
  dire("");
};

$("entrer").onclick = async () => {
  const email = $("email").value.trim().toLowerCase(), mdp = $("mdp").value, prenom = $("inscription_nom").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return dire("Écrivez un e-mail valide.");
  if (!mdp) return dire("Écrivez votre mot de passe.");
  if (inscription) {
    if (!prenom) return dire("Écrivez votre prénom.");
    if (!mdpValide(mdp)) return dire("Mot de passe trop faible : 8 caractères, une lettre et un chiffre.");
    if (mdp !== champMdp2.value) return dire("Les deux mots de passe sont différents.");
  }
  $("entrer").disabled = true;
  const r = inscription ? await db.auth.signUp({ email, password: mdp, options: { data: { nom: prenom } } })
    : await db.auth.signInWithPassword({ email, password: mdp });
  $("entrer").disabled = false;
  if (r.error) return dire(enFrancais(r.error.message));
  if (!r.data.session) return dire("Vérifiez votre boîte e-mail pour confirmer le compte.");
  await demarrer();
};
champMdp2.onkeydown = $("mdp").onkeydown = (e) => { if (e.key === "Enter") $("entrer").click(); };

// Changer son mot de passe (Profil)
const nouveau = el("input", { type: "password", placeholder: "Nouveau mot de passe", maxLength: 128, autocomplete: "new-password" });
$("panneau_profil").append(nouveau, el("button", { type: "button", textContent: "Changer mon mot de passe", onclick: async () => {
  if (!mdpValide(nouveau.value)) return dire("8 caractères au moins, avec une lettre et un chiffre.");
  const { error } = await db.auth.updateUser({ password: nouveau.value });
  dire(error ? enFrancais(error.message) : "Mot de passe changé.");
  if (!error) nouveau.value = "";
} }));

// 8 visions ajoutées : [nom, icône, vision, 8 objectifs]
const VISIONS_PLUS = [
  ["Chef de projet", "🧭", "Mener mon projet jusqu’au bout", "Cadrage", "Planning", "Rôles de l’équipe", "Réunions", "Risques", "Budget", "Suivi", "Livraison"],
  ["Charisme", "✨", "Inspirer confiance", "Présence", "Regard", "Voix", "Écoute", "Histoires", "Assurance", "Humour", "Générosité"],
  ["Cultures", "🌍", "Comprendre les cultures", "Histoire du Bénin", "Langues locales", "Traditions", "Cultures d’Afrique", "Cultures du monde", "Savoir-vivre", "Cuisine", "Rencontres"],
  ["Études IG", "🎓", "Réussir ma licence", "Base de données", "Statistique", "Algorithmique", "MERISE", "Comptabilité", "Révisions", "Travaux pratiques", "Examens"],
  ["IA", "🤖", "Utiliser l’IA intelligemment", "Bases de l’IA", "Bien demander", "Vérifier les réponses", "Python", "Données", "Automatisation", "Éthique", "Projet IA"],
  ["Prise de parole", "🎤", "Parler en public avec aisance", "Préparation", "Structure", "Diction", "Posture", "Gestion du trac", "Diapositives", "Questions", "Entraînement"],
  ["Carrière", "💼", "Décrocher un stage puis un emploi", "CV", "Portfolio", "LinkedIn", "Réseau", "Candidatures", "Entretien", "Certifications", "Mentor"],
  ["Valeurs", "🌱", "Grandir avec intégrité", "Honnêteté", "Discipline", "Respect", "Gratitude", "Service", "Patience", "Responsabilité", "Réflexion"],
];
VISIONS_PLUS.forEach(([court, icone, titre]) => SECTEURS.push({ court, icone, titre }));

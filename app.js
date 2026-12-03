// ===== 1. La mémoire de l'appli =====
// localStorage garde des données sur l'appareil, même après fermeture.
// suivi.points : total des points
// suivi.notes : pour chaque question (par son id), la dernière note : 1 = su, 0.5 = à moitié, 0 = raté
let suivi = JSON.parse(localStorage.getItem("suivi")) || { points: 0, notes: {} };

function sauvegarder() {
  localStorage.setItem("suivi", JSON.stringify(suivi));
}

// ===== 2. Les récompenses (symboliques) =====
const PALIERS = [
  { points: 50, badge: "🌱 Débutant·e" },
  { points: 150, badge: "📘 Assidu·e" },
  { points: 400, badge: "🧠 Localisateur·rice" },
  { points: 1000, badge: "🏆 Expert·e" }
];

// ===== 3. Petits calculs =====
function toutesLesQuestions() {
  const liste = [];
  CONTENU.forEach(function (module) {
    module.questions.forEach(function (q) {
      liste.push({ q: q, module: module });
    });
  });
  return liste;
}

// Un module est validé quand toutes ses questions ont une note
// et que la moyenne des dernières notes atteint 80 %.
function etatModule(module) {
  let total = 0, faites = 0;
  module.questions.forEach(function (q) {
    if (q.id in suivi.notes) { faites++; total += suivi.notes[q.id]; }
  });
  const pourcent = Math.round(100 * total / module.questions.length);
  return { faites: faites, pourcent: pourcent, valide: faites === module.questions.length && pourcent >= 80 };
}

function questionsARevoir() {
  return toutesLesQuestions().filter(function (x) {
    return x.q.id in suivi.notes && suivi.notes[x.q.id] < 1;
  });
}

// ===== 4. Afficher l'accueil =====
function afficherAccueil() {
  document.getElementById("quiz").hidden = true;
  document.getElementById("accueil").hidden = false;
  document.getElementById("points").textContent = suivi.points;

  const gagnes = PALIERS.filter(function (p) { return suivi.points >= p.points; });
  const prochain = PALIERS.find(function (p) { return suivi.points < p.points; });
  document.getElementById("badges").textContent =
    gagnes.map(function (p) { return p.badge; }).join("  ") +
    (prochain ? "  (prochain badge à " + prochain.points + " points)" : "");

  document.getElementById("nb-revision").textContent = questionsARevoir().length;

  // Les modules sont rangés par matière, puis par numéro.
  const ul = document.getElementById("liste-modules");
  ul.innerHTML = "";
  const tries = CONTENU.slice().sort(function (a, b) {
    return a.matiere.localeCompare(b.matiere) || (a.numero || 0) - (b.numero || 0);
  });
  let matiereEnCours = "";
  tries.forEach(function (module) {
    if (module.matiere !== matiereEnCours) {
      matiereEnCours = module.matiere;
      const titre = document.createElement("h3");
      titre.textContent = matiereEnCours;
      ul.appendChild(titre);
    }
    const etat = etatModule(module);
    const li = document.createElement("li");
    li.textContent = (etat.valide ? "✅ " : "") + (module.numero ? module.numero + ". " : "") + module.module;
    const span = document.createElement("span");
    span.className = "etat";
    span.textContent = etat.faites + "/" + module.questions.length + " · " + etat.pourcent + " %";
    li.appendChild(span);
    if (etat.valide) li.className = "valide";
    li.onclick = function () {
      lancerQuiz(module.questions.map(function (q) { return { q: q, module: module }; }));
    };
    ul.appendChild(li);
  });
}

// ===== 5. Le quiz =====
let serie = [];   // les questions de la session en cours
let position = 0; // numéro de la question affichée

function lancerQuiz(questions) {
  if (questions.length === 0) return;
  serie = questions;
  position = 0;
  document.getElementById("accueil").hidden = true;
  document.getElementById("quiz").hidden = false;
  afficherQuestion();
}

function afficherQuestion() {
  const x = serie[position];
  document.getElementById("progression").textContent =
    (x.module.numero ? x.module.numero + ". " : "") + x.module.module + " · question " + (position + 1) + "/" + serie.length;
  document.getElementById("cas").hidden = !x.module.cas;
  // innerHTML (et pas textContent) : tes contenus contiennent des tableaux et des images.
  document.getElementById("cas-texte").innerHTML = x.module.cas || "";
  document.getElementById("question").innerHTML = x.q.question;
  document.getElementById("retour-reponse").textContent = "";
  document.getElementById("btn-suivant").hidden = true;

  const zone = document.getElementById("zone-reponse");
  zone.innerHTML = "";

  if (x.q.type === "qcm") {
    x.q.choix.forEach(function (texte, i) {
      const b = document.createElement("button");
      b.className = "choix";
      b.textContent = texte;
      b.onclick = function () {
        const juste = i === x.q.bonne;
        zone.querySelectorAll("button").forEach(function (autre, j) {
          autre.disabled = true;
          if (j === x.q.bonne) autre.classList.add("bon");
        });
        if (!juste) b.classList.add("faux");
        document.getElementById("retour-reponse").textContent =
          (juste ? "✔ Juste. " : "✘ Faux. ") + (x.q.explication || "");
        noter(x.q, juste ? 1 : 0);
      };
      zone.appendChild(b);
    });
  } else {
    // Question ouverte : réfléchir, afficher la réponse, puis se noter.
    const voir = document.createElement("button");
    voir.textContent = "Voir la réponse";
    voir.onclick = function () {
      zone.innerHTML = "";
      const rep = document.createElement("div");
      rep.className = "reponse";
      rep.innerHTML = x.q.reponse;
      zone.appendChild(rep);
      [["Su", 1], ["À moitié", 0.5], ["Raté", 0]].forEach(function (n) {
        const b = document.createElement("button");
        b.textContent = n[0];
        b.onclick = function () {
          zone.querySelectorAll("button").forEach(function (autre) { autre.disabled = true; });
          b.classList.add(n[1] === 0 ? "faux" : "bon");
          noter(x.q, n[1]);
        };
        zone.appendChild(b);
      });
    };
    zone.appendChild(voir);
  }
}

function noter(q, note) {
  suivi.notes[q.id] = note;
  suivi.points += note * 10;
  sauvegarder();
  document.getElementById("btn-suivant").hidden = false;
}

document.getElementById("btn-suivant").onclick = function () {
  position++;
  if (position < serie.length) afficherQuestion();
  else afficherAccueil();
};
document.getElementById("btn-retour").onclick = afficherAccueil;
document.getElementById("btn-revision").onclick = function () {
  lancerQuiz(questionsARevoir());
};

// ===== 6. Sauvegarde dans un fichier (export / import) =====
document.getElementById("btn-export").onclick = function () {
  const blob = new Blob([JSON.stringify(suivi)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ma-progression.json";
  a.click();
};
document.getElementById("fichier-import").onchange = function (e) {
  const lecteur = new FileReader();
  lecteur.onload = function () {
    suivi = JSON.parse(lecteur.result);
    sauvegarder();
    afficherAccueil();
  };
  lecteur.readAsText(e.target.files[0]);
};

// ===== 7. Au démarrage =====
afficherAccueil();

// Mode hors ligne : n'agit qu'une fois l'appli en ligne (https), pas en ouvrant le fichier sur le Mac.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js");
}

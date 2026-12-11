/* Sons d'ambiance : chaque livre a une suite de [chapitre de départ, son].
   Le dernier départ inférieur ou égal au chapitre lu s'applique. */
var SONS = {
  vent: "Vent du désert", mer: "Vagues de la mer", orage: "Pluie et tonnerre", feu: "Feu qui crépite",
  jardin: "Jardin et oiseaux", moutons: "Troupeau de moutons", foule: "Foule au village", lyre: "Lyre",
  nuit: "Nuit et grillons", riviere: "Rivière", temple: "Chœur du temple", bataille: "Bataille au loin", tempete: "Tempête en mer"
};

var AMBIANCE_LIVRE = {
  "genese": [[1, "mer"], [2, "jardin"], [4, "vent"], [6, "orage"], [9, "riviere"], [10, "foule"], [12, "moutons"], [15, "nuit"], [16, "vent"], [18, "moutons"], [19, "feu"], [20, "moutons"], [28, "nuit"], [29, "moutons"], [37, "vent"], [39, "foule"]],
  "exode": [[1, "foule"], [2, "riviere"], [3, "feu"], [5, "foule"], [12, "nuit"], [14, "mer"], [15, "lyre"], [16, "vent"], [19, "orage"], [21, "vent"], [25, "temple"], [32, "foule"], [33, "vent"], [35, "temple"]],
  "levitique": [[1, "temple"]],
  "nombres": [[1, "vent"], [6, "temple"], [7, "vent"], [10, "vent"], [22, "vent"]],
  "deuteronome": [[1, "vent"], [5, "orage"], [6, "vent"], [32, "lyre"], [34, "vent"]],
  "josue": [[1, "vent"], [3, "riviere"], [5, "vent"], [6, "bataille"], [13, "moutons"], [24, "foule"]],
  "juges": [[1, "vent"], [4, "bataille"], [5, "lyre"], [6, "moutons"], [7, "bataille"], [9, "vent"], [13, "vent"], [16, "foule"], [17, "vent"]],
  "ruth": [[1, "vent"], [2, "jardin"], [4, "foule"]],
  "1-samuel": [[1, "temple"], [4, "bataille"], [8, "foule"], [16, "moutons"], [17, "bataille"], [18, "vent"], [28, "nuit"], [31, "bataille"]],
  "2-samuel": [[1, "vent"], [5, "foule"], [6, "lyre"], [8, "bataille"], [11, "nuit"], [12, "vent"], [15, "vent"], [18, "bataille"], [22, "lyre"], [24, "vent"]],
  "1-rois": [[1, "foule"], [3, "nuit"], [4, "foule"], [5, "temple"], [10, "foule"], [12, "foule"], [17, "vent"], [18, "feu"], [19, "vent"], [20, "bataille"], [21, "vent"], [22, "bataille"]],
  "2-rois": [[1, "vent"], [2, "feu"], [3, "bataille"], [4, "vent"], [5, "riviere"], [6, "bataille"], [9, "vent"], [17, "vent"], [19, "nuit"], [22, "temple"], [25, "feu"]],
  "1-chroniques": [[1, "vent"], [10, "bataille"], [11, "foule"], [13, "lyre"], [17, "temple"], [18, "bataille"], [22, "temple"]],
  "2-chroniques": [[1, "temple"], [10, "foule"], [13, "bataille"], [15, "temple"], [20, "lyre"], [21, "vent"], [29, "temple"], [32, "bataille"], [34, "temple"], [36, "feu"]],
  "esdras": [[1, "foule"], [3, "temple"], [4, "vent"], [6, "temple"], [7, "vent"], [9, "temple"]],
  "nehemie": [[1, "nuit"], [2, "vent"], [3, "foule"], [8, "temple"], [12, "lyre"], [13, "foule"]],
  "esther": [[1, "foule"]],
  "job": [[1, "vent"], [37, "orage"], [42, "jardin"]],
  "psaumes": [[1, "lyre"]],
  "proverbes": [[1, "feu"]],
  "ecclesiaste": [[1, "vent"]],
  "cantique": [[1, "jardin"]],
  "esaie": [[1, "vent"], [6, "temple"], [7, "vent"], [9, "nuit"], [10, "vent"], [11, "jardin"], [12, "lyre"], [13, "bataille"], [24, "orage"], [35, "riviere"], [36, "bataille"], [38, "vent"], [40, "vent"], [43, "riviere"], [44, "vent"], [52, "foule"], [53, "vent"], [55, "riviere"], [56, "vent"], [60, "lyre"], [61, "vent"], [65, "jardin"]],
  "jeremie": [[1, "vent"], [4, "bataille"], [5, "vent"], [18, "feu"], [19, "vent"], [36, "feu"], [37, "vent"], [39, "feu"], [40, "vent"], [52, "feu"]],
  "lamentations": [[1, "vent"]],
  "ezechiel": [[1, "orage"], [2, "vent"], [37, "vent"], [40, "temple"], [47, "riviere"], [48, "temple"]],
  "daniel": [[1, "foule"], [3, "feu"], [4, "vent"], [5, "foule"], [6, "nuit"], [7, "vent"]],
  "osee": [[1, "vent"]], "joel": [[1, "vent"], [2, "bataille"], [3, "vent"]], "amos": [[1, "moutons"]], "abdias": [[1, "vent"]],
  "jonas": [[1, "tempete"], [2, "mer"], [3, "foule"], [4, "vent"]],
  "michee": [[1, "vent"], [5, "nuit"], [6, "vent"]], "nahum": [[1, "orage"], [2, "bataille"]], "habakuk": [[1, "vent"], [3, "orage"]], "sophonie": [[1, "vent"], [3, "lyre"]],
  "aggee": [[1, "temple"]], "zacharie": [[1, "nuit"], [3, "temple"], [9, "foule"], [10, "vent"], [14, "bataille"]], "malachie": [[1, "temple"], [4, "jardin"]],
  "matthieu": [[1, "nuit"], [3, "riviere"], [4, "vent"], [5, "foule"], [8, "mer"], [9, "foule"], [13, "mer"], [14, "tempete"], [15, "foule"], [17, "vent"], [18, "foule"], [21, "foule"], [26, "nuit"], [27, "vent"], [28, "jardin"]],
  "marc": [[1, "riviere"], [2, "foule"], [4, "tempete"], [5, "mer"], [6, "foule"], [9, "vent"], [10, "foule"], [14, "nuit"], [15, "vent"], [16, "jardin"]],
  "luc": [[1, "temple"], [2, "nuit"], [3, "riviere"], [4, "vent"], [5, "mer"], [6, "foule"], [8, "tempete"], [9, "foule"], [10, "vent"], [11, "foule"], [15, "moutons"], [16, "foule"], [19, "foule"], [22, "nuit"], [23, "vent"], [24, "jardin"]],
  "jean": [[1, "riviere"], [2, "foule"], [3, "nuit"], [4, "vent"], [5, "foule"], [6, "mer"], [7, "foule"], [10, "moutons"], [11, "vent"], [12, "foule"], [13, "nuit"], [19, "vent"], [20, "jardin"], [21, "mer"]],
  "actes": [[1, "vent"], [2, "vent"], [3, "temple"], [5, "foule"], [8, "vent"], [10, "mer"], [12, "nuit"], [13, "mer"], [14, "foule"], [16, "nuit"], [17, "foule"], [20, "mer"], [21, "foule"], [27, "tempete"], [28, "mer"]],
  "apocalypse": [[1, "mer"], [4, "temple"], [6, "orage"], [12, "orage"], [15, "lyre"], [16, "orage"], [19, "foule"], [21, "lyre"], [22, "riviere"]]
};

/* Ajustements précis pour quelques chapitres célèbres */
var AMBIANCE_CHAPITRE = {
  "psaumes-8": "nuit", "psaumes-19": "jardin", "psaumes-23": "moutons", "psaumes-29": "orage", "psaumes-42": "riviere", "psaumes-46": "riviere",
  "psaumes-65": "jardin", "psaumes-93": "mer", "psaumes-104": "jardin", "psaumes-107": "tempete", "psaumes-121": "vent", "psaumes-137": "riviere",
  "psaumes-148": "jardin", "psaumes-150": "temple", "1-corinthiens-13": "lyre", "1-corinthiens-15": "jardin", "hebreux-11": "nuit",
  "ephesiens-6": "bataille", "1-thessaloniciens-4": "vent", "2-timothee-4": "feu", "romains-8": "lyre", "philippiens-4": "jardin"
};
/* Livres sans liste : lettres et petits prophètes */
var AMBIANCE_CAT = { paul: "feu", gen: "feu", ppro: "vent" };

/* Sonnerie de cors (shofar) au début de certains chapitres */
var SHOFAR = { "josue-6": 1, "exode-19": 1, "juges-7": 1, "nombres-10": 1, "psaumes-150": 1, "psaumes-98": 1, "1-thessaloniciens-4": 1, "1-corinthiens-15": 1, "apocalypse-8": 1, "joel-2": 1 };

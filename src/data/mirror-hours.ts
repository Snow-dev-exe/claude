import versesData from './verses.json';
import { ANGELS_72, angelRankAt, angelWindow } from './angels';
import type { Verse } from './types';

export interface AngelInfo {
  name: string;
  rank: number;
  window: string;
  domains: string[];
}

export interface MirrorHour {
  hour: number;
  /** « 12:12 » */
  label: string;
  /** « 12h12 » */
  spoken: string;
  title: string;
  angel: AngelInfo;
  /** Deuxième ange pour les heures qui tombent pile sur une relève (00h00, 20h20). */
  secondAngel?: AngelInfo & { note: string };
  message: string;
  /** Le nombre dans la Bible : faits vérifiés dans le texte Segond. */
  bible: string;
  verse: Verse;
  prayer: string;
}

const DOMAINS: Record<string, string[]> = {
  Vehuiah: ['Volonté', 'Renouveau', 'Élan'],
  Mumiah: ['Fin d’un cycle', 'Renaissance'],
  Elemiah: ['Puissance divine', 'Voyages', 'Vocation'],
  Achaiah: ['Patience', 'Compréhension'],
  Aladiah: ['Grâce', 'Guérison', 'Pardon'],
  Iezalel: ['Fidélité', 'Amitié', 'Réconciliation'],
  Hekamiah: ['Loyauté', 'Droiture', 'Noblesse'],
  Leuviah: ['Mémoire', 'Intelligence', 'Patience'],
  Ieiaiel: ['Renommée', 'Chance', 'Diplomatie'],
  'Nith-Haiah': ['Sagesse', 'Révélation', 'Mystères'],
  Seheiah: ['Longévité', 'Santé', 'Prudence'],
  Lecabel: ['Talents', 'Idées', 'Solutions'],
  Lehahiah: ['Paix', 'Sérénité', 'Fidélité'],
  Aniel: ['Inspiration', 'Victoire', 'Libération'],
  Ieiazel: ['Consolation', 'Libération', 'Réconfort'],
  Veuliah: ['Prospérité', 'Paix intérieure', 'Libération'],
  Ariel: ['Révélation', 'Découvertes', 'Gratitude'],
  Vehuel: ['Élévation', 'Générosité', 'Sagesse'],
  Imamiah: ['Réparation', 'Force', 'Humilité'],
  Mebahiah: ['Consolation', 'Foi', 'Lucidité'],
  Ieialel: ['Guérison', 'Courage', 'Espoir'],
  Umabel: ['Amitié', 'Liberté', 'Détachement'],
  'Iah-Hel': ['Méditation', 'Sagesse', 'Calme'],
  Damabiah: ['Sagesse', 'Protection', 'Réussite'],
  Habuhiah: ['Santé', 'Guérison', 'Harmonie'],
  Haiaiel: ['Protection', 'Courage', 'Paix'],
};

function angel(rank: number): AngelInfo {
  const name = ANGELS_72[rank - 1];
  const w = angelWindow(rank);
  return { name, rank, window: `${w.from} – ${w.to}`, domains: DOMAINS[name] ?? [] };
}

type Text = Pick<MirrorHour, 'title' | 'message' | 'bible' | 'prayer'>;

const TEXTS: Text[] = [
  {
    title: 'Tout recommence',
    message:
      'Minuit referme un jour et en ouvre un autre. Vehuiah, premier des 72 anges, porte l’élan des nouveaux départs ; Mumiah, le dernier, referme les cycles. Ce qui t’a pesé peut s’arrêter ici : demain est une page blanche.',
    bible:
      '« Vers le milieu de la nuit, Paul et Silas priaient et chantaient les louanges de Dieu » (Actes 16:25). Même au cœur de la nuit, la louange ouvre les portes.',
    prayer: 'Seigneur, je te remets la journée qui s’achève. Fais toutes choses nouvelles en moi.',
  },
  {
    title: 'Le premier pas',
    message:
      'Le 1 est le chiffre de l’unité et du commencement. Elemiah, ange de la puissance divine, est associé à la protection des voyages et à la découverte de sa vraie voie. Une décision attend peut-être que tu fasses le premier pas.',
    bible:
      '« Écoute, Israël ! L’Éternel, notre Dieu, est le seul Éternel » (Deutéronome 6:4). Et la Bible s’ouvre sur ces mots : « Au commencement ».',
    prayer: 'Dieu créateur, guide mes premiers pas et ouvre devant moi le bon chemin.',
  },
  {
    title: 'Un même amour',
    message:
      'Le 2 parle de lien, d’alliance, de duo. Achaiah, ange de la patience, aide à comprendre ce qui semblait obscur. Une relation te demande peut-être de la douceur et de l’écoute plutôt que de la hâte.',
    bible:
      '« Deux valent mieux qu’un » (Ecclésiaste 4:9). Jésus envoyait ses disciples « deux à deux » (Marc 6:7).',
    prayer: 'Seigneur, donne-moi la patience et un cœur uni à ceux que j’aime.',
  },
  {
    title: 'Naître de nouveau',
    message:
      'Le 3 évoque la plénitude et l’harmonie. Aladiah est associé à la grâce, à la guérison et au pardon. Une blessure ancienne peut commencer à se refermer si tu acceptes de recevoir — et de donner — le pardon.',
    bible:
      'Jonas resta « trois jours et trois nuits » dans le ventre du poisson (Jonas 2:1), et le Christ est ressuscité « le troisième jour » (Luc 24:46). « La corde à trois fils ne se rompt pas facilement » (Ecclésiaste 4:12).',
    prayer: 'Père, renouvelle-moi par ta grâce. Guéris ce qui en moi a besoin de l’être.',
  },
  {
    title: 'Des fondations solides',
    message:
      'Le 4 est le chiffre de la stabilité, comme les quatre coins d’une maison. Iezalel veille sur la fidélité, l’amitié et la réconciliation. C’est le moment de reconstruire un lien ou de tenir une promesse.',
    bible:
      '« Esprit, viens des quatre vents, souffle sur ces morts, et qu’ils revivent ! » (Ézéchiel 37:9). Des quatre horizons, Dieu fait revenir la vie.',
    prayer: 'Seigneur, rends-moi fidèle dans mes amitiés et artisan de réconciliation.',
  },
  {
    title: 'Un vent de changement',
    message:
      'Le 5 annonce le mouvement et le changement. Hekamiah est l’ange de la loyauté et de la droiture. Un changement approche : avance avec un cœur droit, sans renier ce que tu crois.',
    bible:
      'Avec « cinq pains et deux poissons » (Matthieu 14:17), Jésus a nourri environ cinq mille hommes (Matthieu 14:21) : le peu remis entre ses mains devient abondance.',
    prayer: 'Seigneur, je te donne le peu que j’ai : multiplie-le selon ta volonté.',
  },
  {
    title: 'Le lieu secret',
    message:
      'Le 6 parle d’équilibre, de foyer et d’harmonie. Leuviah est associé à la mémoire, à l’intelligence et à la patience dans l’épreuve. Prends un moment de calme : une réponse peut venir dans le silence.',
    bible:
      'Au sixième jour, Dieu créa l’homme ; puis « Dieu vit tout ce qu’il avait fait et voici, cela était très bon » (Genèse 1:31).',
    prayer: 'Père, je viens dans le secret. Apaise mon cœur et parle-moi.',
  },
  {
    title: 'Demande, cherche, frappe',
    message:
      'Le 7 est le chiffre spirituel par excellence, celui de l’accomplissement. Ieiaiel est associé à la renommée, à la chance et à la diplomatie. Ce que tu demandes avec foi est entendu : ose demander.',
    bible:
      'Son œuvre achevée, Dieu « bénit le septième jour, et il le sanctifia » (Genèse 2:3). Le 7 marque la plénitude et le repos en Dieu.',
    prayer: 'Seigneur, j’ose te demander ce qui est sur mon cœur. Que ta volonté soit faite.',
  },
  {
    title: 'Une parole suffit',
    message:
      'Le 8, couché, ressemble au signe de l’infini : il évoque l’abondance et le renouveau. Nith-Haiah est l’ange de la sagesse et de la révélation des mystères. Une seule parole, une intuition, peut tout changer aujourd’hui.',
    bible:
      'Dans l’arche, « huit » personnes furent sauvées (1 Pierre 3:20). Le 8 est souvent lu comme le chiffre du nouveau commencement : le premier jour après les sept de la semaine.',
    prayer: 'Seigneur, dis seulement une parole, et mon âme sera guérie.',
  },
  {
    title: 'Suis-moi',
    message:
      'Le 9 marque la fin d’un cycle avant un nouveau départ. Seheiah est associé à la longévité, à la santé et à la prudence. Laisse partir ce qui est achevé et avance avec confiance : tu es appelé plus loin.',
    bible:
      'Le fruit de l’Esprit a neuf saveurs : « l’amour, la joie, la paix, la patience, la bonté, la bénignité, la fidélité, la douceur, la tempérance » (Galates 5:22).',
    prayer: 'Jésus, je veux te suivre. Garde-moi sur le chemin et prends soin de ma santé.',
  },
  {
    title: 'La vie en abondance',
    message:
      'Le 10 réunit le 1 et le 0 : un cycle complet et un nouveau départ. Lecabel est l’ange des talents et des idées lumineuses. Une solution se dessine : fais confiance aux dons que Dieu a mis en toi.',
    bible: 'Sur la montagne, l’Éternel écrivit sur les tables « les dix paroles » (Exode 34:28) : les dix commandements.',
    prayer: 'Seigneur, merci pour les talents que tu m’as confiés. Aide-moi à les faire fructifier.',
  },
  {
    title: 'Jamais trop tard',
    message:
      '11h11 est la plus célèbre des heures miroirs, souvent vue comme un signe d’éveil spirituel. Lehahiah est l’ange de la paix et de la sérénité. Tu es sur le bon chemin : garde confiance, la promesse s’accomplira en son temps.',
    bible:
      'Dans la parabole, le maître embauche des ouvriers « vers la onzième heure » et leur donne le même salaire qu’aux premiers (Matthieu 20:6-9). Pour Dieu, il n’est jamais trop tard.',
    prayer: 'Seigneur, je crois que tu es fidèle à tes promesses. Donne-moi ta paix en attendant.',
  },
  {
    title: 'Persévérer dans la joie',
    message:
      'Au milieu du jour, le 12 évoque l’accomplissement et l’ordre divin. Aniel est l’ange de l’inspiration, celui qui aide à sortir des cercles qui épuisent. Une situation qui tourne en rond peut enfin se dénouer : garde la joie de l’espérance.',
    bible:
      'Les « douze tribus d’Israël » (Genèse 49:28), les « douze disciples » (Matthieu 10:1) : le 12 est le chiffre du peuple de Dieu rassemblé.',
    prayer: 'Seigneur, inspire-moi. Libère-moi de ce qui tourne en rond et garde-moi dans la prière.',
  },
  {
    title: 'Le plus grand, c’est l’amour',
    message:
      'Le 13 a mauvaise réputation, mais ici il annonce une transformation. Ieiazel est l’ange de la consolation et de la libération. Après la difficulté vient le réconfort : laisse l’amour avoir le dernier mot.',
    bible:
      'Le chapitre 13 de la première lettre aux Corinthiens est le grand hymne à l’amour : « La charité est patiente, elle est pleine de bonté… » (1 Corinthiens 13:4).',
    prayer: 'Dieu d’amour, console-moi et apprends-moi à aimer comme tu aimes.',
  },
  {
    title: 'Il combat pour toi',
    message:
      'Le 14 parle d’équilibre entre l’action et le repos. Veuliah est l’ange de la prospérité et de la paix intérieure, celui qui libère de ce qui enchaîne. Tu n’as pas à tout porter seul : reste en paix, Dieu agit.',
    bible:
      'Matthieu compte « quatorze générations » d’Abraham à David, de David à l’exil, puis de l’exil au Christ (Matthieu 1:17). Dieu conduit l’histoire avec patience.',
    prayer: 'Seigneur, je te confie mon combat. Je choisis le calme et la confiance.',
  },
  {
    title: 'Appelé ami',
    message:
      'Le 15 évoque la liberté et une nouvelle compréhension. Ariel est l’ange de la révélation et des découvertes. Quelque chose va s’éclairer : accueille avec reconnaissance ce que Dieu te montre.',
    bible:
      'Au roi Ézéchias qui priait en pleurant, Dieu répondit : « J’ajouterai à tes jours quinze années » (2 Rois 20:6). La prière sincère est entendue.',
    prayer: 'Jésus, merci de m’appeler ton ami. Ouvre mes yeux sur ce que tu veux me montrer.',
  },
  {
    title: 'Le Fils du Dieu vivant',
    message:
      'Le 16 invite à l’élévation intérieure. Vehuel est l’ange de la grandeur d’âme, de la générosité et de la sagesse. Réponds avec bonté là où d’autres répondraient avec dureté.',
    bible: 'Le Psaume 16 s’ouvre sur cette prière : « Garde-moi, ô Dieu ! Car je cherche en toi mon refuge » (Psaume 16:1).',
    prayer: 'Seigneur, tu es le Christ, le Fils du Dieu vivant. Élève mon cœur et rends-le généreux.',
  },
  {
    title: 'Un ami fidèle',
    message:
      'Le 17 annonce la réussite après l’effort. Imamiah est l’ange qui aide à réparer ses erreurs et à rester fort dans l’adversité. Une main tendue, un pardon demandé, peuvent tout réparer.',
    bible:
      'Au chapitre 17 de Jean, Jésus lève les yeux au ciel et prie pour ses disciples : « Père, l’heure est venue ! » (Jean 17:1).',
    prayer: 'Seigneur, aide-moi à réparer mes erreurs avec humilité et à être un ami fidèle.',
  },
  {
    title: 'Délivré',
    message:
      'Le 18 parle de libération et de lucidité. Mebahiah est l’ange de la consolation et de la foi. Ce qui te pesait peut perdre sa force : Dieu est plus fort que ce qui t’oppresse.',
    bible:
      'Jésus a guéri une femme courbée « depuis dix-huit ans » et l’a délivrée de sa chaîne (Luc 13:11-16).',
    prayer: 'Seigneur, redresse-moi comme cette femme guérie. Je te rends grâce pour ta délivrance.',
  },
  {
    title: 'Aimer son prochain',
    message:
      'Le 19 marque l’accomplissement d’un cycle. Ieialel est l’ange de la guérison et du courage face au chagrin. Prends soin de ceux qui t’entourent, et laisse-les prendre soin de toi.',
    bible: '« Les cieux racontent la gloire de Dieu » (Psaume 19:2). Chaque soir, la création elle-même parle de lui.',
    prayer: 'Seigneur, guéris mon cœur de ses chagrins et apprends-moi à aimer mon prochain.',
  },
  {
    title: 'La joie de le voir',
    message:
      '20h20 tombe pile à la relève de deux anges. Umabel, ange de l’amitié et de la liberté intérieure, aide à ne plus ruminer le passé ; Iah-Hel, qui prend le relais à cette minute même, invite au calme et à la méditation. Ralentis, et regarde ce qui est déjà beau.',
    bible: '« Que l’Éternel t’exauce au jour de la détresse, que le nom du Dieu de Jacob te protège ! » (Psaume 20:2).',
    prayer: 'Jésus ressuscité, montre-toi à moi ce soir et remplis-moi de ta joie.',
  },
  {
    title: 'Poursuivre la justice',
    message:
      'Le 21 annonce une réussite qui se construit. Damabiah est l’ange de la sagesse et de la protection dans les tempêtes. Persévère dans le bien : ce que tu sèmes avec bonté portera du fruit.',
    bible:
      'Au chapitre 21 de Jean, Jésus ressuscité demande trois fois à Pierre : « m’aimes-tu ? », puis lui confie : « Pais mes brebis » (Jean 21:17).',
    prayer: 'Seigneur, garde-moi dans les tempêtes et fais de moi un semeur de bonté.',
  },
  {
    title: 'Garder sa Parole',
    message:
      '22h22 est souvent lue comme un appel à l’harmonie et à l’équilibre. Habuhiah est l’ange de la santé et de la guérison. Avant la nuit, dépose tes soucis et garde une parole de Dieu dans ton cœur.',
    bible:
      'Le Psaume 22 commence par le cri que Jésus reprendra sur la croix : « Mon Dieu ! Mon Dieu ! Pourquoi m’as-tu abandonné ? » (Psaume 22:2 ; Matthieu 27:46)… et il s’achève dans la louange.',
    prayer: 'Seigneur, je dépose devant toi cette journée. Garde mon corps et mon âme.',
  },
  {
    title: 'Un Dieu proche',
    message:
      'La dernière heure miroir de la journée. Haiaiel est l’ange de la protection divine et du courage. Où que tu sois et quoi que tu traverses, tu n’es pas seul : Dieu est proche, même quand il semble loin.',
    bible: 'Le Psaume 23 : « L’Éternel est mon berger : je ne manquerai de rien » (Psaume 23:1). Le psaume de la confiance, pour s’endormir en paix.',
    prayer: 'Seigneur, sois mon berger cette nuit. Je m’endors sous ta protection.',
  },
];

const mirrorVerses = versesData.mirror as Record<string, Verse>;

export const MIRROR_HOURS: MirrorHour[] = TEXTS.map((t, hour) => {
  const hh = String(hour).padStart(2, '0');
  const rank = angelRankAt(hour, hour);
  const entry: MirrorHour = {
    hour,
    label: `${hh}:${hh}`,
    spoken: `${hh}h${hh}`,
    ...t,
    angel: angel(rank),
    verse: mirrorVerses[hh],
  };
  if (hour === 0) {
    entry.secondAngel = { ...angel(72), note: 'Son temps s’achève à minuit' };
  }
  if (hour === 20) {
    // 20h20 : Umabel (20h00–20h20) est l'ange cité par la tradition ; Iah-Hel prend le relais.
    entry.angel = angel(61);
    entry.secondAngel = { ...angel(62), note: 'Prend le relais à 20h20' };
  }
  return entry;
});

export function mirrorHour(hour: number): MirrorHour {
  return MIRROR_HOURS[((hour % 24) + 24) % 24];
}

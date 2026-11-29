export type AthletePowerId =
  | 'alchimiste'
  | 'baba-yaga'
  | 'banane'
  | 'bouche'
  | 'captaine-passe'
  | 'centaure'
  | 'chenille'
  | 'cinquieme-roue'
  | 'coach'
  | 'dirigeable'
  | 'docteur-fusee'
  | 'duelliste'
  | 'endormimie'
  | 'genie'
  | 'gros-bebe'
  | 'gros-fetard'
  | 'grouille-grenouille'
  | 'guy-bolles'
  | 'hyenarquoise'
  | 'hypnotiseur'
  | 'imichateur'
  | 'jumeau'
  | 'larbin'
  | 'lievrapide'
  | 'magicien'
  | 'marchand-deambulant'
  | 'oeuf'
  | 'poisson-ventouse'
  | 'pompon'
  | 'romantique'
  | 'sac-a-puces'
  | 'sisyphe'
  | 'slime'
  | 'tatillon'
  | 'tong'
  | 'tremplin-devin';

export interface AthleteDefinition {
  id: string;
  powerId: AthletePowerId;
  name: string;
  power: string;
  imageUrl: string;
}

const ILLUSTRATION_BASE_URL = 'https://iello.fr/wp-content/uploads/2026/07/';

function illustration(fileName: string): string {
  return `${ILLUSTRATION_BASE_URL}${fileName}`;
}

export const ATHLETES = [
  {
    id: 'alchimiste',
    powerId: 'alchimiste',
    name: 'Alchimiste',
    power: 'Lorsque j’obtiens un 1 ou un 2 pour mon déplacement principal, je peux me déplacer de 4 cases à la place.',
    imageUrl: illustration('Alchimiste-300x300.png'),
  },
  {
    id: 'baba-yaga',
    powerId: 'baba-yaga',
    name: 'Baba Yaga',
    power: 'Je fais trébucher tout Athlète qui s’arrête sur ma case, ou déjà présent sur la case où je m’arrête.',
    imageUrl: illustration('Baba-Yaga-300x300.png'),
  },
  {
    id: 'banane',
    powerId: 'banane',
    name: 'Banane',
    power: 'Je fais trébucher tout Athlète qui me dépasse.',
    imageUrl: illustration('Banane-300x300.png'),
  },
  {
    id: 'bouche',
    powerId: 'bouche',
    name: 'B.O.U.C.H.E.',
    power: 'Lorsque je m’arrête sur une case occupée par un seul autre Athlète, celui-ci est éliminé de la course.',
    imageUrl: illustration('B.O.U.C.H.E-300x300.png'),
  },
  {
    id: 'captaine-passe',
    powerId: 'captaine-passe',
    name: 'Cap’taine Passe',
    power: 'Lorsqu’un Athlète obtient un 1 pour son déplacement principal, je suis le suivant à jouer.',
    imageUrl: illustration('Captaine-Passe-300x300.png'),
  },
  {
    id: 'centaure',
    powerId: 'centaure',
    name: 'Centaure',
    power: 'Lorsque je dépasse un Athlète, il recule de 2 cases.',
    imageUrl: illustration('Centaure-300x300.png'),
  },
  {
    id: 'chenille',
    powerId: 'chenille',
    name: 'Chenille',
    power: 'Lorsqu’un autre Athlète obtient un 1 pour son déplacement principal, il ne l’effectue pas et j’avance de 1 case.',
    imageUrl: illustration('Chenille-300x300.png'),
  },
  {
    id: 'cinquieme-roue',
    powerId: 'cinquieme-roue',
    name: 'Cinquième Roue',
    power: 'Au début de mon tour, je peux me téléporter sur n’importe quelle case occupée par exactement 2 Athlètes.',
    imageUrl: illustration('Cinquieme-Roue-300x300.png'),
  },
  {
    id: 'coach',
    powerId: 'coach',
    name: 'Coach',
    power: 'Tous les Athlètes sur ma case, moi compris, gagnent un effet +1 pour leur déplacement principal.',
    imageUrl: illustration('Coach-300x300.png'),
  },
  {
    id: 'dirigeable',
    powerId: 'dirigeable',
    name: 'Dirigeable',
    power: 'Lorsque je commence mon tour avant le deuxième virage de la piste, je gagne +3 pour mon déplacement principal. Dans ce virage ou après, je subis −1.',
    imageUrl: illustration('Dirigeable-300x300.png'),
  },
  {
    id: 'docteur-fusee',
    powerId: 'docteur-fusee',
    name: 'Docteur Fusée',
    power: 'Lorsque je lance le dé pour mon déplacement principal, je peux avancer du double du résultat. Si je le fais, je trébuche.',
    imageUrl: illustration('Docteur-Fusee-300x300.png'),
  },
  {
    id: 'duelliste',
    powerId: 'duelliste',
    name: 'Duelliste',
    power: 'Chaque fois qu’un Athlète partage ma case, je peux provoquer un duel. Nous lançons un dé ; le plus grand résultat avance de 2 cases. En cas d’égalité, j’avance.',
    imageUrl: illustration('Duelliste-300x300.png'),
  },
  {
    id: 'endormimie',
    powerId: 'endormimie',
    name: 'Endormimie',
    power: 'Au début de mon tour, je gagne un jeton Bronze « 1 point » si je suis seule en dernière position.',
    imageUrl: illustration('Endormimie-300x300.png'),
  },
  {
    id: 'genie',
    powerId: 'genie',
    name: 'Génie',
    power: 'Je peux prédire le résultat de mon déplacement principal. Si ma prédiction est correcte, je rejoue à la fin de mon tour.',
    imageUrl: illustration('Genie-300x300.png'),
  },
  {
    id: 'gros-bebe',
    powerId: 'gros-bebe',
    name: 'Gros Bébé',
    power: 'Personne ne peut partager ma case, sauf sur le Départ. Un Athlète qui devrait partager ma case recule sur la case juste derrière moi.',
    imageUrl: illustration('Gros-Bebe-300x300.png'),
  },
  {
    id: 'gros-fetard',
    powerId: 'gros-fetard',
    name: 'Gros Fêtard',
    power: 'Au début de mon tour, tous les Athlètes se déplacent simultanément d’1 case vers moi. Chaque autre Athlète sur ma case ajoute +1 à mon déplacement principal.',
    imageUrl: illustration('Gros-Fetard-300x300.png'),
  },
  {
    id: 'grouille-grenouille',
    powerId: 'grouille-grenouille',
    name: 'Grouille-Grenouille',
    power: 'Lorsque je me déplace, je saute les cases occupées par d’autres Athlètes.',
    imageUrl: illustration('Grouille-Grenouille-300x300.png'),
  },
  {
    id: 'guy-bolles',
    powerId: 'guy-bolles',
    name: 'Guy Bolles',
    power: 'Je peux choisir de ne pas lancer le dé pour mon déplacement principal et d’avancer de 5 cases à la place.',
    imageUrl: illustration('Guy-Bolles-300x300.png'),
  },
  {
    id: 'hyenarquoise',
    powerId: 'hyenarquoise',
    name: 'Hyénarquoise',
    power: 'Lorsqu’un Athlète finit son tour à 1 case ou moins de sa case de départ, j’avance de 2 cases.',
    imageUrl: illustration('Hyenarquoise-300x300.png'),
  },
  {
    id: 'hypnotiseur',
    powerId: 'hypnotiseur',
    name: 'Hypnotiseur',
    power: 'Au début de mon tour, je peux téléporter un Athlète sur ma case.',
    imageUrl: illustration('Hypnotiseur-300x300.png'),
  },
  {
    id: 'imichateur',
    powerId: 'imichateur',
    name: 'Imichateur',
    power: 'Je copie le pouvoir de l’Athlète actuellement en tête. En cas d’égalité en tête, je choisis lequel copier.',
    imageUrl: illustration('Imichateur-300x300.png'),
  },
  {
    id: 'jumeau',
    powerId: 'jumeau',
    name: 'Jumeau',
    power: 'Avant la course, je peux choisir le pouvoir d’un Athlète ayant remporté une course précédente.',
    imageUrl: illustration('Jumeau-300x300.png'),
  },
  {
    id: 'larbin',
    powerId: 'larbin',
    name: 'Larbin',
    power: 'Lorsqu’un autre Athlète obtient un 6 pour son déplacement principal, j’avance de 2 cases avant lui.',
    imageUrl: illustration('Larbin-300x300.png'),
  },
  {
    id: 'lievrapide',
    powerId: 'lievrapide',
    name: 'Lièvrapide',
    power: 'Je gagne +2 pour mon déplacement principal. Si je commence mon tour seul en tête, je ne l’effectue pas.',
    imageUrl: illustration('Lievrapide-300x300.png'),
  },
  {
    id: 'magicien',
    powerId: 'magicien',
    name: 'Magicien',
    power: 'Je peux relancer le dé de mon déplacement principal une ou deux fois.',
    imageUrl: illustration('Magicien-300x300.png'),
  },
  {
    id: 'marchand-deambulant',
    powerId: 'marchand-deambulant',
    name: 'Marchand Déambulant',
    power: 'Chaque Athlète peut relancer une fois le dé de son déplacement principal par tour. Lorsque c’est un autre Athlète, j’avance d’1 case avant le nouveau lancer.',
    imageUrl: illustration('Marchand-Deambulant-300x300.png'),
  },
  {
    id: 'oeuf',
    powerId: 'oeuf',
    name: 'Œuf',
    power: 'Avant la course, piochez 3 Athlètes et choisissez un pouvoir à copier.',
    imageUrl: illustration('OEuf-1-300x300.png'),
  },
  {
    id: 'poisson-ventouse',
    powerId: 'poisson-ventouse',
    name: 'Poisson-Ventouse',
    power: 'Lorsqu’un Athlète sur ma case se déplace, je peux le suivre jusqu’à sa nouvelle case.',
    imageUrl: illustration('Poisson-Ventouse-1-300x300.png'),
  },
  {
    id: 'pompon',
    powerId: 'pompon',
    name: 'Pompon',
    power: 'Au début de mon tour, je peux faire avancer de 2 cases le ou les Athlètes en dernière position. Si je le fais, j’avance d’1 case.',
    imageUrl: illustration('Pompon-1-300x300.png'),
  },
  {
    id: 'romantique',
    powerId: 'romantique',
    name: 'Romantique',
    power: 'Lorsqu’un Athlète s’arrête sur une case où se trouve un seul autre Athlète, j’avance de 2 cases.',
    imageUrl: illustration('Romantique-1-300x300.png'),
  },
  {
    id: 'sac-a-puces',
    powerId: 'sac-a-puces',
    name: 'Sac-à-Puces',
    power: 'Lorsque le pouvoir d’un autre Athlète se déclenche, j’avance d’1 case.',
    imageUrl: illustration('Sac-a-Puces-300x300.png'),
  },
  {
    id: 'sisyphe',
    powerId: 'sisyphe',
    name: 'Sisyphe',
    power: 'Avant la course, je gagne 4 points Bronze. Lorsque j’obtiens un 6 pour mon déplacement principal, je me téléporte au Départ et perds 1 point.',
    imageUrl: illustration('Sisyphe-300x300.png'),
  },
  {
    id: 'slime',
    powerId: 'slime',
    name: 'Slime',
    power: 'Durant toute la course, tous les autres Athlètes subissent −1 pour leurs déplacements principaux.',
    imageUrl: illustration('Slime-300x300.png'),
  },
  {
    id: 'tatillon',
    powerId: 'tatillon',
    name: 'Tatillon',
    power: 'Les autres Athlètes ne peuvent franchir la ligne d’arrivée qu’en avançant exactement la distance nécessaire. Sinon, ils ne bougent pas.',
    imageUrl: illustration('Tatillon-300x300.png'),
  },
  {
    id: 'tong',
    powerId: 'tong',
    name: 'Tong',
    power: 'Je peux choisir de ne pas lancer le dé et d’échanger instantanément ma place avec celle d’un autre Athlète.',
    imageUrl: illustration('Tong-300x300.png'),
  },
  {
    id: 'tremplin-devin',
    powerId: 'tremplin-devin',
    name: 'Tremplin-Devin',
    power: 'Au début de mon premier tour, je prédis qui va gagner. Si ma prédiction se réalise, la course prend fin immédiatement et je termine deuxième.',
    imageUrl: illustration('Tremplin-Devin-300x300.png'),
  },
] as const satisfies readonly AthleteDefinition[];

export type AthleteId = (typeof ATHLETES)[number]['id'];
export type Athlete = (typeof ATHLETES)[number];

export function findAthlete(id: string): Athlete | undefined {
  return ATHLETES.find((athlete) => athlete.id === id);
}

import type {
  GameMap,
  MapId,
  MapObstacle,
  MapThemeId,
  Point,
} from './types'

const obstacle = (
  x: number,
  y: number,
  width: number,
  height: number,
): MapObstacle => ({ x, y, width, height })

function map(
  id: MapId,
  order: number,
  name: string,
  description: string,
  themeId: MapThemeId,
  paths: readonly (readonly Point[])[],
  obstacles: readonly MapObstacle[],
  chapter: GameMap['chapter'] = 'chapter1',
): GameMap {
  return {
    id,
    chapter,
    order,
    width: 1000,
    height: 600,
    name,
    description,
    themeId,
    paths,
    obstacles,
  }
}

export const MAPS: readonly GameMap[] = [
  map(
    'tutorial',
    0,
    'Tutoriel',
    'Apprenez à calculer, placer des tours et protéger la base.',
    'tutorial-paper',
    [[{ x: 40, y: 300 }, { x: 260, y: 300 }, { x: 260, y: 180 }, { x: 520, y: 180 }, { x: 520, y: 420 }, { x: 780, y: 420 }, { x: 960, y: 300 }]],
    [obstacle(400, 40, 180, 70)],
    'tutorial',
  ),
  map(
    'chapter1-01',
    1,
    'Cahier Seyès',
    'Défendez un tracé en S sur les grands carreaux.',
    'seyes-notebook',
    [[{ x: 30, y: 120 }, { x: 280, y: 120 }, { x: 280, y: 480 }, { x: 650, y: 480 }, { x: 650, y: 160 }, { x: 970, y: 160 }]],
    [obstacle(90, 300, 70, 18), obstacle(820, 350, 78, 42)],
  ),
  map(
    'chapter1-02',
    2,
    'Tableau Noir',
    'Un zigzag tracé à la craie traverse le tableau.',
    'chalkboard',
    [[{ x: 25, y: 500 }, { x: 190, y: 100 }, { x: 370, y: 500 }, { x: 560, y: 100 }, { x: 750, y: 500 }, { x: 970, y: 140 }]],
    [obstacle(350, 40, 250, 25), obstacle(790, 70, 100, 45)],
  ),
  map(
    'chapter1-03',
    3,
    'Bureau d’Écolier',
    'Un détour boucle autour des fournitures du bureau.',
    'school-desk',
    [[{ x: 20, y: 300 }, { x: 220, y: 300 }, { x: 220, y: 110 }, { x: 700, y: 110 }, { x: 700, y: 490 }, { x: 420, y: 490 }, { x: 420, y: 300 }, { x: 970, y: 300 }]],
    [obstacle(330, 205, 250, 24), obstacle(800, 230, 80, 80)],
  ),
  map(
    'chapter1-04',
    4,
    'Salle de Classe',
    'Des virages serrés serpentent entre les tables.',
    'classroom',
    [[{ x: 20, y: 80 }, { x: 300, y: 80 }, { x: 300, y: 220 }, { x: 70, y: 220 }, { x: 70, y: 380 }, { x: 450, y: 380 }, { x: 450, y: 520 }, { x: 970, y: 520 }]],
    [obstacle(400, 70, 120, 55), obstacle(600, 235, 120, 55), obstacle(740, 70, 120, 55)],
  ),
  map(
    'chapter1-05',
    5,
    'Cour de Récré',
    'Suivez la marelle et ses grands croisements.',
    'playground',
    [[{ x: 20, y: 300 }, { x: 220, y: 300 }, { x: 220, y: 90 }, { x: 510, y: 90 }, { x: 510, y: 510 }, { x: 780, y: 510 }, { x: 780, y: 300 }, { x: 970, y: 300 }]],
    [obstacle(330, 165, 80, 80), obstacle(630, 350, 80, 80)],
  ),
  map(
    'chapter1-06',
    6,
    'Cantine',
    'Deux entrées se rejoignent dans un couloir carrelé.',
    'cafeteria-tiles',
    [
      [{ x: 20, y: 120 }, { x: 250, y: 120 }, { x: 480, y: 300 }, { x: 760, y: 300 }, { x: 970, y: 480 }],
      [{ x: 20, y: 480 }, { x: 250, y: 480 }, { x: 480, y: 300 }, { x: 760, y: 300 }, { x: 970, y: 480 }],
    ],
    [obstacle(340, 70, 90, 70), obstacle(580, 420, 90, 70), obstacle(800, 100, 120, 50)],
  ),
  map(
    'chapter1-07',
    7,
    'CDI / Bibliothèque',
    'Un long labyrinthe serpente entre les rayonnages.',
    'library-shelves',
    [[{ x: 20, y: 100 }, { x: 900, y: 100 }, { x: 900, y: 230 }, { x: 100, y: 230 }, { x: 100, y: 370 }, { x: 900, y: 370 }, { x: 900, y: 500 }, { x: 970, y: 500 }]],
    [obstacle(250, 35, 100, 35), obstacle(520, 285, 100, 35), obstacle(250, 425, 100, 35)],
  ),
  map(
    'chapter1-08',
    8,
    'Labo de Sciences',
    'Deux voies passent autour de la paillasse Labo-118.',
    'science-lab',
    [
      [{ x: 20, y: 110 }, { x: 300, y: 110 }, { x: 470, y: 230 }, { x: 760, y: 230 }, { x: 970, y: 430 }],
      [{ x: 20, y: 490 }, { x: 300, y: 490 }, { x: 470, y: 370 }, { x: 760, y: 370 }, { x: 970, y: 430 }],
    ],
    [obstacle(440, 265, 150, 70), obstacle(660, 80, 50, 70), obstacle(660, 450, 50, 70)],
  ),
  map(
    'chapter1-09',
    9,
    'Gymnase',
    'De larges courbes rapides suivent les lignes du terrain.',
    'gymnasium-court',
    [[{ x: 20, y: 300 }, { x: 180, y: 100 }, { x: 400, y: 100 }, { x: 570, y: 300 }, { x: 760, y: 500 }, { x: 970, y: 300 }]],
    [obstacle(450, 420, 80, 80), obstacle(60, 260, 30, 80), obstacle(910, 260, 30, 80)],
  ),
  map(
    'chapter1-10',
    10,
    'Salle d’Examen',
    'Un tracé court et tendu mène au boss final.',
    'exam-paper',
    [[{ x: 20, y: 520 }, { x: 250, y: 520 }, { x: 250, y: 400 }, { x: 500, y: 400 }, { x: 500, y: 200 }, { x: 750, y: 200 }, { x: 750, y: 80 }, { x: 970, y: 80 }]],
    [obstacle(80, 120, 120, 170), obstacle(820, 310, 120, 170)],
  ),
]

export const MAPS_BY_ID: Readonly<Record<MapId, GameMap>> = Object.fromEntries(
  MAPS.map((entry) => [entry.id, entry]),
) as Readonly<Record<MapId, GameMap>>

export const TUTORIAL_MAP = MAPS_BY_ID.tutorial
export const CAMPAIGN_MAPS = MAPS.filter((entry) => entry.chapter === 'chapter1')

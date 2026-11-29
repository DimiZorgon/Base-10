import type {
  TowerFamily,
  TowerFamilyId,
  UpgradeNode,
  UpgradePathId,
  TowerOperator,
} from './types'

type UpgradeDefinition = {
  name: string
  description: string
  xpCost: number
  operatorsUnlocked?: readonly TowerOperator[]
  unlocksParentheses?: boolean
}

type UpgradeDefinitions = readonly [
  UpgradeDefinition,
  UpgradeDefinition,
  UpgradeDefinition,
  UpgradeDefinition,
  UpgradeDefinition,
]

function createPath(
  family: TowerFamilyId,
  path: UpgradePathId,
  definitions: UpgradeDefinitions,
): readonly [UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode] {
  const createNode = (
    definition: UpgradeDefinition,
    tier: UpgradeNode['tier'],
  ): UpgradeNode => ({
    id: `${family}:${path}:${tier}`,
    family,
    path,
    tier,
    name: definition.name,
    description: definition.description,
    xpCost: definition.xpCost,
    operatorsUnlocked: definition.operatorsUnlocked ?? [],
    unlocksParentheses: definition.unlocksParentheses ?? false,
  })

  return [
    createNode(definitions[0], 1),
    createNode(definitions[1], 2),
    createNode(definitions[2], 3),
    createNode(definitions[3], 4),
    createNode(definitions[4], 5),
  ]
}

const ADD: TowerFamily = {
  id: 'add',
  name: 'Tour Addition',
  operator: '+',
  color: '#3AA66B',
  cost: 90,
  range: 150,
  cooldownMs: 1200,
  upgrades: [
    createPath('add', 'A', [
      { name: 'Crayon affûté', description: 'Augmente légèrement la cadence.', xpCost: 0 },
      { name: 'Longue règle', description: 'Augmente la portée.', xpCost: 20 },
      { name: 'Double trait', description: 'Peut viser deux cibles proches.', xpCost: 45 },
      { name: 'Rafale de sommes', description: 'Réduit deux additions par attaque.', xpCost: 80 },
      { name: 'Maître de la somme', description: 'Cadence et portée maximales.', xpCost: 130 },
    ]),
    createPath('add', 'B', [
      { name: 'Tables de multiplication', description: 'Débloque ×.', xpCost: 0, operatorsUnlocked: ['×'] },
      { name: 'Calcul hybride', description: 'Maîtrise + et ×.', xpCost: 25, operatorsUnlocked: ['×'] },
      { name: 'Produit rapide', description: 'Accélère les réductions ×.', xpCost: 55, operatorsUnlocked: ['×'] },
      { name: 'Double produit', description: 'Enchaîne deux réductions ×.', xpCost: 95, operatorsUnlocked: ['×'] },
      { name: 'Usine à produits', description: 'Expertise ultime en multiplication.', xpCost: 150, operatorsUnlocked: ['×'] },
    ]),
    createPath('add', 'C', [
      { name: 'Carrés parfaits', description: 'Débloque les puissances.', xpCost: 0, operatorsUnlocked: ['^'] },
      { name: 'Parenthèses', description: 'Compresse un groupe parenthésé.', xpCost: 30, operatorsUnlocked: ['^', '()'], unlocksParentheses: true },
      { name: 'Entraide', description: 'Accélère les tours voisines.', xpCost: 60, operatorsUnlocked: ['^', '()'], unlocksParentheses: true },
      { name: 'Spécialiste des boss', description: 'Réduit plus vite les calculs des boss.', xpCost: 100, operatorsUnlocked: ['^', '()'], unlocksParentheses: true },
      { name: 'Super-exposant', description: 'Maîtrise absolue des puissances.', xpCost: 160, operatorsUnlocked: ['^', '()'], unlocksParentheses: true },
    ]),
  ],
}

const SUB: TowerFamily = {
  id: 'sub',
  name: 'Tour Soustraction',
  operator: '-',
  color: '#4285D4',
  cost: 100,
  range: 145,
  cooldownMs: 1350,
  upgrades: [
    createPath('sub', 'A', [
      { name: 'Stylo précis', description: 'Augmente légèrement la portée.', xpCost: 0 },
      { name: 'Encre ralentie', description: 'Ralentit les billes touchées.', xpCost: 20 },
      { name: 'Encre éclaboussée', description: 'Peut atteindre plusieurs cibles.', xpCost: 45 },
      { name: 'Perce-tank', description: 'Traverse les calculs résistants.', xpCost: 80 },
      { name: 'Maître de la différence', description: 'Cadence et contrôle maximaux.', xpCost: 130 },
    ]),
    createPath('sub', 'B', [
      { name: 'Partage équitable', description: 'Débloque ÷.', xpCost: 0, operatorsUnlocked: ['÷'] },
      { name: 'Calcul hybride', description: 'Maîtrise - et ÷.', xpCost: 25, operatorsUnlocked: ['÷'] },
      { name: 'Anti-diviseur', description: 'Neutralise les séparations.', xpCost: 55, operatorsUnlocked: ['÷'] },
      { name: 'Fractions simplifiées', description: 'Accélère la réduction des fractions.', xpCost: 95, operatorsUnlocked: ['÷'] },
      { name: 'Maître des quotients', description: 'Expertise ultime en division.', xpCost: 150, operatorsUnlocked: ['÷'] },
    ]),
    createPath('sub', 'C', [
      { name: 'Racine carrée', description: 'Débloque √.', xpCost: 0, operatorsUnlocked: ['√'] },
      { name: 'Parenthèses', description: 'Compresse un groupe parenthésé.', xpCost: 30, operatorsUnlocked: ['√', '()'], unlocksParentheses: true },
      { name: 'Onde de choc', description: 'Affecte les ennemis proches.', xpCost: 60, operatorsUnlocked: ['√', '()'], unlocksParentheses: true },
      { name: 'Contrôle des boss', description: 'Ralentit davantage les boss.', xpCost: 100, operatorsUnlocked: ['√', '()'], unlocksParentheses: true },
      { name: 'Radical suprême', description: 'Maîtrise absolue des racines.', xpCost: 160, operatorsUnlocked: ['√', '()'], unlocksParentheses: true },
    ]),
  ],
}

const EQ: TowerFamily = {
  id: 'eq',
  name: 'Tour Égalité',
  operator: '=',
  color: '#E1A925',
  cost: 160,
  range: 125,
  cooldownMs: 1600,
  upgrades: [
    createPath('eq', 'A', [
      { name: 'Tampon neuf', description: 'Valide plus rapidement.', xpCost: 0 },
      { name: 'Grand compas', description: 'Augmente la portée.', xpCost: 25 },
      { name: 'Double tampon', description: 'Valide deux billes proches.', xpCost: 55 },
      { name: 'Arbitre éclair', description: 'Validation quasi instantanée.', xpCost: 95 },
      { name: 'Arbitre absolu', description: 'Validation automatique suprême.', xpCost: 150 },
    ]),
    createPath('eq', 'B', [
      { name: 'Porte-monnaie', description: 'Augmente les récompenses.', xpCost: 0 },
      { name: 'Combo protégé', description: 'Préserve les séries.', xpCost: 25 },
      { name: 'XP bonus', description: 'Augmente pièces et XP.', xpCost: 55 },
      { name: 'Multi-validation', description: 'Valide les réponses identiques.', xpCost: 95 },
      { name: 'Banque de craie', description: 'Récompenses maximales.', xpCost: 150 },
    ]),
    createPath('eq', 'C', [
      { name: 'Relatifs acceptés', description: 'Valide les résultats négatifs.', xpCost: 0 },
      { name: 'Fractions acceptées', description: 'Valide les résultats rationnels.', xpCost: 30 },
      { name: 'Urgence calculée', description: 'Résout les calculs simples à deux termes.', xpCost: 65 },
      { name: 'Coup de grâce', description: 'Renforce la validation des boss.', xpCost: 105 },
      { name: 'Théorème ultime', description: 'Le tampon légendaire.', xpCost: 165 },
    ]),
  ],
}

export const TOWER_FAMILIES: Readonly<Record<TowerFamilyId, TowerFamily>> = {
  add: ADD,
  sub: SUB,
  eq: EQ,
}

export const TOWER_UPGRADE_NODES: readonly UpgradeNode[] = Object.values(
  TOWER_FAMILIES,
).flatMap((tower) => tower.upgrades.flatMap((path) => [...path]))

export const TOWER_UPGRADE_TRANSLATIONS_EN: Readonly<
  Record<UpgradeNode['id'], { readonly name: string; readonly description: string }>
> = {
  'add:A:1': { name: 'Sharp pencil', description: 'Slightly increases the fire rate.' },
  'add:A:2': { name: 'Long ruler', description: 'Increases range.' },
  'add:A:3': { name: 'Double stroke', description: 'Can target two nearby enemies.' },
  'add:A:4': { name: 'Sum burst', description: 'Reduces two additions per attack.' },
  'add:A:5': { name: 'Sum master', description: 'Maximum fire rate and range.' },
  'add:B:1': { name: 'Multiplication tables', description: 'Unlocks ×.' },
  'add:B:2': { name: 'Hybrid calculation', description: 'Uses + and ×.' },
  'add:B:3': { name: 'Fast product', description: 'Speeds up × reductions.' },
  'add:B:4': { name: 'Double product', description: 'Chains two × reductions.' },
  'add:B:5': { name: 'Product factory', description: 'Ultimate multiplication expertise.' },
  'add:C:1': { name: 'Perfect squares', description: 'Unlocks powers.' },
  'add:C:2': { name: 'Parentheses', description: 'Compresses a parenthesized group.' },
  'add:C:3': { name: 'Teamwork', description: 'Speeds up nearby towers.' },
  'add:C:4': { name: 'Boss specialist', description: 'Reduces boss calculations faster.' },
  'add:C:5': { name: 'Super exponent', description: 'Mastery of powers.' },
  'sub:A:1': { name: 'Precise pen', description: 'Slightly increases range.' },
  'sub:A:2': { name: 'Slowing ink', description: 'Slows hit enemies.' },
  'sub:A:3': { name: 'Ink splash', description: 'Can hit multiple targets.' },
  'sub:A:4': { name: 'Tank piercer', description: 'Pierces resistant calculations.' },
  'sub:A:5': { name: 'Difference master', description: 'Maximum fire rate and control.' },
  'sub:B:1': { name: 'Fair share', description: 'Unlocks ÷.' },
  'sub:B:2': { name: 'Hybrid calculation', description: 'Uses - and ÷.' },
  'sub:B:3': { name: 'Splitter counter', description: 'Prevents splitters from splitting.' },
  'sub:B:4': { name: 'Simplified fractions', description: 'Speeds up fraction reduction.' },
  'sub:B:5': { name: 'Quotient master', description: 'Ultimate division expertise.' },
  'sub:C:1': { name: 'Square root', description: 'Unlocks √.' },
  'sub:C:2': { name: 'Parentheses', description: 'Compresses a parenthesized group.' },
  'sub:C:3': { name: 'Shockwave', description: 'Affects nearby enemies.' },
  'sub:C:4': { name: 'Boss control', description: 'Slows bosses more.' },
  'sub:C:5': { name: 'Supreme radical', description: 'Mastery of square roots.' },
  'eq:A:1': { name: 'Fresh stamp', description: 'Validates faster.' },
  'eq:A:2': { name: 'Large compass', description: 'Increases range.' },
  'eq:A:3': { name: 'Double stamp', description: 'Validates two nearby enemies.' },
  'eq:A:4': { name: 'Instant referee', description: 'Near-instant validation.' },
  'eq:A:5': { name: 'Absolute referee', description: 'Supreme automatic validation.' },
  'eq:B:1': { name: 'Coin purse', description: 'Increases rewards.' },
  'eq:B:2': { name: 'Protected combo', description: 'Preserves combo streaks.' },
  'eq:B:3': { name: 'Bonus XP', description: 'Increases coins and XP.' },
  'eq:B:4': { name: 'Multi-validation', description: 'Validates identical answers.' },
  'eq:B:5': { name: 'Chalk bank', description: 'Maximum rewards.' },
  'eq:C:1': { name: 'Negative values accepted', description: 'Validates negative results.' },
  'eq:C:2': { name: 'Fractions accepted', description: 'Validates rational results.' },
  'eq:C:3': { name: 'Calculated emergency', description: 'Solves simple two-term calculations.' },
  'eq:C:4': { name: 'Finishing blow', description: 'Strengthens boss validation.' },
  'eq:C:5': { name: 'Ultimate theorem', description: 'The legendary stamp.' },
}

export function getUpgradeNode(
  family: TowerFamilyId,
  path: 'A' | 'B' | 'C',
  tier: 1 | 2 | 3 | 4 | 5,
): UpgradeNode {
  return TOWER_FAMILIES[family].upgrades[path.charCodeAt(0) - 65][tier - 1]
}

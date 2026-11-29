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

export function getUpgradeNode(
  family: TowerFamilyId,
  path: 'A' | 'B' | 'C',
  tier: 1 | 2 | 3 | 4 | 5,
): UpgradeNode {
  return TOWER_FAMILIES[family].upgrades[path.charCodeAt(0) - 65][tier - 1]
}

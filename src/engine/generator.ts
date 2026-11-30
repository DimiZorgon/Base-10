import {
  binaryNode,
  parenNode,
  unaryNode,
  valueNode,
  evaluateAst,
  type ExprNode,
  type BinaryOperator,
} from './ast'

export type Grade = 'primaire' | 'college' | 'lycee'
export type StudyGrade = Grade
export type EnemyClass = 'normal' | 'fast' | 'tank' | 'splitter' | 'boss'
export type ExpressionGrade = Grade

export interface GenerateExpressionOptions {
  grade: Grade
  enemyClass: EnemyClass
  waveNumber: number
  minTerms?: number
  maxTerms?: number
  seed?: number
}

function rng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

function termCount(enemyClass: EnemyClass, wave: number): number {
  if (wave <= 2) return 1
  if (wave <= 4) return enemyClass === 'fast' ? 1 : 2
  const growth = Math.max(0, Math.floor((wave - 4) / 7))
  if (enemyClass === 'fast') return Math.min(3, 1 + Math.floor(wave / 14))
  if (enemyClass === 'normal') return Math.min(4, 2 + growth)
  if (enemyClass === 'tank') return Math.min(7, 4 + growth)
  if (enemyClass === 'splitter') return Math.min(5, 3 + growth)
  return Math.min(9, 5 + growth)
}

function targetTermCount(
  enemyClass: EnemyClass,
  wave: number,
  minTerms: number | undefined,
  maxTerms: number | undefined,
  random: () => number,
): number {
  const defaultCount = termCount(enemyClass, wave)
  const min = minTerms ?? Math.min(defaultCount, maxTerms ?? defaultCount)
  const max = maxTerms ?? Math.max(defaultCount, minTerms ?? defaultCount)
  if (
    !Number.isInteger(min) ||
    !Number.isInteger(max) ||
    min < 1 ||
    max > 12 ||
    min > max
  ) {
    throw new RangeError('Term bounds must be integers between 1 and 12')
  }
  return min + Math.floor(random() * (max - min + 1))
}

export function generateExpression(
  gradeOrOptions: Grade | GenerateExpressionOptions,
  enemyClassArg: EnemyClass = 'normal',
  waveNumberArg = 1,
): ExprNode {
  const grade = typeof gradeOrOptions === 'string' ? gradeOrOptions : gradeOrOptions.grade
  const enemyClass = typeof gradeOrOptions === 'string' ? enemyClassArg : gradeOrOptions.enemyClass
  const wave = typeof gradeOrOptions === 'string' ? waveNumberArg : gradeOrOptions.waveNumber
  const options = typeof gradeOrOptions === 'string' ? undefined : gradeOrOptions
  const seed = (
    wave * 1009 +
    enemyClass.length * 101 +
    grade.length * 37 +
    (options?.seed ?? 0)
  ) >>> 0
  const random = rng(seed)
  const target = targetTermCount(
    enemyClass,
    wave,
    options?.minTerms,
    options?.maxTerms,
    random,
  )

  const initialMax = target === 1 ? 15 : 9
  let initialNum = 1 + Math.floor(random() * initialMax)
  if (grade !== 'primaire' && target === 1 && random() < 0.35) {
    initialNum = -initialNum
  }
  let node: ExprNode = valueNode(initialNum)

  // Wait 4-5 rounds before introducing multiplication/division/powers
  const allowMul = wave >= 5
  const allowDiv = wave >= 7
  const allowAdvanced = wave >= 10

  for (let i = 1; i < target; i++) {
    const n = 1 + Math.floor(random() * 9)
    let op: BinaryOperator
    const choices: BinaryOperator[] = ['+', '-']
    if (allowMul && i % 3 === 1) choices.push('*')
    if (allowDiv && i % 4 === 2) choices.push('/')
    if (allowAdvanced && grade === 'lycee' && i % 4 === 3) choices.push('^')
    op = choices[Math.floor(random() * choices.length)]

    let rightValue = n
    if (allowDiv && grade === 'lycee' && i % 5 === 4) {
      rightValue = 1 + Math.floor(random() * 4)
    }
    let right: ExprNode = allowDiv && grade === 'lycee' && i % 5 === 4
      ? binaryNode('/', valueNode(n), valueNode(rightValue))
      : valueNode(rightValue)

    if (grade === 'primaire') {
      if (op === '-') {
        const leftValue = evaluateAst(node)
        if (leftValue.num < BigInt(n) * leftValue.den) op = '+'
      }
      if (op === '/') {
        const leftValue = evaluateAst(node)
        const num = leftValue.num
        const den = leftValue.den
        if (den !== 1n || num <= 0n) op = allowMul ? '*' : '+'
        else {
          let divisor = 1n
          for (let d = 1n; d <= num; d++) if (num % d === 0n && d <= BigInt(n)) divisor = d
          right = valueNode(divisor)
        }
      }
    }

    if (allowAdvanced && grade === 'college' && i % 6 === 5) {
      op = '^'
      right = valueNode(i % 12 === 5 ? 2 : 3)
    } else if (allowAdvanced && grade !== 'primaire' && i % 7 === 6) {
      right = unaryNode('sqrt', valueNode(n * n))
    }
    node = binaryNode(op, node, right)

    if (grade === 'primaire') {
      const current = evaluateAst(node)
      if (current.num < 0n || current.den !== 1n) node = binaryNode('+', node.left, right)
    }
  }

  if (allowAdvanced && grade === 'college' && target >= 3) node = parenNode(node)
  if (allowAdvanced && grade === 'lycee' && target >= 4) node = parenNode(node)
  return node
}

export const generateExpressionForGrade = generateExpression

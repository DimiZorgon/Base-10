import {
  equals,
  formatRational,
  rational,
  rationalAdd,
  rationalDiv,
  rationalMul,
  rationalPow,
  rationalSub,
  rationalSqrt,
  reduceFraction,
  type RationalValue,
} from './rational'

export type BinaryOperator = '+' | '-' | '*' | '/' | '^'
export type UnaryOperator = 'sqrt'
export type Operation = BinaryOperator | UnaryOperator | '()'
export type AllowedOp = Operation | '+' | '-' | '*' | '/' | '^' | 'sqrt' | '×' | '÷' | '()'
export type AllowedOperation = AllowedOp
export type MathOperator = BinaryOperator | UnaryOperator

export interface ValueNode { kind: 'value'; value: RationalValue }
export interface BinaryNode { kind: 'binary'; op: BinaryOperator; left: ExprNode; right: ExprNode }
export interface UnaryNode { kind: 'unary'; op: UnaryOperator; operand: ExprNode }
export interface ParenNode { kind: 'paren'; expression: ExprNode }
export type ExprNode = ValueNode | BinaryNode | UnaryNode | ParenNode
export type AstNode = ExprNode

export function valueNode(
  num: bigint | number | string | RationalValue,
  den: bigint | number = 1,
): ValueNode {
  const r = rational(num, den)
  return { kind: 'value', value: r }
}

export function binaryNode(op: BinaryOperator, left: ExprNode, right: ExprNode): BinaryNode {
  return { kind: 'binary', op, left, right }
}

export function unaryNode(op: UnaryOperator, operand: ExprNode): UnaryNode {
  return { kind: 'unary', op, operand }
}

export function parenNode(expression: ExprNode): ParenNode {
  return { kind: 'paren', expression }
}

export function evaluateAst(node: ExprNode): RationalValue {
  switch (node.kind) {
    case 'value': return reduceFraction(node.value.num, node.value.den)
    case 'paren': return evaluateAst(node.expression)
    case 'unary': {
      const value = evaluateAst(node.operand)
      return rationalSqrt(value)
    }
    case 'binary': {
      const left = evaluateAst(node.left)
      const right = evaluateAst(node.right)
      switch (node.op) {
        case '+': return rationalAdd(left, right)
        case '-': return rationalSub(left, right)
        case '*': return rationalMul(left, right)
        case '/': return rationalDiv(left, right)
        case '^': {
          if (right.den !== 1n) throw new Error('Exponent must be an integer')
          return rationalPow(left, right.num)
        }
      }
    }
  }
}

class Parser {
  private pos = 0
  constructor(private readonly text: string) {}

  parse(): ExprNode {
    const result = this.parseAdd()
    while (this.skipSpace(), this.pos < this.text.length) throw new Error('Malformed expression')
    return result
  }

  private skipSpace() {
    while (/\s/.test(this.text[this.pos] ?? '')) this.pos++
  }

  private parseAdd(): ExprNode {
    let left = this.parseMul()
    while (true) {
      this.skipSpace()
      const ch = this.text[this.pos]
      if (ch !== '+' && ch !== '-') break
      this.pos++
      const right = this.parseMul()
      left = binaryNode(ch, left, right)
    }
    return left
  }

  private parseMul(): ExprNode {
    let left = this.parsePow()
    while (true) {
      this.skipSpace()
      const ch = this.text[this.pos]
      if (ch !== '*' && ch !== '/' && ch !== '×' && ch !== '÷') break
      this.pos++
      const op: BinaryOperator = ch === '*' || ch === '×' ? '*' : '/'
      const right = this.parsePow()
      left = binaryNode(op, left, right)
    }
    return left
  }

  private parsePow(): ExprNode {
    let left = this.parseUnary()
    this.skipSpace()
    if (this.text[this.pos] === '^') {
      this.pos++
      const right = this.parseUnary()
      left = binaryNode('^', left, right)
    } else if (this.text[this.pos] === '²') {
      this.pos++
      left = binaryNode('^', left, valueNode(2))
    } else if (this.text[this.pos] === '³') {
      this.pos++
      left = binaryNode('^', left, valueNode(3))
    }
    return left
  }

  private parseUnary(): ExprNode {
    this.skipSpace()
    if (this.text[this.pos] === '√') {
      this.pos++
      return unaryNode('sqrt', this.parseUnary())
    }
    if (this.text.startsWith('sqrt', this.pos)) {
      this.pos += 4
      return unaryNode('sqrt', this.parseUnary())
    }
    if (this.text[this.pos] === '(') {
      this.pos++
      const expression = this.parseAdd()
      this.skipSpace()
      if (this.text[this.pos] !== ')') throw new Error('Malformed expression: missing parenthesis')
      this.pos++
      return parenNode(expression)
    }
    return this.parseValue()
  }

  private parseValue(): ExprNode {
    this.skipSpace()
    const start = this.pos
    if (/^[+-]$/.test(this.text[this.pos] ?? '') || /^\d/.test(this.text[this.pos] ?? '')) {
      const signStart = this.pos
      if (this.text[this.pos] === '+' || this.text[this.pos] === '-') this.pos++
      while (/\d/.test(this.text[this.pos] ?? '')) this.pos++
      let numText = this.text.slice(signStart, this.pos)
      this.skipSpace()
      if (this.text[this.pos] === '/') {
        this.pos++
        this.skipSpace()
        const denStart = this.pos
        if (this.text[this.pos] === '+' || this.text[this.pos] === '-') this.pos++
        while (/\d/.test(this.text[this.pos] ?? '')) this.pos++
        if (denStart === this.pos) throw new Error('Malformed fraction')
        const denText = this.text.slice(denStart, this.pos)
        return valueNode(rational(numText, denText))
      }
      if (this.pos === start) throw new Error('Malformed expression')
      return valueNode(rational(numText))
    }
    throw new Error('Malformed expression')
  }
}

export function parseExpression(input: string): ExprNode {
  if (!input.trim()) throw new Error('Malformed expression')
  return new Parser(input).parse()
}
export const parseAst = parseExpression

function formatNode(node: ExprNode, parentPrecedence = 0, side: 'left' | 'right' | null = null): string {
  if (node.kind === 'value') return formatRational(node.value)
  if (node.kind === 'paren') return `(${formatNode(node.expression)})`
  if (node.kind === 'unary') return `√(${formatNode(node.operand)})`
  if (node.op === '^' && node.right.kind === 'value') {
    if (node.right.value.den === 1n && node.right.value.num === 2n) {
      return `${formatNode(node.left)}²`
    }
    if (node.right.value.den === 1n && node.right.value.num === 3n) {
      return `${formatNode(node.left)}³`
    }
  }
  const precedence = node.op === '+' || node.op === '-' ? 1 : node.op === '*' || node.op === '/' ? 2 : 3
  const symbol = node.op === '*' ? '×' : node.op === '/' ? '÷' : node.op
  let text = `${formatNode(node.left, precedence, 'left')} ${symbol} ${formatNode(node.right, precedence, 'right')}`
  if (parentPrecedence > precedence || (parentPrecedence === precedence && side === 'right' && node.op !== '+')) {
    text = `(${text})`
  }
  return text
}

export function formatAst(node: ExprNode): string {
  return formatNode(node)
}

export function countTerms(node: ExprNode): number {
  switch (node.kind) {
    case 'value': return 1
    case 'paren': return countTerms(node.expression)
    case 'unary': return countTerms(node.operand)
    case 'binary': return countTerms(node.left) + countTerms(node.right)
  }
}

function normalizeAllowed(allowedOps: readonly AllowedOp[]): Set<Operation | '×' | '÷'> {
  const set = new Set<Operation | '×' | '÷'>()
  for (const op of allowedOps) {
    if (op === '*') set.add('*')
    else if (op === '/') set.add('/')
    else if (op === '×') set.add('*')
    else if (op === '÷') set.add('/')
    else set.add(op)
  }
  return set
}

function precedence(node: ExprNode): number {
  if (node.kind === 'paren') return 4
  if (node.kind === 'unary') return 3
  if (node.kind === 'binary') return node.op === '^' ? 3 : node.op === '*' || node.op === '/' ? 2 : 1
  return 0
}

interface ReducibleCandidate {
  node: ExprNode
  priority: number
}

function candidateNodes(
  node: ExprNode,
  allowed: Set<Operation | '×' | '÷'>,
): ReducibleCandidate[] {
  const result: ReducibleCandidate[] = []
  function visit(current: ExprNode, depth: number): void {
    if (current.kind === 'paren') {
      if (
        allowed.has('()') &&
        current.expression.kind !== 'value' &&
        canEvaluate(current.expression)
      ) {
        result.push({ node: current, priority: Number.MAX_SAFE_INTEGER - depth })
      }
      visit(current.expression, depth + 1)
    } else if (current.kind === 'binary') {
      visit(current.left, depth)
      visit(current.right, depth)
      if (canEvaluate(current)) {
        result.push({ node: current, priority: depth * 10 + precedence(current) })
      }
    } else if (current.kind === 'unary') {
      if (canEvaluate(current)) {
        result.push({ node: current, priority: depth * 10 + 4 })
      }
      visit(current.operand, depth + 1)
    }
  }
  visit(node, 0)
  return result
}

function canEvaluate(node: ExprNode): boolean {
  try {
    evaluateAst(node)
    return true
  } catch (error) {
    if (
      error instanceof Error &&
      [
        'Division by zero',
        'Square root of negative rational',
        'Square root is not exact',
        'Exponent must be an integer',
      ].includes(error.message)
    ) {
      return false
    }
    throw error
  }
}

export function getReducibleNodes(node: ExprNode, allowedOps: readonly AllowedOp[]): ExprNode[] {
  const allowed = normalizeAllowed(allowedOps)
  const candidates = candidateNodes(node, allowed)
  if (candidates.length === 0) return []
  const highestPriority = Math.max(...candidates.map((candidate) => candidate.priority))
  return candidates
    .filter(({ node: candidate, priority }) => {
      if (priority !== highestPriority) return false
      if (candidate.kind === 'paren') return allowed.has('()')
      if (candidate.kind === 'binary') return allowed.has(candidate.op)
      return candidate.kind === 'unary' && allowed.has(candidate.op)
    })
    .map(({ node: candidate }) => candidate)
}

function replaceNode(root: ExprNode, target: ExprNode, replacement: ExprNode): ExprNode {
  if (root === target) return replacement
  if (root.kind === 'binary') return {
    kind: 'binary',
    op: root.op,
    left: replaceNode(root.left, target, replacement),
    right: replaceNode(root.right, target, replacement),
  }
  if (root.kind === 'unary') return { kind: 'unary', op: root.op, operand: replaceNode(root.operand, target, replacement) }
  if (root.kind === 'paren') return { kind: 'paren', expression: replaceNode(root.expression, target, replacement) }
  return root
}

export function reduceOneStep(node: ExprNode, allowedOps: readonly AllowedOp[]): ExprNode {
  const allowed = normalizeAllowed(allowedOps)
  let parenTarget: ParenNode | undefined
  function findParen(current: ExprNode): void {
    if (current.kind === 'paren') {
      parenTarget ??= current
      findParen(current.expression)
    } else if (current.kind === 'binary') { findParen(current.left); findParen(current.right) }
    else if (current.kind === 'unary') findParen(current.operand)
  }
  findParen(node)

  if (parenTarget?.expression.kind === 'value') {
    return replaceNode(node, parenTarget, parenTarget.expression)
  }
  if (parenTarget && allowed.has('()') && canEvaluate(parenTarget.expression)) {
    const value = evaluateAst(parenTarget.expression)
    return replaceNode(node, parenTarget, valueNode(value.num, value.den))
  }

  const candidates = getReducibleNodes(node, [...allowed])
  if (candidates.length === 0) return node
  const target = candidates[0]
  if (target.kind === 'paren') {
    const value = evaluateAst(target.expression)
    return replaceNode(node, target, valueNode(value.num, value.den))
  }
  if (target.kind === 'unary') {
    const value = evaluateAst(target)
    return replaceNode(node, target, valueNode(value.num, value.den))
  }
  if (target.kind === 'binary') {
    const value = evaluateAst(target)
    return replaceNode(node, target, valueNode(value.num, value.den))
  }
  return node
}

export { equals }

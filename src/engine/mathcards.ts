import type { MathOperation, MathOptions, MathQuestion, QuestionFormat } from '../data/types'

export type RandomFn = () => number

export function randInt(min: number, max: number, rng: RandomFn = Math.random): number {
  const lo = Math.ceil(Math.min(min, max))
  const hi = Math.floor(Math.max(min, max))
  return Math.floor(rng() * (hi - lo + 1)) + lo
}

export function pickRandom<T>(items: readonly T[], rng: RandomFn = Math.random): T {
  return items[Math.floor(rng() * items.length) % items.length]
}

function fmtNum(n: number): string {
  return n < 0 ? `(${n})` : String(n)
}

function formatBinaryQuestion(
  a: number,
  opSymbol: string,
  b: number,
  result: number,
  format: QuestionFormat,
): { prompt: string; answer: number } {
  if (format === 'answerFirst') {
    return {
      prompt: `? ${opSymbol} ${fmtNum(b)} = ${result}`,
      answer: a,
    }
  }
  if (format === 'answerMiddle') {
    return {
      prompt: `${fmtNum(a)} ${opSymbol} ? = ${result}`,
      answer: b,
    }
  }
  return {
    prompt: `${fmtNum(a)} ${opSymbol} ${fmtNum(b)} = ?`,
    answer: result,
  }
}

function collectEnabledOps(options: MathOptions): MathOperation[] {
  const ops: MathOperation[] = []
  if (options.allowTyping) ops.push('typing')
  if (options.allowAddition) ops.push('add')
  if (options.allowSubtraction) ops.push('sub')
  if (options.allowMultiplication) ops.push('mul')
  if (options.allowDivision) ops.push('div')
  if (options.allowOrderOfOps) ops.push('order')
  if (ops.length === 0) ops.push('add')
  return ops
}

function generateOrderOfOpsQuestion(
  options: MathOptions,
  rng: RandomFn,
): { prompt: string; answer: number } {
  const minVal = options.allowNegatives ? Math.max(-10, options.minAddend) : 1
  const maxAdd = Math.min(20, Math.max(4, options.maxAddend))
  const maxMul = Math.min(10, Math.max(3, options.maxMultiplier))
  const pattern = randInt(0, 4, rng)

  if (pattern === 0) {
    // a + b × c
    const a = randInt(minVal, maxAdd, rng)
    const b = randInt(options.allowNegatives ? -8 : 1, maxMul, rng)
    const c = randInt(1, maxMul, rng)
    return {
      prompt: `${fmtNum(a)} + ${fmtNum(b)} × ${c} = ?`,
      answer: a + b * c,
    }
  }

  if (pattern === 1) {
    // (a + b) × c
    const a = randInt(minVal, Math.min(12, maxAdd), rng)
    const b = randInt(1, Math.min(12, maxAdd), rng)
    const c = randInt(2, Math.min(9, maxMul), rng)
    return {
      prompt: `(${a} + ${b}) × ${c} = ?`,
      answer: (a + b) * c,
    }
  }

  if (pattern === 2) {
    // a × b - c
    const a = randInt(2, maxMul, rng)
    const b = randInt(2, maxMul, rng)
    const maxC = options.allowNegatives ? Math.max(10, a * b + 5) : a * b
    const c = randInt(1, Math.max(1, maxC), rng)
    return {
      prompt: `${a} × ${b} - ${c} = ?`,
      answer: a * b - c,
    }
  }

  if (pattern === 3 && options.allowDivision) {
    // (d × q) ÷ d + c
    const d = randInt(2, Math.max(2, Math.min(9, options.maxDivisor)), rng)
    const q = randInt(1, Math.max(2, Math.min(10, options.maxQuotient)), rng)
    const c = randInt(minVal, maxAdd, rng)
    return {
      prompt: `${d * q} ÷ ${d} + ${fmtNum(c)} = ?`,
      answer: q + c,
    }
  }

  // (a - b) × c (non-negative if !allowNegatives)
  const b = randInt(1, Math.min(10, maxAdd), rng)
  const a = options.allowNegatives
    ? randInt(-8, 12, rng)
    : randInt(b, b + 10, rng)
  const c = randInt(2, Math.min(9, maxMul), rng)
  return {
    prompt: `(${a} - ${b}) × ${c} = ?`,
    answer: (a - b) * c,
  }
}

export function generateQuestion(
  options: MathOptions,
  id: string,
  isBonus = false,
  rng: RandomFn = Math.random,
): MathQuestion {
  const ops = collectEnabledOps(options)
  const op = pickRandom(ops, rng)
  const formats: QuestionFormat[] =
    options.formats.length > 0 ? options.formats : ['answerLast']
  const format = pickRandom(formats, rng)

  if (op === 'typing') {
    const lo = options.allowNegatives ? options.minTyping : Math.max(0, options.minTyping)
    const val = randInt(lo, options.maxTyping, rng)
    return {
      id,
      prompt: String(val),
      answer: val,
      operation: 'typing',
      format: 'answerLast',
      isBonus,
    }
  }

  if (op === 'order') {
    const generated = generateOrderOfOpsQuestion(options, rng)
    return {
      id,
      prompt: generated.prompt,
      answer: generated.answer,
      operation: 'order',
      format: 'answerLast',
      isBonus,
    }
  }

  if (op === 'add') {
    const minA = options.allowNegatives ? options.minAddend : Math.max(0, options.minAddend)
    const a = randInt(minA, options.maxAddend, rng)
    const b = randInt(minA, options.maxAddend, rng)
    const result = a + b
    const formatted = formatBinaryQuestion(a, '+', b, result, format)
    return {
      id,
      prompt: formatted.prompt,
      answer: formatted.answer,
      operation: 'add',
      format,
      isBonus,
    }
  }

  if (op === 'sub') {
    const minVal = options.allowNegatives
      ? options.minSubtrahend
      : Math.max(0, options.minSubtrahend)
    let a = randInt(minVal, options.maxSubtrahend, rng)
    let b = randInt(minVal, options.maxSubtrahend, rng)
    if (!options.allowNegatives && a < b) {
      ;[a, b] = [b, a]
    }
    const result = a - b
    const formatted = formatBinaryQuestion(a, '-', b, result, format)
    return {
      id,
      prompt: formatted.prompt,
      answer: formatted.answer,
      operation: 'sub',
      format,
      isBonus,
    }
  }

  if (op === 'mul') {
    const minM = options.allowNegatives
      ? options.minMultiplier
      : Math.max(0, options.minMultiplier)
    const a = randInt(minM, options.maxMultiplier, rng)
    const b = randInt(minM, Math.max(options.maxMultiplier, options.maxAddend), rng)
    const result = a * b
    // Avoid 0 × ? = 0 ambiguity in missing formats
    if (format !== 'answerLast' && (a === 0 || b === 0)) {
      return {
        id,
        prompt: `${a} × ${b} = ?`,
        answer: result,
        operation: 'mul',
        format: 'answerLast',
        isBonus,
      }
    }
    const formatted = formatBinaryQuestion(a, '×', b, result, format)
    return {
      id,
      prompt: formatted.prompt,
      answer: formatted.answer,
      operation: 'mul',
      format,
      isBonus,
    }
  }

  // Division: dividend = divisor * quotient, divisor != 0
  const minDiv = options.allowNegatives ? options.minDivisor : Math.max(1, options.minDivisor)
  let divisor = randInt(minDiv, Math.max(1, options.maxDivisor), rng)
  if (divisor === 0) divisor = 1
  const minQ = options.allowNegatives ? options.minQuotient : Math.max(0, options.minQuotient)
  const quotient = randInt(minQ, options.maxQuotient, rng)
  const dividend = divisor * quotient

  if (format !== 'answerLast' && quotient === 0) {
    return {
      id,
      prompt: `${dividend} ÷ ${fmtNum(divisor)} = ?`,
      answer: quotient,
      operation: 'div',
      format: 'answerLast',
      isBonus,
    }
  }

  const formatted = formatBinaryQuestion(dividend, '÷', divisor, quotient, format)
  return {
    id,
    prompt: formatted.prompt,
    answer: formatted.answer,
    operation: 'div',
    format,
    isBonus,
  }
}

export class MathDeck {
  private readonly options: MathOptions
  private readonly rng: RandomFn
  private queue: MathQuestion[] = []
  private retryPool: MathQuestion[] = []
  private spawnedCounter = 0
  private readonly finiteTotal: number | null

  constructor(options: MathOptions, rng: RandomFn = Math.random) {
    this.options = options
    this.rng = rng
    this.finiteTotal = options.totalQuestions
    this.refillQueue(this.finiteTotal ?? options.avgQuestionsPerList)
  }

  private refillQueue(count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnedCounter += 1
      const isBonus =
        this.options.bonusCometInterval > 0 &&
        this.spawnedCounter % this.options.bonusCometInterval === 0
      this.queue.push(
        generateQuestion(this.options, `q-${this.spawnedCounter}`, isBonus, this.rng),
      )
    }
  }

  drawNext(): MathQuestion | null {
    if (this.queue.length === 0) {
      if (this.retryPool.length > 0) {
        const retry = this.retryPool.shift()!
        return { ...retry, id: `${retry.id}-r${++this.spawnedCounter}` }
      }
      if (this.finiteTotal !== null) {
        return null
      }
      this.refillQueue(this.options.avgQuestionsPerList)
    }
    return this.queue.shift() ?? null
  }

  requeueWrong(question: MathQuestion): void {
    if (this.options.fractionOfWrongToRepeat <= 0) return
    if (this.rng() <= this.options.fractionOfWrongToRepeat) {
      this.retryPool.push({ ...question, isBonus: false })
    }
  }

  remainingCount(): number | null {
    if (this.finiteTotal === null) return null
    return this.queue.length + this.retryPool.length
  }

  totalCount(): number | null {
    return this.finiteTotal
  }
}

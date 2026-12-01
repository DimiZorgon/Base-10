import type { MathOperation, MathOptions, MathQuestion, QuestionFormat } from '../data/types'

export type RandomFn = () => number

export function randInt(min: number, max: number, rng: RandomFn = Math.random): number {
  const lo = Math.ceil(Math.min(min, max))
  const hi = Math.floor(Math.max(min, max))
  return Math.floor(rng() * (hi - lo + 1)) + lo
}

export function randNonZeroInt(min: number, max: number, rng: RandomFn = Math.random): number {
  const lo = Math.ceil(Math.min(min, max))
  const hi = Math.floor(Math.max(min, max))
  if (lo === 0 && hi === 0) return 1
  if (lo > 0 || hi < 0) return randInt(lo, hi, rng)
  if (lo === 0) return randInt(1, hi, rng)
  if (hi === 0) return randInt(lo, -1, rng)

  const negCount = -lo
  const posCount = hi
  const total = negCount + posCount
  const idx = Math.floor(rng() * total) % total
  return idx < negCount ? lo + idx : 1 + (idx - negCount)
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

  for (let attempt = 0; attempt < 16; attempt++) {
    const pattern = randInt(0, 4, rng)
    let prompt = ''
    let answer = 0

    if (pattern === 0) {
      const a = randNonZeroInt(minVal, maxAdd, rng)
      const b = randNonZeroInt(options.allowNegatives ? -8 : 1, maxMul, rng)
      const c = randNonZeroInt(1, maxMul, rng)
      prompt = `${fmtNum(a)} + ${fmtNum(b)} × ${c} = ?`
      answer = a + b * c
    } else if (pattern === 1) {
      const a = randNonZeroInt(minVal, Math.min(12, maxAdd), rng)
      const b = randNonZeroInt(1, Math.min(12, maxAdd), rng)
      const c = randNonZeroInt(2, Math.min(9, maxMul), rng)
      if (a + b !== 0) {
        prompt = `(${a} + ${b}) × ${c} = ?`
        answer = (a + b) * c
      }
    } else if (pattern === 2) {
      const a = randNonZeroInt(2, maxMul, rng)
      const b = randNonZeroInt(2, maxMul, rng)
      const prod = a * b
      const maxC = options.allowNegatives ? Math.max(10, prod + 5) : Math.max(1, prod - 1)
      const c = randNonZeroInt(1, maxC, rng)
      prompt = `${a} × ${b} - ${c} = ?`
      answer = prod - c
    } else if (pattern === 3 && options.allowDivision) {
      const d = randNonZeroInt(2, Math.max(2, Math.min(9, options.maxDivisor)), rng)
      const q = randNonZeroInt(1, Math.max(2, Math.min(10, options.maxQuotient)), rng)
      const c = randNonZeroInt(minVal, maxAdd, rng)
      prompt = `${d * q} ÷ ${d} + ${fmtNum(c)} = ?`
      answer = q + c
    } else {
      const b = randNonZeroInt(1, Math.min(10, maxAdd), rng)
      const a = options.allowNegatives
        ? randNonZeroInt(-8, 12, rng)
        : randNonZeroInt(b + 1, b + 10, rng)
      const c = randNonZeroInt(2, Math.min(9, maxMul), rng)
      if (a !== b) {
        prompt = `(${a} - ${b}) × ${c} = ?`
        answer = (a - b) * c
      }
    }

    if (prompt && answer !== 0 && (options.allowNegatives || answer > 0)) {
      return { prompt, answer }
    }
  }

  const a = randNonZeroInt(1, maxAdd, rng)
  const b = randNonZeroInt(1, maxMul, rng)
  const c = randNonZeroInt(2, maxMul, rng)
  return {
    prompt: `${a} + ${b} × ${c} = ?`,
    answer: a + b * c,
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
    const minA = options.allowNegatives ? options.minAddend : Math.max(1, options.minAddend)
    const maxA = Math.max(1, options.maxAddend)
    const a = randNonZeroInt(minA, maxA, rng)
    let b = randNonZeroInt(minA, maxA, rng)
    if (a + b === 0) {
      b = b === maxA ? (b - 1 === 0 ? -1 : b - 1) : (b + 1 === 0 ? 1 : b + 1)
    }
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
    const minVal = options.allowNegatives ? options.minSubtrahend : Math.max(1, options.minSubtrahend)
    const maxVal = Math.max(minVal + 1, options.maxSubtrahend)
    let a: number
    let b: number

    if (!options.allowNegatives) {
      b = randNonZeroInt(minVal, maxVal - 1, rng)
      a = randNonZeroInt(b + 1, maxVal, rng)
    } else {
      a = randNonZeroInt(minVal, maxVal, rng)
      b = randNonZeroInt(minVal, maxVal, rng)
      if (a === b) {
        b = b === maxVal ? (b - 1 === 0 ? -1 : b - 1) : (b + 1 === 0 ? 1 : b + 1)
      }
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
    const minM = options.allowNegatives ? options.minMultiplier : Math.max(1, options.minMultiplier)
    const maxM = Math.max(1, options.maxMultiplier)
    const a = randNonZeroInt(minM, maxM, rng)
    const b = randNonZeroInt(minM, Math.max(maxM, options.maxAddend), rng)
    const result = a * b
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

  // Division: dividend = divisor * quotient, all strictly non-zero
  const minDiv = options.allowNegatives ? options.minDivisor : Math.max(1, options.minDivisor)
  const divisor = randNonZeroInt(minDiv, Math.max(1, options.maxDivisor), rng)
  const minQ = options.allowNegatives ? options.minQuotient : Math.max(1, options.minQuotient)
  const quotient = randNonZeroInt(minQ, Math.max(1, options.maxQuotient), rng)
  const dividend = divisor * quotient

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

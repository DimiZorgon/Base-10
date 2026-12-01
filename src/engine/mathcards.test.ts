import { describe, expect, it } from 'vitest'
import { LESSONS, createMathOptions } from '../data/lessons'
import { MathDeck, generateQuestion } from './mathcards'

function makeRng(seed = 42) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

describe('mathcards', () => {
  it('generates 52 academy lessons with valid non-negative results and no zeros in arithmetic', () => {
    expect(LESSONS).toHaveLength(52)
    const rng = makeRng(101)
    for (const lesson of LESSONS) {
      for (let i = 0; i < 12; i++) {
        const q = generateQuestion(lesson.options, `${lesson.id}-${i}`, false, rng)
        expect(Number.isInteger(q.answer)).toBe(true)
        if (!lesson.options.allowNegatives) {
          expect(q.answer).toBeGreaterThanOrEqual(0)
        }
        if (q.operation !== 'typing') {
          expect(q.answer).not.toBe(0)
          const tokens = q.prompt.match(/-?\d+/g) ?? []
          for (const tok of tokens) {
            expect(Number.parseInt(tok, 10)).not.toBe(0)
          }
        }
      }
    }
  })

  it('produces exact integer division questions without divide-by-zero', () => {
    const rng = makeRng(7)
    const opts = createMathOptions({
      allowDivision: true,
      minDivisor: 1,
      maxDivisor: 12,
      minQuotient: 0,
      maxQuotient: 12,
    })
    for (let i = 0; i < 50; i++) {
      const q = generateQuestion(opts, `div-${i}`, false, rng)
      expect(q.operation).toBe('div')
      expect(Number.isInteger(q.answer)).toBe(true)
      expect(q.prompt).toContain('÷')
    }
  })

  it('supports missing-number formats (answerFirst and answerMiddle)', () => {
    const rng = makeRng(13)
    const opts = createMathOptions({
      allowAddition: true,
      minAddend: 2,
      maxAddend: 10,
      formats: ['answerFirst', 'answerMiddle'],
    })
    const prompts = Array.from({ length: 20 }, (_, i) =>
      generateQuestion(opts, `miss-${i}`, false, rng),
    )
    expect(prompts.some((q) => q.prompt.startsWith('?'))).toBe(true)
    expect(prompts.some((q) => !q.prompt.startsWith('?') && q.prompt.includes('? ='))).toBe(true)
  })

  it('evaluates PEMDAS order of operations accurately', () => {
    const rng = makeRng(99)
    const opts = createMathOptions({
      allowOrderOfOps: true,
      minAddend: 1,
      maxAddend: 10,
      minMultiplier: 2,
      maxMultiplier: 8,
    })
    for (let i = 0; i < 30; i++) {
      const q = generateQuestion(opts, `ord-${i}`, false, rng)
      expect(q.operation).toBe('order')
      const expr = q.prompt.replace('= ?', '').replaceAll('×', '*').replaceAll('÷', '/')
      // Evaluate sanitized generated arithmetic expression
      const expected = Function(`"use strict"; return (${expr});`)() as number
      expect(q.answer).toBe(expected)
    }
  })

  it('requeues missed questions in MathDeck until answered and marks bonus comets', () => {
    const rng = makeRng(5)
    const deck = new MathDeck(
      createMathOptions({
        allowAddition: true,
        totalQuestions: 5,
        bonusCometInterval: 2,
        fractionOfWrongToRepeat: 1,
      }),
      rng,
    )
    const drawn = []
    for (let i = 0; i < 5; i++) {
      const q = deck.drawNext()
      expect(q).not.toBeNull()
      drawn.push(q!)
    }
    expect(drawn[1].isBonus).toBe(true)
    expect(drawn[3].isBonus).toBe(true)
    expect(deck.drawNext()).toBeNull()

    deck.requeueWrong(drawn[0])
    expect(deck.remainingCount()).toBe(1)
    const retried = deck.drawNext()
    expect(retried?.prompt).toBe(drawn[0].prompt)
    expect(deck.drawNext()).toBeNull()
  })
})

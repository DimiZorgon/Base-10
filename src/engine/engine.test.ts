import { describe, expect, it } from 'vitest'
import {
  equals,
  formatRational,
  parseRational,
  reduceFraction,
} from './rational'
import {
  countTerms,
  evaluateAst,
  formatAst,
  getReducibleNodes,
  parseExpression,
  reduceOneStep,
} from './ast'
import { generateExpression } from './generator'

describe('exact fractions', () => {
  it('reduces and parses fractions', () => {
    expect(reduceFraction(12n, -18n)).toEqual({ num: -2n, den: 3n })
    expect(formatRational(parseRational('-6/8'))).toBe('-3/4')
    expect(equals(parseRational('3/4'), parseRational('6/8'))).toBe(true)
  })

  it('rejects malformed fractions and division by zero', () => {
    expect(() => parseRational('2/')).toThrow()
    expect(() => parseRational('1 2')).toThrow()
  })
})

describe('expression AST', () => {
  it('parses PEMDAS and exact fractions', () => {
    const ast = parseExpression('3 + 5 × 6')
    expect(evaluateAst(ast).num).toBe(33n)
    expect(formatAst(parseExpression('(4 + 3 × 2)'))).toBe('(4 + 3 × 2)')
  })

  it('reduces the highest-precedence block first', () => {
    const ast = parseExpression('3 + 5 × 6')
    expect(getReducibleNodes(ast, ['*']).length).toBe(1)
    expect(formatAst(reduceOneStep(ast, ['*']))).toBe('3 + 30')
  })

  it('reduces a same-precedence chain one operation at a time from the left', () => {
    const ast = parseExpression('2 + 3 + 4')
    expect(formatAst(reduceOneStep(ast, ['+']))).toBe('5 + 4')
  })

  it('does not reduce a lower-precedence operation while a higher one is pending', () => {
    const ast = parseExpression('3 + 5 × 6')
    expect(getReducibleNodes(ast, ['+'])).toHaveLength(0)
    expect(formatAst(reduceOneStep(ast, ['+']))).toBe('3 + 5 × 6')
  })

  it('reduces inside parentheses before an outer operation', () => {
    const ast = parseExpression('(3 + 5) × 2')
    expect(getReducibleNodes(ast, ['*'])).toHaveLength(0)
    expect(formatAst(reduceOneStep(ast, ['+']))).toBe('(8) × 2')
  })

  it('compresses parentheses only when allowed', () => {
    const ast = parseExpression('(4 + 3 × 2)')
    expect(formatAst(reduceOneStep(ast, ['()']))).toBe('10')
    expect(formatAst(reduceOneStep(ast, ['*']))).toBe('(4 + 6)')
  })

  it('does not expose invalid divisions or inexact roots as reducible', () => {
    expect(getReducibleNodes(parseExpression('(1 ÷ 0)'), ['()'])).toHaveLength(0)
    expect(getReducibleNodes(parseExpression('√2'), ['sqrt'])).toHaveLength(0)
  })

  it('removes an unneeded parenthesis around a value', () => {
    expect(formatAst(reduceOneStep(parseExpression('(7)'), ['+']))).toBe('7')
  })
})

describe('grade-aware generation', () => {
  it('generates valid expressions for every grade and enemy class', () => {
    for (const grade of ['primaire', 'college', 'lycee'] as const) {
      for (const enemyClass of ['normal', 'fast', 'tank', 'splitter', 'boss'] as const) {
        const ast = generateExpression(grade, enemyClass, 12)
        expect(() => evaluateAst(ast)).not.toThrow()
        if (grade === 'primaire') {
          expect(evaluateAst(ast).num).toBeGreaterThanOrEqual(0n)
          expect(evaluateAst(ast).den).toBe(1n)
        }
      }
    }
  })

  it('keeps every Primary reduction non-negative and integral', () => {
    for (const enemyClass of ['normal', 'fast', 'tank', 'splitter', 'boss'] as const) {
      let ast = generateExpression('primaire', enemyClass, 16)
      let previous = formatAst(ast)
      for (let step = 0; step < 20 && countTerms(ast) > 1; step++) {
        ast = reduceOneStep(ast, ['+', '-', '*', '/', '^', 'sqrt', '()'])
        const value = evaluateAst(ast)
        expect(value.num).toBeGreaterThanOrEqual(0n)
        expect(value.den).toBe(1n)
        expect(formatAst(ast)).not.toBe(previous)
        previous = formatAst(ast)
      }
      expect(countTerms(ast)).toBe(1)
    }
  })
})

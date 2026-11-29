export interface RationalValue {
  num: bigint
  den: bigint
}

export class Rational implements RationalValue {
  readonly num: bigint
  readonly den: bigint

  constructor(num: bigint | number | string | RationalValue, den: bigint | number | string = 1) {
    if (typeof num === 'object') {
      const parsed = reduceFraction(num.num, num.den)
      this.num = parsed.num
      this.den = parsed.den
      return
    }
    const parsed = reduceFraction(
      typeof num === 'string' ? BigInt(num) : typeof num === 'number' ? BigInt(num) : num,
      typeof den === 'string' ? BigInt(den) : typeof den === 'number' ? BigInt(den) : den,
    )
    this.num = parsed.num
    this.den = parsed.den
  }

  add(other: Rational): Rational { return rationalAdd(this, other) }
  sub(other: Rational): Rational { return rationalSub(this, other) }
  mul(other: Rational): Rational { return rationalMul(this, other) }
  div(other: Rational): Rational { return rationalDiv(this, other) }
  pow(exponent: bigint | number): Rational { return rationalPow(this, exponent) }
  sqrt(): Rational { return rationalSqrt(this) }
}

export function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) [x, y] = [y, x % y]
  return x
}

export function reduceFraction(
  num: bigint | number,
  den: bigint | number = 1,
): RationalValue {
  let n = typeof num === 'number' ? BigInt(num) : num
  let d = typeof den === 'number' ? BigInt(den) : den
  if (d === 0n) throw new Error('Division by zero')
  if (d < 0n) { n = -n; d = -d }
  const g = gcd(n, d)
  if (g === 0n) return { num: 0n, den: 1n }
  return { num: n / g, den: d / g }
}

export function rational(
  num: bigint | number | string | RationalValue,
  den: bigint | number | string = 1,
): Rational {
  return new Rational(num, den)
}

export function rationalAdd(a: RationalValue, b: RationalValue): Rational {
  return rational(a.num * b.den + b.num * a.den, a.den * b.den)
}
export function rationalSub(a: RationalValue, b: RationalValue): Rational {
  return rational(a.num * b.den - b.num * a.den, a.den * b.den)
}
export function rationalMul(a: RationalValue, b: RationalValue): Rational {
  return rational(a.num * b.num, a.den * b.den)
}
export function rationalDiv(a: RationalValue, b: RationalValue): Rational {
  if (b.num === 0n) throw new Error('Division by zero')
  return rational(a.num * b.den, a.den * b.num)
}

export function rationalPow(base: RationalValue, exponent: bigint | number): Rational {
  let e = typeof exponent === 'number' ? BigInt(exponent) : exponent
  if (e < 0n) {
    if (base.num === 0n) throw new Error('Division by zero')
    return rationalPow({ num: base.den, den: base.num }, -e)
  }
  let result = rational(1n)
  let b = rational(base.num, base.den)
  while (e > 0n) {
    if (e % 2n === 1n) result = rationalMul(result, b)
    b = rationalMul(b, b)
    e /= 2n
  }
  return result
}

function perfectSquareInteger(n: bigint): bigint | null {
  if (n < 0n) return null
  let lo = 0n
  let hi = n + 1n
  while (lo + 1n < hi) {
    const mid = (lo + hi) / 2n
    if (mid * mid <= n) lo = mid
    else hi = mid
  }
  return lo * lo === n ? lo : null
}

export function rationalSqrt(value: RationalValue): Rational {
  if (value.num < 0n) throw new Error('Square root of negative rational')
  const n = perfectSquareInteger(value.num)
  const d = perfectSquareInteger(value.den)
  if (n === null || d === null) throw new Error('Square root is not exact')
  return rational(n, d)
}

export function parseRational(input: string): Rational {
  const text = input.trim()
  if (!/^[+-]?\d+(?:\/[+-]?\d+)?$/.test(text)) {
    throw new Error('Malformed rational answer')
  }
  const parts = text.split('/')
  if (parts.length === 1) return rational(parts[0])
  return rational(parts[0], parts[1])
}

export function formatRational(value: RationalValue): string {
  if (value.den === 1n) return value.num.toString()
  return `${value.num}/${value.den}`
}

export function equals(a: RationalValue, b: RationalValue): boolean {
  const ar = reduceFraction(a.num, a.den)
  const br = reduceFraction(b.num, b.den)
  return ar.num === br.num && ar.den === br.den
}

export const reduceRational = reduceFraction
export const add = rationalAdd
export const sub = rationalSub
export const mul = rationalMul
export const div = rationalDiv
export const pow = rationalPow
export const sqrt = rationalSqrt

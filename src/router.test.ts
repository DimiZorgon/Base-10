import { describe, expect, it } from 'vitest'
import { getRouteSeoMeta, parsePathToRoute, routeToPath } from './router'

describe('router', () => {
  it('parses and serializes top-level and deep-linked routes cleanly', () => {
    const paths = [
      '/',
      '/academie',
      '/academie/add-01',
      '/arcade',
      '/arcade/cadet',
      '/arcade/commando',
      '/campagne',
      '/campagne/chapter-1/ch1-s1',
      '/personnalise',
      '/factoroids',
      '/factoroids/factors',
      '/factoroids/fractions',
      '/multijoueur',
    ]

    for (const path of paths) {
      const route = parsePathToRoute(path)
      expect(routeToPath(route)).toBe(path)
    }
  })

  it('falls back safely on unknown paths or invalid IDs', () => {
    expect(parsePathToRoute('/unknown-page')).toEqual({ name: 'menu' })
    expect(parsePathToRoute('/arcade/invalid-tier')).toEqual({ name: 'arcade' })
    expect(parsePathToRoute('/academie/nonexistent')).toEqual({ name: 'academy' })
    expect(parsePathToRoute('/campagne/chapter-99/nope')).toEqual({ name: 'campaign' })
  })

  it('builds unique canonical URLs and titles per route', () => {
    const arcadeCadet = parsePathToRoute('/arcade/cadet')
    const meta = getRouteSeoMeta(arcadeCadet, 'fr')
    expect(meta.canonicalUrl).toBe('https://base-10.noullez.com/arcade/cadet')
    expect(meta.title).toContain('Arcade')
  })
})

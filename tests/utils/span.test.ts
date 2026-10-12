import { describe, expect, it } from 'vitest'
import { resolveSpanTypeTag } from '~/utils/span'

describe('resolveSpanTypeTag', () => {
  it('conserve les tags existants de 3 caractères maximum', () => {
    expect(resolveSpanTypeTag('Information inventée', 'IFI')).toBe('IFI')
    expect(resolveSpanTypeTag('Information inventée', 'aBc')).toBe('aBc')
    expect(resolveSpanTypeTag('Information inventée', ' FE ')).toBe('FE')
  })

  it('génère un tag si le tag existant dépasse 3 caractères', () => {
    expect(resolveSpanTypeTag('Information inventée', 'INFORMATION')).toBe('IIN')
  })

  it('génère un tag pour un seul mot', () => {
    expect(resolveSpanTypeTag('information')).toBe('INF')
    expect(resolveSpanTypeTag('un')).toBe('UN')
  })

  it('génère un tag pour plusieurs mots', () => {
    expect(resolveSpanTypeTag('Ordre non respecté')).toBe('ORE')
    expect(resolveSpanTypeTag('Fusion erronée')).toBe('FER')
  })

  it('gère les parenthèses', () => {
    expect(resolveSpanTypeTag('Thématique absente (avant)')).toBe('TAV')
    expect(resolveSpanTypeTag('Thématique absente (après)')).toBe('TAP')
    expect(resolveSpanTypeTag('Entité nommée fausse (PP)')).toBe('EPP')
  })

  it('gère les espaces superflus', () => {
    expect(resolveSpanTypeTag('  Ordre   non respecté  ')).toBe('ORE')
    expect(resolveSpanTypeTag('Information inventée', '   ')).toBe('IIN')
  })

  it('gère les valeurs absentes', () => {
    expect(resolveSpanTypeTag()).toBe('')
    expect(resolveSpanTypeTag(null, null)).toBe('')
    expect(resolveSpanTypeTag('   ', '')).toBe('')
    expect(resolveSpanTypeTag(null, 'IFI')).toBe('IFI')
  })
})
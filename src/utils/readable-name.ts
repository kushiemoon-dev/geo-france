const NAMED = /\(((?:Formation|Groupe|Série|Complexe|Massif|Unité|Membre|Faciès)\b[^)]{2,70})\)/

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

export interface ReadableName {
  name: string
  lithoLine: string
}

/** Human readable title of a formation from its BRGM description. */
export function readableName(descr: string): ReadableName {
  const text = descr.trim()
  if (!text) return { name: '', lithoLine: '' }

  const named = text.match(NAMED)
  if (named) {
    const before = text.slice(0, named.index).trim().replace(/[,;]$/, '')
    return { name: named[1]!.trim(), lithoLine: before }
  }

  const first = text.split(/\.\s|\s[-–]\s|;\s|\s?:\s/)[0]!.replace(/\.$/, '')
  if (first.length <= 46) return { name: first, lithoLine: '' }

  const head = first.split(/,\s|\s\(/)[0]!
  if (head.length >= 6 && head.length <= 60) {
    const rest = first.slice(head.length).replace(/^[,\s]+/, '')
    return { name: head, lithoLine: capitalise(rest) }
  }

  const cut = first.slice(0, 56).replace(/[\s,]+\S*$/, '')
  return { name: `${cut}…`, lithoLine: first }
}

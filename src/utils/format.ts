const frenchDecimal = (n: number): string => String(n).replace('.', ',')

/** "358,9 à 298,9 Ma" */
export const formatMa = (startMa: number, endMa: number): string =>
  `${frenchDecimal(startMa)} à ${frenchDecimal(endMa)} Ma`

/** A share (0 to 1) as a whole percent, "< 1 %" when it rounds to nothing. */
export function percent(share: number): string {
  const rounded = Math.round(share * 100)
  return rounded < 1 ? '< 1 %' : `${rounded} %`
}

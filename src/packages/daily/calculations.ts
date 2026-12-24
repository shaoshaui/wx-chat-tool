const bands = [[36000, .03, 0], [144000, .1, 2520], [300000, .2, 16920], [420000, .25, 31920],
  [660000, .3, 52920], [960000, .35, 85920], [Infinity, .45, 181920]]
const monthlyBands = [[3000, .03, 0], [12000, .1, 210], [25000, .2, 1410], [35000, .25, 2660],
  [55000, .3, 4410], [80000, .35, 7160], [Infinity, .45, 15160]]
export function taxableIncome(income: number, deduction: number) {
  return Math.max(0, income - 60000 - deduction)
}
export function annualTax(taxable: number) {
  const [, rate, quick] = bands.find(([threshold]) => taxable <= threshold) ?? bands[6]
  return Math.max(0, taxable * rate - quick)
}
export function bonusTax(bonus: number, annualTaxable: number) {
  const [, rate, quick] = monthlyBands.find(([threshold]) => bonus / 12 <= threshold) ?? monthlyBands[6]
  return {
    separate: Math.max(0, bonus * rate - quick),
    combined: annualTax(Math.max(0, annualTaxable + bonus)) - annualTax(Math.max(0, annualTaxable)),
  }
}

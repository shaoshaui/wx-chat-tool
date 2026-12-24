export type StockMode = 'trade' | 'daytrade' | 'add-position' | 'reduce-position' | 'limits'
export type Field = { key: string; label: string; initial: number; step: number; min: number; max: number; integer?: boolean }
const price = (key: string, label: string, initial: number): Field => ({ key, label, initial, step: 0.01, min: 0.01, max: 1000000 })
const quantity = (key: string, label: string, initial: number, min = 1): Field => ({ key, label, initial, step: 100, min, max: 100000000, integer: true })
const rate = (key: string, label: string, initial: number): Field => ({ key, label, initial, step: 0.00001, min: 0, max: 1 })
const transfer = rate('transfer', '过户费率', 0.00001)
const commission = (initial: number) => rate('commission', '券商佣金', initial)
const tax = (initial: number) => rate('tax', '印花税率', initial)
const holdings = [quantity('held', '现有持仓数量', 1000), price('basis', '现有每股成本', 10)]
export const stockFields: Record<StockMode, Field[]> = {
  trade: [price('buyPrice', '买入价格', 1.04), quantity('buyQty', '买入数量', 200),
    price('sellPrice', '卖出价格', 1.04), quantity('sellQty', '卖出数量', 200), commission(0.0001), transfer, tax(0.00147)],
  daytrade: [price('buyPrice', '买入价格', 1), price('sellPrice', '卖出价格', 1), quantity('buyQty', '做T数量', 100),
    commission(0.00009), transfer, tax(0.0005)],
  'add-position': [...holdings, quantity('changeQty', '补仓数量', 100), price('changePrice', '补仓价格', 9), commission(0.00009), transfer],
  'reduce-position': [...holdings, quantity('changeQty', '减仓数量', 100), price('changePrice', '减仓价格', 11),
    commission(0.00009), transfer, tax(0.0005)],
  limits: [{ key: 'changeRate', label: '涨跌幅度（%）', initial: 10, step: 0.1, min: 0.01, max: 99.99 },
    quantity('held', '持股数量', 1000, 0), price('startPrice', '股票价格', 0.1)],
}
export const dayOptions = [5, 10, 20, 30, 50, 100, 250]
export const toCents = (value: number) => Math.round((value + Math.abs(value) * Number.EPSILON) * 100) / 100
type Row = { label: string; value: number | null; digits?: number }
type Table = { label: string; rows: Row[] }
type TrendPoint = { day: number; price: number; market: number }
export interface StockResult {
  label: string
  value: number | null
  note: string
  digits?: number
  signed?: boolean
  tables?: Table[]
  trend?: TrendPoint[]
  hasHoldings?: boolean
}
function tradeFees(price: number, qty: number, values: Record<string, number>, sell: boolean, waive: boolean, etf: boolean) {
  const gross = toCents(price * qty)
  const broker = toCents(waive ? gross * values.commission : Math.max(5, gross * values.commission))
  const transfer = etf ? 0 : toCents(gross * values.transfer)
  const tax = sell && !etf ? toCents(gross * values.tax) : 0
  const total = toCents(broker + transfer + tax)
  return { gross, broker, transfer, tax, total, net: toCents(gross + (sell ? -total : total)) }
}
const row = (label: string, value: Row['value'], digits?: number): Row => ({ label, value, digits })
export function analyzeStock(mode: StockMode, fields: Record<string, string>, options: { waive: boolean; etf: boolean; direction: 'up' | 'down'; days: number }): StockResult {
  const v: Record<string, number> = {}
  for (const field of stockFields[mode]) {
    const raw = fields[field.key]?.trim() ?? ''
    const number = Number(raw)
    if ((!raw && field.min > 0 || !raw && !field.integer) || !Number.isFinite(number) || number < field.min || number > field.max || (field.integer && !Number.isInteger(number))) {
      throw new Error('请检查空值、价格、股数和费率的输入范围。')
    }
    v[field.key] = number
  }
  const { waive, etf, direction, days } = options
  if (mode === 'limits') {
    if (!dayOptions.includes(days)) throw new Error('请选择推演天数。')
    const sign = direction === 'down' ? -1 : 1
    let next = toCents(v.startPrice)
    const trend = Array.from({ length: days + 1 }, (_, day) => {
      if (day) {
        const rounded = toCents(next * (1 + sign * v.changeRate / 100))
        next = Math.max(0.01, rounded === next ? toCents(next + 0.01 * sign) : rounded)
      }
      return { day, price: next, market: next * v.held }
    })
    return { label: '第 ' + days + ' 天参考价', value: next, note: (sign > 0 ? '涨停 ' : '跌停 ') + v.changeRate + '% · ' + days + ' 天', trend, hasHoldings: v.held > 0 }
  }

  if (mode === 'trade' || mode === 'daytrade') {
    const sellQty = mode === 'daytrade' ? v.buyQty : v.sellQty
    const buy = tradeFees(v.buyPrice, v.buyQty, v, false, waive, etf)
    const sell = tradeFees(v.sellPrice, sellQty, v, true, waive, etf)
    const matched = Math.min(sellQty, v.buyQty)
    const net = toCents((sell.net / sellQty - buy.net / v.buyQty) * matched)
    const detail = (fees: typeof buy, selling: boolean): Table => ({
      label: selling ? '卖出明细' : '买入明细',
      rows: [row('成交金额', fees.gross), row('券商佣金', fees.broker), row('过户费', fees.transfer), row('印花税', fees.tax),
        row('费用合计', fees.total), row(selling ? '卖出净收入' : '含费买入总额', fees.net),
        selling ? row('配对净收益', net) : row('每股买入成本', buy.net / v.buyQty, 4)],
    })
    return { label: mode === 'trade' ? '配对盈亏' : '做T净收益', value: net, signed: true,
      note: mode === 'trade' ? '配对 ' + matched + ' 股 · 含交易费用' : '每股差价 ' + (v.sellPrice - v.buyPrice).toFixed(3) + ' 元 · ' + matched + ' 股',
      tables: [detail(buy, false), detail(sell, true)] }
  }

  const adding = mode === 'add-position'
  if (!adding && v.changeQty > v.held) throw new Error('减仓数量不能大于现有持仓数量。')
  const transaction = tradeFees(v.changePrice, v.changeQty, v, !adding, waive, etf)
  const oldCost = v.held * v.basis
  const remaining = v.held + (adding ? v.changeQty : -v.changeQty)
  const capital = oldCost + (adding ? transaction.net : -transaction.net)
  const cost = remaining ? capital / remaining : null
  const label = adding ? '补仓后每股新成本' : '剩余每股成本'
  const rows = adding
    ? [row('补仓前累计成本', oldCost), row('补仓后总市值', remaining * v.changePrice), row('本次投入（不含手续费）', transaction.gross),
      row('本次补仓手续费', transaction.total), row('本次补仓每股成本', transaction.net / v.changeQty, 4),
      row('补仓后持仓总数量', remaining, 0), row(label, cost, 4), row('补仓后累计已投入', capital)]
    : [row('减仓前累计成本', oldCost), row('减仓后总市值', remaining * v.changePrice), row('剩余持仓数量', remaining, 0),
      row('本次减仓回款', transaction.gross), row('应扣手续费（税 + 佣金 + 过户）', transaction.total), row('扣后净收入', transaction.net), row(label, cost, 4)]
  return { label, value: cost, digits: 4, note: remaining ? '变动后持仓 ' + remaining + ' 股' : '持仓已全部卖出', tables: [{ label: '', rows }] }
}

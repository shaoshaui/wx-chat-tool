import { accountFeature, type PageOf } from '@/utils/feature-api'
import type { Pool } from './lottery.logic'

export type LotteryMode = 'wheel' | 'grid'
export interface SavedPool {
  pool_id: string
  name: string
  version: number
  items: Pool['items']
  supported_modes: LotteryMode[]
}
export type LotteryPreferences = Record<LotteryMode, string | null>
export const poolPath = '/prize-pools'
export const prefsPath = '/lottery/preferences'
export const fetchPools = () => accountFeature<PageOf<SavedPool>>(poolPath)
export const fetchPreferences = () => accountFeature<LotteryPreferences>(prefsPath)
export const setPool = (mode: LotteryMode, pool_id: string | null) => accountFeature(prefsPath + '/' + mode, 'PUT', { pool_id })

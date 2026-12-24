import { assetUrl } from '@/utils/public-assets'
import type { Cue } from './pelvic-floor.logic'

export const PHASE_CUES: Record<Cue, string> = {
  contract: assetUrl('/packages/tools/static/cues/cue-contract.mp3'),
  relax: assetUrl('/packages/tools/static/cues/cue-relax.mp3'),
  done: assetUrl('/packages/tools/static/cues/cue-done.mp3'),
}

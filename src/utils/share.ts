import { assetUrl } from './public-assets'
import { APP_NAME, APP_TAGLINE } from './brand'

const SHARE_TITLE = `${APP_NAME} · ${APP_TAGLINE}`

export const webShareImage = () => assetUrl('/static/design/share-web-toolbox.jpg')
export const friendShareImage = () => assetUrl('/static/design/share-friend-home.jpg')
export const timelineShareImage = () => assetUrl('/static/design/share-timeline-home.jpg')

export const shareSpec = () => ({
  title: SHARE_TITLE,
  path: '/pages/index/index',
  imageUrl: friendShareImage(),
})

export const shareTimelineSpec = () => ({
  title: SHARE_TITLE,
  imageUrl: timelineShareImage(),
})

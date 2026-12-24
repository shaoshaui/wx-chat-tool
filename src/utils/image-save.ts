import { getPrivacyErrorMessage } from '@/utils/privacy'
import { APP_NAME } from './brand'
import { downloadWebFile, isWeb, readWebBlob, releaseWebUrl } from './web-files'

const ALBUM_SCOPE = 'scope.writePhotosAlbum'
export const mediaSaveLabel = isWeb ? '下载文件' : '保存到相册'
export const mediaSavedMessage = isWeb ? '已开始下载' : '已保存到相册'

async function downloadMediaFile(path: string, type: SaveMediaType, name?: string) {
  const blob = await readWebBlob(path)
  const suffix = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' } as Record<string, string>)[blob.type]
  const href = URL.createObjectURL(blob)
  try { await downloadWebFile(href, name || `${APP_NAME}${type === 'image' ? '图片' : '视频'}-${Date.now()}.${suffix || (type === 'image' ? 'jpg' : 'mp4')}`) }
  finally { window.setTimeout(() => releaseWebUrl(href), 60_000) }
}

export type SaveMediaType = 'image' | 'video'

export type SaveError = {
  errMsg?: string
  message?: string
  userMessage?: string
  handled?: boolean
}

const getErrMsg = (error: unknown) =>
  String((error as SaveError)?.errMsg || (error as SaveError)?.message || '')

export const isSaveCancel = (error: unknown) => getErrMsg(error).toLowerCase().includes('cancel')

const getMediaName = (type: SaveMediaType) => (type === 'video' ? '视频' : '图片')

const isAlbumPermissionError = (error: unknown) => {
  const errMsg = getErrMsg(error).toLowerCase()
  if (getPrivacyErrorMessage(error)) return false
  return (
    errMsg.includes('auth') ||
    errMsg.includes('authorize') ||
    errMsg.includes('permission') ||
    errMsg.includes('deny') ||
    errMsg.includes('denied')
  )
}

const getSaveErrorMessage = (type: SaveMediaType, error: unknown) => {
  const errMsg = getErrMsg(error).toLowerCase()
  const mediaName = getMediaName(type)

  const privacyMessage = getPrivacyErrorMessage(error)
  if (privacyMessage) return privacyMessage
  if (isAlbumPermissionError(error)) return '相册权限未开启'

  if (
    errMsg.includes('file not found') ||
    errMsg.includes('no such file') ||
    errMsg.includes('not found') ||
    errMsg.includes('fail file')
  ) {
    return `${mediaName}文件已失效，请重新生成后保存`
  }

  if (
    errMsg.includes('invalid file') ||
    errMsg.includes(`invalid ${type}`) ||
    errMsg.includes(`not a ${type}`) ||
    errMsg.includes('format') ||
    errMsg.includes('decode') ||
    errMsg.includes('unsupported')
  ) {
    return `${mediaName}格式暂不支持保存`
  }

  if (errMsg.includes('system')) return '系统相册暂时无法写入'

  return '保存失败，请重试'
}

const normalizeSaveError = (type: SaveMediaType, error: unknown): SaveError => {
  if (error && typeof error === 'object') {
    return {
      ...(error as SaveError),
      userMessage: getSaveErrorMessage(type, error),
    }
  }

  return {
    errMsg: getErrMsg(error),
    userMessage: getSaveErrorMessage(type, error),
  }
}

const showAlbumPermissionModal = (content: string) =>
  new Promise<void>((resolve) => {
    uni.showModal({
      title: '允许保存到相册',
      content,
      confirmText: '去设置',
      success: (res) => {
        if (res.confirm) {
          uni.openSetting({ complete: () => resolve() })
          return
        }
        resolve()
      },
      fail: () => resolve(),
    })
  })

export const ensurePrivacyAuthorize = () =>
  new Promise<void>((resolve, reject) => {
    const requirePrivacyAuthorize = isWeb || typeof wx === 'undefined' ? undefined : wx.requirePrivacyAuthorize
    if (!requirePrivacyAuthorize) {
      resolve()
      return
    }

    requirePrivacyAuthorize({
      success: () => resolve(),
      fail: reject,
    })
  })

export const ensureAlbumPermission = (content = '打开权限后就能保存图片到相册。') =>
  new Promise<void>((resolve, reject) => {
    if (isWeb) { resolve(); return }
    uni.getSetting({
      success: (setting) => {
        const authSetting = setting.authSetting || {}

        if (authSetting[ALBUM_SCOPE]) {
          resolve()
          return
        }

        if (authSetting[ALBUM_SCOPE] === false) {
          showAlbumPermissionModal(content).then(() => reject({ handled: true }))
          return
        }

        resolve()
      },
      fail: () => resolve(),
    })
  })

export const saveImageToAlbum = ({
  filePath,
  permissionText,
  name,
}: {
  filePath: string
  permissionText?: string
  name?: string
}) => {
  if (isWeb) return downloadMediaFile(filePath, 'image', name)
  const text = permissionText || '打开权限后就能保存图片到相册。'

  return ensurePrivacyAuthorize()
    .then(() => ensureAlbumPermission(text))
    .then(
      () =>
        new Promise<void>((resolve, reject) => {
          uni.saveImageToPhotosAlbum({
            filePath,
            success: () => resolve(),
            fail: reject,
          })
        }),
    )
    .catch((error: SaveError) => {
      if (error?.handled) return Promise.reject(error)

      if (isAlbumPermissionError(error)) {
        return showAlbumPermissionModal(text).then(() => Promise.reject({ handled: true }))
      }

      return Promise.reject(normalizeSaveError('image', error))
    })
}

export const saveVideoToAlbum = ({
  filePath,
  permissionText,
  name,
}: {
  filePath: string
  permissionText?: string
  name?: string
}) => {
  if (isWeb) return downloadMediaFile(filePath, 'video', name)
  const text = permissionText || '打开权限后就能保存视频到相册。'

  return ensurePrivacyAuthorize()
    .then(() => ensureAlbumPermission(text))
    .then(
      () =>
        new Promise<void>((resolve, reject) => {
          uni.saveVideoToPhotosAlbum({
            filePath,
            success: () => resolve(),
            fail: reject,
          })
        }),
    )
    .catch((error: SaveError) => {
      if (error?.handled) return Promise.reject(error)

      if (isAlbumPermissionError(error)) {
        return showAlbumPermissionModal(text).then(() => Promise.reject({ handled: true }))
      }

      return Promise.reject(normalizeSaveError('video', error))
    })
}

import { assetUrl } from './public-assets'

import { ensurePrivacyAuthorize } from '@/utils/image-save'
// #ifdef MP-WEIXIN
import { ensureImageContentSafe, requiresImageContentCheck } from '@/utils/content-safety'
// #endif
import { getPrivacyErrorMessage, getWxErrorMessage } from '@/utils/privacy'
import { chooseWebFiles, isWeb } from './web-files'

const DEFAULT_SIZE_TYPE: Array<'original' | 'compressed'> = ['original']
const DEFAULT_SOURCE_TYPE: Array<'album' | 'camera'> = ['album', 'camera']
export const SUPPORTED_IMAGE_FORMATS = 'JPG、JPEG、PNG'
const SUPPORTED_IMAGE_ACCEPT = 'image/jpeg,image/png,.jpg,.jpeg,.png'
const COMMON_IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.heic,.heif,.avif'

export type ChosenImageFile = {
  tempFilePath: string
  name?: string
  size: number
  width?: number
  height?: number
  fileType?: string
}

export type ChooseImagesOptions = {
  sample?: boolean
  count?: number
  sizeType?: Array<'original' | 'compressed'>
  sourceType?: Array<'album' | 'camera'>
  allowOtherFormats?: boolean
}

const getChooseImageErrorMessage = (error: unknown) => {
  const errMsg = getWxErrorMessage(error)

  if (error instanceof Error && /图片包含违规信息|图片安全检测/.test(error.message)) return error.message

  if (errMsg.includes('cancel')) return ''

  const privacyMessage = getPrivacyErrorMessage(error)
  if (privacyMessage) return privacyMessage

  if (
    errMsg.includes('permission') ||
    errMsg.includes('auth') ||
    errMsg.includes('deny') ||
    errMsg.includes('denied')
  ) {
    return '相册或相机权限未开启'
  }

  if (errMsg.includes('system') || errMsg.includes('camera') || errMsg.includes('album')) {
    return '系统暂时无法打开相册或相机，请重试'
  }

  return '选择图片失败，请重试'
}

const showError = (title: string) => {
  uni.showToast({ title, icon: 'none' })
}

const hasUnsupportedImageExtension = (file: ChosenImageFile) => {
  const source = `${file.name || ''} ${file.tempFilePath}`.toLowerCase()
  return /\.(webp|gif|bmp|avif|heic|heif)(?:$|[?#])/.test(source)
}

const handleChooseFailure = (
  error: unknown,
  resolve: (files: ChosenImageFile[]) => void,
  source = 'media',
) => {
  const userMessage = getChooseImageErrorMessage(error)
  if (userMessage) {
    console.error(`[image-picker] choose from ${source} failed`, error)
    showError(userMessage)
  }
  resolve([])
}

const chooseFromMedia = ({
  count,
  sizeType,
  sourceType,
}: Required<Pick<ChooseImagesOptions, 'count' | 'sizeType' | 'sourceType'>>): Promise<ChosenImageFile[]> =>
  new Promise((resolve) => {
    try {
      uni.chooseMedia({
        count,
        mediaType: ['image'],
        sizeType,
        sourceType,
        success: (res) => {
          const files = (Array.isArray(res?.tempFiles) ? res.tempFiles : []) as ChosenImageFile[]
          if (!files.length) showError('未获取到图片，请重试')
          resolve(files)
        },
        fail: (error) => handleChooseFailure(error, resolve, sourceType[0]),
      })
    } catch (error) {
      handleChooseFailure(error, resolve, sourceType[0])
    }
  })

/** 统一图片入口：从相册选择或拍摄照片。 */
export const chooseImages = async (
  options: ChooseImagesOptions = {},
): Promise<ChosenImageFile[]> => {
  const count =
    Number.isInteger(options.count) && (options.count as number) > 0
      ? (options.count as number)
      : 1
  const sizeType =
    Array.isArray(options.sizeType) && options.sizeType.length
      ? options.sizeType
      : DEFAULT_SIZE_TYPE
  const sourceType =
    Array.isArray(options.sourceType) && options.sourceType.length
      ? options.sourceType
      : DEFAULT_SOURCE_TYPE

  if (options.sample) {
    try {
      const names = ['landscape', 'castle'].slice(0, count)
      return await Promise.all(names.map(async name => {
        const asset = assetUrl('/static/design/sample-' + name + '.jpg')
        const image = await uni.getImageInfo({ src: asset })
        const tempFilePath = image.path || asset
        let size = 0
        if (typeof wx !== 'undefined' && wx.getFileSystemManager) {
          try { size = (wx.getFileSystemManager().statSync(tempFilePath) as WechatMiniprogram.Stats).size }
          catch { /* Some clients expose package files only through the image decoder. */ }
        }
        return { tempFilePath, size, width: image.width, height: image.height, fileType: 'image' }
      }))
    } catch {
      showError('示例图片无法打开')
      return []
    }
  }

  if (isWeb) {
    try {
      const capture = sourceType.length === 1 && sourceType[0] === 'camera'
      const selected = await chooseWebFiles({
        count,
        capture,
        accept: options.allowOtherFormats ? COMMON_IMAGE_ACCEPT : SUPPORTED_IMAGE_ACCEPT,
      })
      return selected.map(file => ({ tempFilePath: file.path, size: file.size, name: file.name, fileType: 'image' }))
    } catch (error) {
      showError(error instanceof Error ? error.message : '选择图片失败，请重试')
      return []
    }
  }

  const actions: Array<{ label: string; type: 'album' | 'camera' }> = []
  if (sourceType.includes('album')) actions.push({ label: '从相册选择', type: 'album' })
  if (sourceType.includes('camera')) actions.push({ label: '拍摄照片', type: 'camera' })

  try {
    const action = actions.length === 1
      ? actions[0]
      : actions[(await uni.showActionSheet({ itemList: actions.map((item) => item.label) })).tapIndex]
    if (!action) return []
    await ensurePrivacyAuthorize()

    const files = await chooseFromMedia({
      count,
      sizeType,
      sourceType: [action.type],
    })
    if (!options.allowOtherFormats && files.some(hasUnsupportedImageExtension)) {
      showError(`仅支持 ${SUPPORTED_IMAGE_FORMATS} 图片`)
      return []
    }
    // #ifdef MP-WEIXIN
    if (files.length && requiresImageContentCheck()) {
      uni.showLoading({ title: '正在检测图片', mask: true })
      try {
        for (const file of files) await ensureImageContentSafe(file.tempFilePath)
      } finally {
        uni.hideLoading()
      }
    }
    // #endif
    return files
  } catch (error) {
    const userMessage = getChooseImageErrorMessage(error)
    if (userMessage) showError(userMessage)
    return []
  }
}

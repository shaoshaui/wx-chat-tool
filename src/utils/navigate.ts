import type { ToolItem } from './tool-catalog'
import { recordTool } from './local-data'
import { recordClick } from './analytics'
import { sectionVisible, toolPathVisible } from './gold-catalog'

export function openWatermarkHelp(mode: 'faq' | 'tutorial') {
  openAppPage('/packages/watermark/help?mode=' + mode)
}

export function openAppPage(url: string, replace = false) {
  if (!toolPathVisible(url)) {
    uni.showToast({ title: '该工具暂未开放', icon: 'none' })
    return
  }
  const fail = (error: unknown) => {
    const message = (error as { errMsg?: string } | undefined)?.errMsg ?? String(error ?? '')
    console.warn('[页面跳转]', url, message)
    uni.showToast({
      title: /limit|MAX_WEBVIEW|webview count/i.test(message) ? '页面打开太多，请返回后重试' : '暂时无法打开页面，请重试',
      icon: 'none',
    })
  }
  try {
    const options = { url, fail }
    if (replace) uni.redirectTo(options)
    else uni.navigateTo(options)
  } catch (error) {
    fail(error)
  }
}

export function openTool(tool: ToolItem, replace = false) {
  if (('group' in tool && typeof tool.group === 'string' && !sectionVisible(tool.group)) ||
      (tool.path && !toolPathVisible(tool.path))) {
    uni.showToast({ title: '该工具暂未开放', icon: 'none' })
    return
  }
  try { recordTool(tool.id) } catch (error) { console.warn('[使用记录]', error) }
  if (tool.type !== 'topic' && (tool.path || tool.shortLink)) {
    try { recordClick(tool.id, tool.title) } catch (error) { console.warn('[工具埋点]', error) }
  }
  if (tool.path) {
    openAppPage(tool.path, replace)
  } else if (tool.shortLink && typeof wx !== 'undefined') {
    wx.navigateToMiniProgram({
      shortLink: tool.shortLink,
      fail: error => {
        if (!error.errMsg.includes('cancel')) uni.showToast({ title: '暂时无法打开服务', icon: 'none' })
      },
    })
  } else {
    uni.showToast({ title: '请在微信中打开此服务', icon: 'none' })
  }
}

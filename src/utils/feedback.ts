import { showConfirmDialog, showNotify, showToast } from 'vant'
import 'vant/es/toast/style'
import 'vant/es/notify/style'
import 'vant/es/dialog/style'
import { i18n } from '@/locales'

/** 轻提示：Vant 没有 info/warning 图标类型，统一用纯文本 Toast */
export const toast = {
  success: (message: string) => showToast({ message, type: 'success', duration: 2500 }),
  error: (message: string) => showToast({ message, type: 'fail', duration: 3000 }),
  info: (message: string) => showToast({ message, duration: 2500 }),
  warning: (message: string) => showToast({ message, duration: 2500 }),
}

/** 顶部通知：用于带标题的 API 结果反馈 */
export function notify(title: string, message: string, type: 'primary' | 'success' | 'danger' | 'warning') {
  const separator = String(i18n.global.locale.value).startsWith('en') ? ': ' : '：'
  showNotify({ type, message: `${title}${separator}${message}`, duration: 3000 })
}

/** 确认弹窗：取消时 reject，与常见的 confirm().then().catch() 用法一致 */
export function confirmDialog(
  message: string,
  title: string,
  confirmButtonText = i18n.global.t('common.confirm'),
  cancelButtonText = i18n.global.t('common.cancel'),
): Promise<void> {
  return showConfirmDialog({
    title,
    message,
    confirmButtonText,
    cancelButtonText,
    closeOnClickOverlay: true,
  }).then(() => undefined)
}

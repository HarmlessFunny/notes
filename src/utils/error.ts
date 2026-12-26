import { i18n } from '@/locales'
import { notify } from '@/utils/feedback'

const t = (key: string) => i18n.global.t(key)

export function handleApiError(error: any, fallbackMessage: string): void {
    const message = error?.response?.data?.message || error?.message || fallbackMessage
    notify(t('common.error'), message, 'danger')
}

export function handleApiSuccess(message: string): void {
    notify(t('common.success'), message, 'success')
}

export function handleApiWarning(message: string): void {
    notify(t('common.warning'), message, 'warning')
}

export function handleApiInfo(message: string): void {
    notify(t('common.info'), message, 'primary')
}

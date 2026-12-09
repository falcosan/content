import { readonly, shallowRef } from 'vue'
import type { ConfirmOptions, ConfirmRequest } from '#types/app'

const pending = shallowRef<ConfirmRequest | null>(null)

export const settleConfirm = (confirmed: boolean) => {
    pending.value?.resolve(confirmed)
    pending.value = null
}

export const confirmAction = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
        settleConfirm(false)
        pending.value = { ...options, resolve }
    })

export const useConfirmRequest = () => readonly(pending)

export const useConfirmStep = <Key = true>() => {
    const confirming = shallowRef<Key | null>(null)
    const bind = (key: Key, action: () => void) => ({
        variant: confirming.value === key ? ('solid' as const) : ('outline' as const),
        onMousedown: (event: MouseEvent) => event.preventDefault(),
        onClick: (event: MouseEvent) => {
            ;(event.currentTarget as HTMLElement).focus()
            if (event.detail > 1) return
            if (confirming.value === key) action()
            confirming.value = confirming.value === key ? null : key
        },
        onBlur: () => (confirming.value = null),
        onKeydown: (event: KeyboardEvent) => {
            if (event.key === 'Enter' && event.repeat) event.preventDefault()
            if (event.key !== 'Escape' || confirming.value === null) return
            event.preventDefault()
            confirming.value = null
        },
    })
    return { confirming, bind }
}

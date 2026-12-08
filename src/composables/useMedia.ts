import { useMutation, useQueryClient } from '@tanstack/vue-query'
import type { AssetMetadata, FolderInput } from '#types/app'
import { api, parseResponse } from '@/api/client'
import { keys } from '@/api/queries'
import { BULK_LIMIT } from '../../shared/validation'
import { notify } from './useToasts'

const inBatches = async (ids: number[], run: (batch: number[]) => Promise<unknown>) => {
    for (let index = 0; index < ids.length; index += BULK_LIMIT) {
        await run(ids.slice(index, index + BULK_LIMIT))
    }
}

const useInvalidate = () => {
    const queryClient = useQueryClient()
    return (...queryKeys: (readonly unknown[])[]) =>
        Promise.all(queryKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

export const useUpdateAsset = () => {
    const invalidate = useInvalidate()
    return useMutation({
        mutationFn: ({ id, ...json }: AssetMetadata & { id: number }) =>
            parseResponse(api.assets[':id'].$put({ param: { id: String(id) }, json })),
        onSuccess: async () => {
            await invalidate(keys.assets)
            notify('Asset saved')
        },
    })
}

const useBulkAssets = <Variables>(
    idsOf: (variables: Variables) => number[],
    run: (batch: number[], variables: Variables) => Promise<unknown>,
    done: string
) => {
    const invalidate = useInvalidate()
    return useMutation({
        mutationFn: (variables: Variables) =>
            inBatches(idsOf(variables), (batch) => run(batch, variables)),
        onSettled: async (_result, error, variables) => {
            await invalidate(keys.assets)
            const count = idsOf(variables).length
            if (!error) notify(count === 1 ? `Asset ${done}` : `${count} assets ${done}`)
        },
    })
}

export const useMoveAssets = () =>
    useBulkAssets(
        ({ ids }: { ids: number[]; folderId: number }) => ids,
        (batch, { folderId }) =>
            parseResponse(api.assets.move.$post({ json: { ids: batch, folderId } })),
        'moved'
    )

export const useDeleteAssets = () =>
    useBulkAssets(
        (ids: number[]) => ids,
        (batch) => parseResponse(api.assets.delete.$post({ json: { ids: batch } })),
        'deleted'
    )

export const useRestoreAssets = () =>
    useBulkAssets(
        (ids: number[]) => ids,
        (batch) => parseResponse(api.assets.restore.$post({ json: { ids: batch } })),
        'restored'
    )

export const useSaveFolder = () => {
    const invalidate = useInvalidate()
    return useMutation({
        mutationFn: ({ id, ...json }: FolderInput & { id?: number }) =>
            id === undefined
                ? parseResponse(api.folders.$post({ json }))
                : parseResponse(api.folders[':id'].$put({ param: { id: String(id) }, json })),
        onSuccess: async (_result, { id }) => {
            await invalidate(keys.folders)
            notify(id === undefined ? 'Folder created' : 'Folder renamed')
        },
    })
}

export const useDeleteFolder = () => {
    const invalidate = useInvalidate()
    return useMutation({
        mutationFn: (id: number) =>
            parseResponse(api.folders[':id'].$delete({ param: { id: String(id) } })),
        onSuccess: async () => {
            await invalidate(keys.folders, keys.assets)
            notify('Folder deleted')
        },
    })
}

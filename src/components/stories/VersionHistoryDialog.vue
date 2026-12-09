<script setup lang="ts">
import { Check, RotateCcw } from '@lucide/vue'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { computed } from 'vue'
import { api, errorMessage, parseResponse } from '@/api/client'
import { keys, versionsQuery } from '@/api/queries'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { useConfirmStep } from '@/composables/useConfirm'
import { notify } from '@/composables/useToasts'
import { formatDateTime } from '@/lib/format'

const { storyId, locked = false } = defineProps<{ storyId: number; locked?: boolean }>()

const open = defineModel<boolean>('open', { required: true })

const STATUS: Record<string, string> = {
    draft: 'Saved',
    published: 'Published',
    unpublished: 'Unpublished',
    workflow_stage_changed: 'Stage changed',
    scheduled_story: 'Scheduled',
    released: 'Released',
}

const queryClient = useQueryClient()
const versions = useInfiniteQuery(
    computed(() => ({ ...versionsQuery(storyId), enabled: open.value }))
)

const items = computed(() => versions.data.value?.pages.flatMap((page) => page.versions) ?? [])

const { confirming, bind } = useConfirmStep<number>()

const restore = useMutation({
    mutationFn: (versionId: number) =>
        parseResponse(
            api.stories[':id'].versions[':versionId'].restore.$post({
                param: { id: String(storyId), versionId: String(versionId) },
            })
        ),
    onSuccess: async () => {
        void queryClient.invalidateQueries({ queryKey: keys.stories })
        await queryClient.invalidateQueries({ queryKey: keys.story(storyId) })
        notify('Version restored')
        open.value = false
    },
})
</script>

<template>
    <UiDialog v-model:open="open" title="Version history">
        <p v-if="locked" class="mb-4 rounded-md border border-border px-3 py-2 text-sm">
            Save or discard your changes before restoring a version.
        </p>
        <p v-if="versions.isError.value" role="alert" class="text-sm">
            {{ errorMessage(versions.error.value) }}
        </p>
        <p v-else-if="versions.isPending.value" class="text-sm text-text-light" aria-busy="true">
            Loading versions…
        </p>
        <p v-else-if="!items.length" class="text-sm text-text-light">
            No versions are available. Storyblok keeps them for a limited time depending on your
            plan.
        </p>
        <ol v-else class="divide-y divide-border/40">
            <li
                v-for="version in items"
                :key="version.id"
                class="flex items-center justify-between gap-4 py-3"
            >
                <div class="min-w-0">
                    <p class="text-sm font-medium">{{ formatDateTime(version.createdAt) }}</p>
                    <p class="text-xs text-text-light">
                        {{ STATUS[version.status] ?? version.status }}
                        <template v-if="version.author"> · {{ version.author }}</template>
                    </p>
                </div>
                <UiButton
                    size="sm"
                    v-bind="bind(version.id, () => restore.mutate(version.id))"
                    :icon="confirming === version.id ? Check : RotateCcw"
                    :disabled="locked || restore.isPending.value"
                    :loading="restore.isPending.value && restore.variables.value === version.id"
                    aria-live="polite"
                >
                    {{ confirming === version.id ? 'Confirm restore' : 'Restore' }}
                </UiButton>
            </li>
        </ol>
        <div v-if="versions.hasNextPage.value" class="mt-4 flex justify-center">
            <UiButton
                :loading="versions.isFetchingNextPage.value"
                @click="versions.fetchNextPage()"
            >
                Load more
            </UiButton>
        </div>
    </UiDialog>
</template>

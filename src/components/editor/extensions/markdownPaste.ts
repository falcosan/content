import { Extension } from '@tiptap/core'
import { DOMParser as SchemaParser, type Slice } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { isMarkdown, pastedTextToHtml } from '@/lib/content'

const DEFAULT_TEXT_PARSING = null as unknown as Slice

export const MarkdownPaste = Extension.create({
    name: 'markdownPaste',
    priority: 101,
    addProseMirrorPlugins() {
        let rendered = false
        return [
            new Plugin({
                props: {
                    handleDOMEvents: {
                        paste: () => {
                            rendered = false
                            return false
                        },
                    },
                    clipboardTextParser: (text, $context, plain, view) => {
                        const source = text.replace(/\r\n?/g, '\n')
                        if (!source.trim() || (!plain && !isMarkdown(source))) {
                            return DEFAULT_TEXT_PARSING
                        }
                        const { body } = new DOMParser().parseFromString(
                            pastedTextToHtml(source),
                            'text/html'
                        )
                        const slice = SchemaParser.fromSchema(view.state.schema).parseSlice(body, {
                            context: $context,
                        })
                        rendered = plain
                        return slice
                    },
                    handlePaste: (view, _event, slice) => {
                        if (!rendered) return false
                        rendered = false
                        view.dispatch(
                            view.state.tr
                                .replaceSelection(slice)
                                .scrollIntoView()
                                .setMeta('paste', true)
                                .setMeta('uiEvent', 'paste')
                        )
                        return true
                    },
                },
            }),
        ]
    },
})

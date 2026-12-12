import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { EditorContent, useEditor, useEditorState, type AnyExtension } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import { Placeholder } from '@tiptap/extension-placeholder'
import { EditorState, StateField, type Extension } from '@codemirror/state'
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  lineNumbers,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { CSS } from '@dnd-kit/utilities'
import {
  Bold,
  Braces,
  ChevronDown,
  ChevronRight,
  Code,
  GripVertical,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
  Tag,
  Trash2,
  Underline as UnderlineIcon,
  X,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'

const SURFACE = 'rounded-lg border border-line bg-surface'
const HEAD = 'flex h-6 shrink-0 items-center gap-1.5 border-b border-line bg-surface-2/60 px-2 font-mono text-[10.5px] text-subtle'
const BODY = 'min-h-[92px] flex-1 overflow-hidden'
const BODY_S = 'min-h-[80px] flex-1 overflow-hidden'

const prose = cn(
  'relative min-h-[92px] flex-1',
  '[&_.ProseMirror]:h-full [&_.ProseMirror]:overflow-y-auto [&_.ProseMirror]:px-2.5',
  '[&_.ProseMirror]:py-2 [&_.ProseMirror]:text-[12.5px] [&_.ProseMirror]:leading-relaxed',
  '[&_.ProseMirror]:text-fg [&_.ProseMirror]:outline-none',
  '[&_h2]:mt-2 [&_h2]:mb-1 [&_h2]:font-display [&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:text-fg',
  '[&_h3]:mt-1.5 [&_h3]:mb-1 [&_h3]:font-display [&_h3]:text-[12.5px] [&_h3]:font-semibold [&_h3]:text-fg',
  '[&_p]:my-1 [&_strong]:font-semibold [&_em]:text-muted [&_s]:text-subtle [&_s]:line-through',
  '[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-4',
  '[&_blockquote]:my-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-primary/60 [&_blockquote]:pl-2 [&_blockquote]:text-muted [&_blockquote]:italic',
  '[&_code]:rounded-xs [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-[11.5px] [&_code]:text-accent',
  '[&_pre]:my-1.5 [&_pre]:overflow-x-auto [&_pre]:rounded-sm [&_pre]:bg-surface-2 [&_pre]:p-2 [&_pre]:font-mono [&_pre]:text-[11.5px] [&_pre]:text-fg',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-fg',
  '[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2',
  '[&_.is-empty]:before:pointer-events-none [&_.is-empty]:before:float-left [&_.is-empty]:before:text-subtle',
  "[&_.is-empty]:before:content-['attr(data-placeholder)']",
)

const RICH_EXTENSIONS: AnyExtension[] = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: false,
    underline: false,
  }),
  Underline,
  Link.configure({ openOnClick: false, autolink: true, defaultProtocol: 'https' }),
  Placeholder.configure({ placeholder: 'Start writing…' }),
]

type MarkKey =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'h2'
  | 'h3'
  | 'bullet'
  | 'ordered'
  | 'quote'
  | 'code'
  | 'link'

interface ToolbarAction {
  id: string
  label: string
  icon: typeof Bold
  stateKey: MarkKey
  run: () => void
}

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}): React.ReactElement {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-sm transition-colors duration-150',
        active ? 'bg-primary text-primary-fg shadow-xs' : 'text-subtle hover:bg-surface-2 hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

function EditorShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return <div className={cn('flex h-full w-full flex-col overflow-hidden', SURFACE)}>{children}</div>
}

function RichTextToolbar() {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: RICH_EXTENSIONS,
    content:
      '<h2>Easy to Find</h2><p>A curated library of <strong>interface motion</strong> built on shared design tokens.</p><ul><li>Composable demos</li><li>Copy-ready source</li></ul>',
    editorProps: { attributes: { class: 'focus:outline-none' } },
  })

  const marks = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance?.isActive('bold') ?? false,
      italic: instance?.isActive('italic') ?? false,
      underline: instance?.isActive('underline') ?? false,
      strike: instance?.isActive('strike') ?? false,
      h2: instance?.isActive('heading', { level: 2 }) ?? false,
      h3: instance?.isActive('heading', { level: 3 }) ?? false,
      bullet: instance?.isActive('bulletList') ?? false,
      ordered: instance?.isActive('orderedList') ?? false,
      quote: instance?.isActive('blockquote') ?? false,
      code: instance?.isActive('code') ?? false,
      link: instance?.isActive('link') ?? false,
    }),
  })

  const actions: ToolbarAction[] = useMemo(() => {
    if (!editor) return []
    const chain = () => editor.chain().focus()
    return [
      { id: 'bold', label: 'Bold', icon: Bold, stateKey: 'bold', run: () => void chain().toggleBold().run() },
      { id: 'italic', label: 'Italic', icon: Italic, stateKey: 'italic', run: () => void chain().toggleItalic().run() },
      { id: 'underline', label: 'Underline', icon: UnderlineIcon, stateKey: 'underline', run: () => void chain().toggleUnderline().run() },
      { id: 'strike', label: 'Strike', icon: Strikethrough, stateKey: 'strike', run: () => void chain().toggleStrike().run() },
      { id: 'h2', label: 'Heading 2', icon: Heading2, stateKey: 'h2', run: () => void chain().toggleHeading({ level: 2 }).run() },
      { id: 'h3', label: 'Heading 3', icon: Heading3, stateKey: 'h3', run: () => void chain().toggleHeading({ level: 3 }).run() },
      { id: 'bullet', label: 'Bullet list', icon: List, stateKey: 'bullet', run: () => void chain().toggleBulletList().run() },
      { id: 'ordered', label: 'Ordered list', icon: ListOrdered, stateKey: 'ordered', run: () => void chain().toggleOrderedList().run() },
      { id: 'quote', label: 'Blockquote', icon: Quote, stateKey: 'quote', run: () => void chain().toggleBlockquote().run() },
      { id: 'code', label: 'Inline code', icon: Code, stateKey: 'code', run: () => void chain().toggleCode().run() },
      {
        id: 'link',
        label: 'Link',
        icon: Link2,
        stateKey: 'link',
        run: () => void chain().toggleLink({ href: 'https://motionatlas.dev' }).run(),
      },
    ]
  }, [editor])

  if (!editor) {
    return (
      <EditorShell>
        <div className={HEAD} />
        <div className={BODY} />
      </EditorShell>
    )
  }

  return (
    <EditorShell>
      <div className={cn(HEAD, 'gap-0.5 overflow-x-auto no-scrollbar')}>
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <ToolbarButton
              key={action.id}
              label={action.label}
              active={marks?.[action.stateKey] ?? false}
              onClick={action.run}
            >
              <Icon className="size-3.5" aria-hidden />
            </ToolbarButton>
          )
        })}
      </div>
      <div className={prose}>
        <EditorContent editor={editor} className="h-full" />
      </div>
    </EditorShell>
  )
}

const BUBBLE_EXTENSIONS: AnyExtension[] = [
  StarterKit.configure({ heading: { levels: [2] }, link: false, underline: false }),
  Underline,
  Link.configure({ openOnClick: false }),
  Placeholder.configure({ placeholder: 'Select a word to format it…' }),
]

function TiptapBubbleMenu() {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: BUBBLE_EXTENSIONS,
    content:
      '<h2>Bubble menu</h2><p>Select any run of text in this paragraph and a floating toolbar appears <strong>anchored to the selection</strong>.</p>',
    editorProps: { attributes: { class: 'focus:outline-none' } },
  })

  const marks = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance?.isActive('bold') ?? false,
      italic: instance?.isActive('italic') ?? false,
      code: instance?.isActive('code') ?? false,
    }),
  })

  if (!editor) {
    return (
      <EditorShell>
        <div className={BODY} />
      </EditorShell>
    )
  }

  const items: { id: string; label: string; icon: typeof Bold; active: boolean; run: () => void }[] = [
    { id: 'b', label: 'Bold', icon: Bold, active: marks?.bold ?? false, run: () => void editor.chain().focus().toggleBold().run() },
    { id: 'i', label: 'Italic', icon: Italic, active: marks?.italic ?? false, run: () => void editor.chain().focus().toggleItalic().run() },
    { id: 'c', label: 'Code', icon: Code, active: marks?.code ?? false, run: () => void editor.chain().focus().toggleCode().run() },
  ]

  return (
    <EditorShell>
      <div className={prose}>
        <EditorContent editor={editor} className="h-full" />
      </div>
      <BubbleMenu
        editor={editor}
        options={{ placement: 'bottom-start', offset: 6 }}
        className="flex items-center gap-0.5 rounded-md border border-line-strong bg-elevated p-0.5 shadow-lg"
      >
        {items.map((item) => {
          const Icon = item.icon
          return (
            <ToolbarButton
              key={item.id}
              label={item.label}
              active={item.active}
              onClick={item.run}
            >
              <Icon className="size-3.5" aria-hidden />
            </ToolbarButton>
          )
        })}
      </BubbleMenu>
      <p className="flex h-6 shrink-0 items-center gap-1.5 border-t border-line px-2.5 text-[10.5px] text-subtle">
        <span className="size-1.5 rounded-pill bg-primary" aria-hidden />
        Select text to reveal the floating menu
      </p>
    </EditorShell>
  )
}

function TiptapWordCount() {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: RICH_EXTENSIONS,
    content:
      '<h2>Editorial note</h2><p>Draft the release summary, then trim every sentence until the structure carries the meaning on its own.</p>',
    editorProps: { attributes: { class: 'focus:outline-none' } },
  })

  const stats = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const text = instance ? instance.getText() : ''
      const trimmed = text.trim()
      const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length
      return { words, characters: text.length, minutes: Math.max(1, Math.round(words / 220)) }
    },
  })

  if (!editor) {
    return (
      <EditorShell>
        <div className={BODY} />
      </EditorShell>
    )
  }

  return (
    <EditorShell>
      <div className={prose}>
        <EditorContent editor={editor} className="h-full" />
      </div>
      <div className="flex h-7 shrink-0 items-center gap-3 border-t border-line bg-surface-2/50 px-2.5 font-mono text-[10.5px] text-muted tabular-nums">
        <span>
          <span className="text-fg">{stats?.words ?? 0}</span> words
        </span>
        <span>
          <span className="text-fg">{stats?.characters ?? 0}</span> chars
        </span>
        <span className="ml-auto text-subtle">{stats?.minutes ?? 1} min read</span>
      </div>
    </EditorShell>
  )
}

const CM_BASE = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--atlas-surface)',
      color: 'var(--atlas-fg)',
      fontSize: '12px',
    },
    '.cm-content': {
      caretColor: 'var(--atlas-primary)',
      padding: '6px 0',
      fontFamily: 'var(--atlas-font-mono)',
    },
    '.cm-scroller': {
      fontFamily: 'var(--atlas-font-mono)',
      lineHeight: '1.6',
      overflow: 'auto',
    },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      color: 'var(--atlas-subtle)',
      border: 'none',
      borderRight: '1px solid var(--atlas-border)',
    },
    '.cm-activeLine': { backgroundColor: 'color-mix(in oklab, var(--atlas-primary) 10%, transparent)' },
    '.cm-activeLineGutter': {
      backgroundColor: 'color-mix(in oklab, var(--atlas-primary) 14%, transparent)',
      color: 'var(--atlas-fg)',
    },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--atlas-primary)' },
    '.cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'color-mix(in oklab, var(--atlas-primary) 28%, transparent)',
    },
    '&.cm-focused .cm-selectionBackground': {
      backgroundColor: 'color-mix(in oklab, var(--atlas-primary) 30%, transparent)',
    },
    '.cm-line.cm-diffAdd': {
      backgroundColor: 'color-mix(in oklab, var(--atlas-success) 16%, transparent)',
    },
    '.cm-line.cm-diffDel': {
      backgroundColor: 'color-mix(in oklab, var(--atlas-danger) 16%, transparent)',
    },
    '&.cm-focused': { outline: 'none' },
  },
  { dark: true },
)

const CM_SHARED: Extension[] = [oneDark, CM_BASE, highlightSpecialChars(), drawSelection()]

function useCodeMirror(doc: string, extensions: Extension[]): RefObject<HTMLDivElement | null> {
  const host = useRef<HTMLDivElement>(null)
  const config = useRef({ doc, extensions })
  config.current = { doc, extensions }

  useEffect(() => {
    const node = host.current
    if (!node) return
    const view = new EditorView({
      state: EditorState.create({ doc: config.current.doc, extensions: config.current.extensions }),
      parent: node,
    })
    return () => view.destroy()
  }, [])

  return host
}

const CM_SAMPLE = `const atlas = createRegistry({
  motion: 96,
  components: 64,
  recipes: 42,
})

export default atlas`

function CodeMirrorPlayground() {
  const extensions = useMemo<Extension[]>(
    () => [...CM_SHARED, javascript(), EditorView.lineWrapping],
    [],
  )
  const host = useCodeMirror(CM_SAMPLE, extensions)

  return (
    <EditorShell>
      <div className={HEAD}>
        <span className="text-primary">registry.ts</span>
        <span className="ml-auto">JavaScript · one-dark</span>
      </div>
      <div ref={host} className={BODY} />
    </EditorShell>
  )
}

function CodeMirrorLineNumbers() {
  const [caret, setCaret] = useState(0)
  const listener = useMemo<Extension>(
    () =>
      EditorView.updateListener.of((update: ViewUpdate) => {
        if (!update.selectionSet && !update.docChanged) return
        setCaret(update.state.selection.main.head)
      }),
    [],
  )
  const extensions = useMemo<Extension[]>(
    () => [
      ...CM_SHARED,
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      EditorView.lineWrapping,
      listener,
    ],
    [listener],
  )
  const host = useCodeMirror(CM_SAMPLE, extensions)

  return (
    <EditorShell>
      <div className={HEAD}>
        <span className="text-accent">theme.css</span>
        <span className="ml-auto">active line · editable</span>
      </div>
      <div ref={host} className={BODY_S} />
      <div className="flex h-6 shrink-0 items-center gap-3 border-t border-line bg-surface-2/50 px-2 font-mono text-[10.5px] text-subtle">
        <span className="tabular-nums">caret {caret}</span>
        <span className="ml-auto">click into the code</span>
      </div>
    </EditorShell>
  )
}

const READONLY_DOC = `{
  "id": "editor/rich-text",
  "engine": "tiptap",
  "tags": ["editor", "toolbar"],
  "deps": ["@tiptap/react"]
}`

function CodeMirrorReadonly() {
  const extensions = useMemo<Extension[]>(
    () => [
      ...CM_SHARED,
      javascript(),
      lineNumbers(),
      highlightActiveLine(),
      EditorState.readOnly.of(true),
      EditorView.editable.of(false),
    ],
    [],
  )
  const host = useCodeMirror(READONLY_DOC, extensions)

  return (
    <EditorShell>
      <div className={HEAD}>
        <Braces className="size-3 text-primary" aria-hidden />
        <span>manifest.json</span>
        <span className="ml-auto rounded-pill bg-surface-2 px-1.5 text-[9.5px] tracking-[0.12em] text-muted uppercase">
          read only
        </span>
      </div>
      <div ref={host} className={BODY} />
    </EditorShell>
  )
}

const DIFF_BEFORE = `function ease(t) {
  const c = 1.70158
  const p = t - 1
  return p * p * ((c + 1) * p + c) + 1
}`

const DIFF_AFTER = `function ease(t) {
  const c1 = 1.70158
  const c3 = c1 + 1
  const p = t - 1
  return c3 * p * p * p + c1 * p * p + 1
}`

function changedLineField(reference: string, kind: 'Add' | 'Del'): Extension {
  return StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update: (value, transaction) =>
      transaction.docChanged ? buildDiff(transaction.state, reference, kind) : value,
    provide: (field) => EditorView.decorations.from(field),
  })
}

function buildDiff(state: EditorState, reference: string, kind: 'Add' | 'Del'): DecorationSet {
  const referenceLines = reference.split('\n')
  const ranges = []
  for (let index = 0; index < state.doc.lines; index += 1) {
    const line = state.doc.line(index + 1)
    if (line.text === referenceLines[index]) continue
    ranges.push(Decoration.line({ class: `cm-diff${kind}` }).range(line.from))
  }
  return Decoration.set(ranges, true)
}

function CodeMirrorDiff() {
  const beforeHost = useRef<HTMLDivElement>(null)
  const afterHost = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const beforeNode = beforeHost.current
    const afterNode = afterHost.current
    if (!beforeNode || !afterNode) return

    const shared: Extension[] = [
      oneDark,
      CM_BASE,
      highlightSpecialChars(),
      drawSelection(),
      javascript(),
    ]

    const before = new EditorView({
      state: EditorState.create({
        doc: DIFF_BEFORE,
        extensions: [
          ...shared,
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          EditorState.readOnly.of(true),
          EditorView.editable.of(false),
          changedLineField(DIFF_AFTER, 'Del'),
        ],
      }),
      parent: beforeNode,
    })

    const after = new EditorView({
      state: EditorState.create({
        doc: DIFF_AFTER,
        extensions: [
          ...shared,
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          changedLineField(DIFF_BEFORE, 'Add'),
        ],
      }),
      parent: afterNode,
    })

    const sync = (from: EditorView, to: EditorView): (() => void) => {
      const handler = (): void => {
        const span = from.scrollDOM.scrollHeight - from.scrollDOM.clientHeight
        const ratio = span > 0 ? from.scrollDOM.scrollTop / span : 0
        to.scrollDOM.scrollTop =
          ratio * Math.max(0, to.scrollDOM.scrollHeight - to.scrollDOM.clientHeight)
      }
      from.scrollDOM.addEventListener('scroll', handler, { passive: true })
      return () => from.scrollDOM.removeEventListener('scroll', handler)
    }

    const stopForward = sync(before, after)
    const stopBack = sync(after, before)

    return () => {
      stopForward()
      stopBack()
      before.destroy()
      after.destroy()
    }
  }, [])

  return (
    <EditorShell>
      <div className={cn(HEAD, 'grid grid-cols-2 divide-x divide-line')}>
        <span className="flex items-center gap-1.5 text-danger">
          <span className="size-1.5 rounded-pill bg-danger" aria-hidden />
          before
        </span>
        <span className="flex items-center gap-1.5 text-success">
          <span className="size-1.5 rounded-pill bg-success" aria-hidden />
          after
        </span>
      </div>
      <div className={cn(BODY, 'grid grid-cols-2 divide-x divide-line')}>
        <div ref={beforeHost} className="min-w-0 overflow-hidden" />
        <div ref={afterHost} className="min-w-0 overflow-hidden" />
      </div>
    </EditorShell>
  )
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

function isBranch(value: JsonValue): value is JsonValue[] | { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null
}

function JsonNode({
  name,
  value,
  depth,
  isLast,
}: {
  name: string | null
  value: JsonValue
  depth: number
  isLast: boolean
}): React.ReactElement {
  const [open, setOpen] = useState(depth < 2)

  if (!isBranch(value)) {
    return (
      <div
        className="flex min-w-0 items-start gap-1 font-mono text-[11px] leading-[1.55]"
        style={{ paddingLeft: depth * 11 }}
      >
        {name !== null ? <span className="shrink-0 text-primary">{name}</span> : null}
        {name !== null ? <span className="text-subtle">:</span> : null}
        <span className="min-w-0 break-words">
          {typeof value === 'string' ? (
            <span className="text-success">&quot;{value}&quot;</span>
          ) : typeof value === 'number' ? (
            <span className="text-accent">{value}</span>
          ) : (
            <span className="text-warning">{String(value)}</span>
          )}
        </span>
        {isLast ? null : <span className="text-subtle">,</span>}
      </div>
    )
  }

  const entries: [string, JsonValue][] = Array.isArray(value)
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value)
  const openBrace = Array.isArray(value) ? '[' : '{'
  const closeBrace = Array.isArray(value) ? ']' : '}'
  const comma = isLast ? null : <span className="text-subtle">,</span>

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        style={{ paddingLeft: depth * 11 }}
        className="flex w-full min-w-0 items-center gap-1 text-left font-mono text-[11px] leading-[1.55] text-muted transition-colors hover:text-fg"
      >
        {open ? (
          <ChevronDown className="size-3 shrink-0 text-subtle" aria-hidden />
        ) : (
          <ChevronRight className="size-3 shrink-0 text-subtle" aria-hidden />
        )}
        {name !== null ? <span className="shrink-0 text-primary">{name}</span> : null}
        {name !== null ? <span className="text-subtle">:</span> : null}
        <span className="text-subtle">{openBrace}</span>
        {open ? null : (
          <>
            <span className="text-subtle">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </span>
            <span className="text-subtle">{closeBrace}</span>
            {comma}
          </>
        )}
      </button>
      {open ? (
        <>
          {entries.map(([key, child], index) => (
            <JsonNode
              key={key}
              name={Array.isArray(value) ? null : key}
              value={child}
              depth={depth + 1}
              isLast={index === entries.length - 1}
            />
          ))}
          <div
            className="font-mono text-[11px] leading-[1.55] text-subtle"
            style={{ paddingLeft: depth * 11 }}
          >
            {closeBrace}
            {comma}
          </div>
        </>
      ) : null}
    </div>
  )
}

const JSON_DOC: JsonValue = {
  entry: {
    id: 'editor/json-tree',
    engines: ['css'],
    deps: [],
    demo: { editable: false, collapsible: true, height: 92 },
  },
  tags: ['json', 'tree', 'syntax'],
  weight: 0.42,
  published: true,
  notes: null,
}

function JsonTree() {
  return (
    <EditorShell>
      <div className={HEAD}>
        <Braces className="size-3 text-primary" aria-hidden />
        <span>entry.json</span>
        <span className="ml-auto">click a node to fold</span>
      </div>
      <div className="min-h-[92px] flex-1 overflow-auto px-2 py-1.5">
        <JsonNode name={null} value={JSON_DOC} depth={0} isLast />
      </div>
    </EditorShell>
  )
}

interface RowItem {
  id: string
  label: string
  meta: string
}

const SORT_ITEMS: RowItem[] = [
  { id: 'a', label: 'Design tokens', meta: '142' },
  { id: 'b', label: 'Motion presets', meta: '68' },
  { id: 'c', label: 'Chart recipes', meta: '24' },
  { id: 'd', label: 'Editor kit', meta: '12' },
]

function RowShell({
  label,
  meta,
  floating,
}: {
  label: string
  meta: string
  floating: boolean
}): React.ReactElement {
  return (
    <div
      className={cn(
        'flex w-full items-center gap-1.5 rounded-md border px-1.5 py-1',
        floating
          ? 'border-primary/60 bg-elevated shadow-md'
          : 'border-line bg-surface-2/70',
      )}
    >
      <GripVertical className="size-3.5 shrink-0 text-subtle" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[11.5px] text-fg">{label}</span>
      <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">{meta}</span>
    </div>
  )
}

function SortableRow({ id, label, meta }: RowItem): React.ReactElement {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
    >
      <div className="flex items-center gap-1.5 rounded-md border border-line bg-surface-2/70 px-1.5 py-1 hover:border-line-strong hover:bg-elevated">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${label}`}
          className="flex size-5 shrink-0 cursor-grab items-center justify-center rounded-xs text-subtle transition-colors hover:bg-surface hover:text-fg active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" aria-hidden />
        </button>
        <span className="min-w-0 flex-1 truncate text-[11.5px] text-fg">{label}</span>
        <span className="shrink-0 font-mono text-[10px] text-subtle tabular-nums">{meta}</span>
      </div>
    </li>
  )
}

function SortableList() {
  const [items, setItems] = useState(SORT_ITEMS)
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragStart = (event: DragStartEvent): void => setActiveId(String(event.active.id))
  const onDragEnd = (event: DragEndEvent): void => {
    setActiveId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return
    setItems((previous) => {
      const from = previous.findIndex((item) => item.id === active.id)
      const to = previous.findIndex((item) => item.id === over.id)
      return from === -1 || to === -1 ? previous : arrayMove(previous, from, to)
    })
  }

  const activeItem = items.find((item) => item.id === activeId) ?? null

  return (
    <EditorShell>
      <div className={HEAD}>
        <span className="text-primary">layers</span>
        <span className="ml-auto">drag the handle, or focus + arrows</span>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex min-h-[92px] flex-1 flex-col gap-1 overflow-y-auto p-1.5">
            {items.map((item) => (
              <SortableRow key={item.id} {...item} />
            ))}
          </ul>
        </SortableContext>
        <DragOverlay>
          {activeItem ? (
            <div className="w-[190px]">
              <RowShell label={activeItem.label} meta={activeItem.meta} floating />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </EditorShell>
  )
}

interface KanbanCard {
  id: string
  title: string
}

const KANBAN_COLUMNS = ['backlog', 'review', 'shipped'] as const
type KanbanColumnId = (typeof KANBAN_COLUMNS)[number]

const KANBAN_SEED: Record<KanbanColumnId, KanbanCard[]> = {
  backlog: [
    { id: 'k1', title: 'Token audit' },
    { id: 'k2', title: 'Chart theming' },
  ],
  review: [{ id: 'k3', title: 'Toolbar a11y' }],
  shipped: [{ id: 'k4', title: 'Grid density' }],
}

function CardShell({ title, floating }: { title: string; floating: boolean }): React.ReactElement {
  return (
    <div
      className={cn(
        'flex w-full items-center gap-1 rounded-sm border border-line bg-surface px-1.5 py-1 text-[11px] text-fg shadow-xs',
        floating && 'border-primary/60 shadow-md',
      )}
    >
      <GripVertical className="size-3 shrink-0 text-subtle" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{title}</span>
    </div>
  )
}

function KanbanCardItem({ id, title }: KanbanCard): React.ReactElement {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
    >
      <div className="flex items-center gap-1 rounded-sm border border-line bg-surface px-1.5 py-1 text-[11px] text-fg shadow-xs">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Move ${title}`}
          className="flex size-3 shrink-0 cursor-grab items-center justify-center rounded-xs text-subtle transition-colors hover:text-fg active:cursor-grabbing"
        >
          <GripVertical className="size-3" aria-hidden />
        </button>
        <span className="min-w-0 flex-1 truncate">{title}</span>
      </div>
    </li>
  )
}

function KanbanColumn({
  id,
  cards,
}: {
  id: KanbanColumnId
  cards: KanbanCard[]
}): React.ReactElement {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[92px] min-w-0 flex-1 flex-col gap-1 rounded-md border border-line bg-bg-alt/50 p-1 transition-colors duration-200',
        isOver && 'border-primary/70 bg-primary-soft/30',
      )}
    >
      <div className="flex h-4 shrink-0 items-center gap-1 px-0.5">
        <span className="truncate text-[10px] font-medium tracking-[0.14em] text-subtle uppercase">
          {id}
        </span>
        <span className="ml-auto font-mono text-[9.5px] text-subtle tabular-nums">{cards.length}</span>
      </div>
      <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-w-0 flex-1 flex-col gap-1">
          {cards.map((card) => (
            <KanbanCardItem key={card.id} {...card} />
          ))}
        </ul>
      </SortableContext>
    </div>
  )
}

function KanbanBoard() {
  const [board, setBoard] = useState(KANBAN_SEED)
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const findColumn = (id: string): KanbanColumnId | null => {
    const known = KANBAN_COLUMNS.find((column) => column === id)
    if (known) return known
    return KANBAN_COLUMNS.find((column) => board[column].some((card) => card.id === id)) ?? null
  }

  const onDragStart = (event: DragStartEvent): void => setActiveId(String(event.active.id))

  const onDragOver = (event: DragOverEvent): void => {
    const { active, over } = event
    if (!over) return
    const from = findColumn(String(active.id))
    const to = findColumn(String(over.id))
    if (!from || !to || from === to) return
    setBoard((previous) => {
      const source = previous[from]
      const index = source.findIndex((card) => card.id === active.id)
      if (index === -1) return previous
      const moved = source[index]
      if (!moved) return previous
      const remaining = source.filter((card) => card.id !== active.id)
      return { ...previous, [from]: remaining, [to]: [...previous[to], moved] }
    })
  }

  const onDragEnd = (event: DragEndEvent): void => {
    setActiveId(null)
    const { active, over } = event
    if (!over) return
    const column = findColumn(String(active.id))
    if (!column) return
    setBoard((previous) => {
      const cards = previous[column]
      const from = cards.findIndex((card) => card.id === active.id)
      const to = cards.findIndex((card) => card.id === over.id)
      if (from === -1 || to === -1 || from === to) return previous
      return { ...previous, [column]: arrayMove(cards, from, to) }
    })
  }

  const activeCard =
    KANBAN_COLUMNS.flatMap((column) => board[column]).find((card) => card.id === activeId) ?? null

  return (
    <EditorShell>
      <div className={HEAD}>
        <span className="text-accent">board</span>
        <span className="ml-auto">drag a card across columns</span>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex min-h-[92px] flex-1 gap-1.5 p-1.5">
          {KANBAN_COLUMNS.map((column) => (
            <KanbanColumn key={column} id={column} cards={board[column]} />
          ))}
        </div>
        <DragOverlay>
          {activeCard ? (
            <div className="w-[104px]">
              <CardShell title={activeCard.title} floating />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </EditorShell>
  )
}

const MARKDOWN_SOURCE = `# Release 4.2

Ship the **editor kit** with \`code blocks\` and live preview.

- 12 new chart recipes
- Zero new dependencies
- Ships on _Friday_`

type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'em'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'link'; value: string }

function tokenizeInline(source: string): InlineToken[] {
  const pattern = /(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  const tokens: InlineToken[] = []
  let cursor = 0
  let match = pattern.exec(source)
  while (match !== null) {
    if (match.index > cursor) {
      tokens.push({ kind: 'text', value: source.slice(cursor, match.index) })
    }
    const raw = match[0]
    if (raw.startsWith('**')) tokens.push({ kind: 'strong', value: raw.slice(2, -2) })
    else if (raw.startsWith('`')) tokens.push({ kind: 'code', value: raw.slice(1, -1) })
    else if (raw.startsWith('[')) tokens.push({ kind: 'link', value: raw.slice(1, raw.indexOf('](')) })
    else tokens.push({ kind: 'em', value: raw.slice(1, -1) })
    cursor = match.index + raw.length
    match = pattern.exec(source)
  }
  if (cursor < source.length) tokens.push({ kind: 'text', value: source.slice(cursor) })
  return tokens
}

function renderInline(source: string, keyPrefix: string): React.ReactNode[] {
  return tokenizeInline(source).map((token, index) => {
    const key = `${keyPrefix}-${index}`
    if (token.kind === 'strong') {
      return (
        <strong key={key} className="font-semibold text-fg">
          {token.value}
        </strong>
      )
    }
    if (token.kind === 'em') return <em key={key} className="text-muted">{token.value}</em>
    if (token.kind === 'code') {
      return (
        <code key={key} className="rounded-xs bg-surface-2 px-1 font-mono text-[10.5px] text-accent">
          {token.value}
        </code>
      )
    }
    if (token.kind === 'link') {
      return (
        <span key={key} className="text-primary underline underline-offset-2">
          {token.value}
        </span>
      )
    }
    return <span key={key}>{token.value}</span>
  })
}

function MarkdownPreview() {
  const [source, setSource] = useState(MARKDOWN_SOURCE)
  const blocks: React.ReactNode[] = []
  let list: string[] = []

  const flush = (key: string): void => {
    if (list.length === 0) return
    const items = list
    list = []
    blocks.push(
      <ul key={key} className="my-1 list-disc pl-4 text-[11.5px] text-muted">
        {items.map((item, index) => (
          <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
        ))}
      </ul>,
    )
  }

  source.split('\n').forEach((line, index) => {
    const key = `md-${index}`
    if (line.startsWith('- ')) {
      list.push(line.slice(2))
      return
    }
    flush(key)
    if (line.startsWith('# ')) {
      blocks.push(
        <h3 key={key} className="mt-1 mb-1 font-display text-[12.5px] font-semibold text-fg first:mt-0">
          {renderInline(line.slice(2), key)}
        </h3>,
      )
      return
    }
    if (line.trim() === '') return
    blocks.push(
      <p key={key} className="my-1 text-[11.5px] leading-relaxed text-muted first:mt-0">
        {renderInline(line, key)}
      </p>,
    )
  })
  flush('md-tail')

  return (
    <EditorShell>
      <div className={cn(HEAD, 'grid grid-cols-2 divide-x divide-line')}>
        <span className="flex items-center gap-1.5">
          <Code className="size-3 text-primary" aria-hidden />
          markdown
        </span>
        <span className="flex items-center gap-1.5">
          <Braces className="size-3 text-accent" aria-hidden />
          preview
        </span>
      </div>
      <div className="grid min-h-[104px] flex-1 grid-rows-2 overflow-hidden sm:grid-cols-2 sm:grid-rows-1 sm:divide-x sm:divide-line">
        <textarea
          value={source}
          onChange={(event) => setSource(event.target.value)}
          spellCheck={false}
          aria-label="Markdown source"
          className="min-h-0 w-full resize-none bg-transparent px-2 py-1.5 font-mono text-[11px] leading-relaxed text-muted outline-none placeholder:text-subtle"
        />
        <div className="min-h-0 overflow-y-auto border-t border-line px-2 py-1.5 sm:border-t-0">
          {blocks}
        </div>
      </div>
    </EditorShell>
  )
}

const TAG_SUGGESTIONS = ['motion', 'canvas', 'tokens', 'a11y', 'charts']

function TagInput() {
  const [tags, setTags] = useState<string[]>(['motion', 'tokens'])
  const [draft, setDraft] = useState('')

  const commit = (): void => {
    const value = draft.trim().replace(/,$/, '').toLowerCase()
    setTags((previous) =>
      value === '' || previous.includes(value) ? previous : [...previous, value],
    )
    setDraft('')
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit()
      return
    }
    if (event.key === 'Backspace' && draft === '') {
      setTags((previous) => previous.slice(0, -1))
    }
  }

  const remaining = TAG_SUGGESTIONS.filter((item) => !tags.includes(item))

  return (
    <EditorShell>
      <div className="flex max-h-[48px] min-h-0 shrink-0 items-center gap-1.5 overflow-y-auto border-b border-line bg-surface-2/60 px-2 py-1.5">
        <Tag className="size-3 shrink-0 text-primary" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex h-5 items-center gap-1 rounded-pill border border-primary/30 bg-primary-soft pr-1 pl-2 text-[10.5px] font-medium text-primary"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => setTags((previous) => previous.filter((item) => item !== tag))}
                className="flex size-3.5 items-center justify-center rounded-pill transition-colors hover:bg-primary/20"
              >
                <X className="size-2.5" aria-hidden />
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            onBlur={commit}
            placeholder={tags.length === 0 ? 'Add a tag' : ''}
            aria-label="Add a tag"
            className="h-5 min-w-16 flex-1 bg-transparent text-[11.5px] text-fg outline-none placeholder:text-subtle"
          />
        </div>
      </div>
      <div className="min-h-[52px] flex-1 overflow-y-auto p-1.5">
        <p className="px-0.5 pb-1 text-[10px] tracking-[0.14em] text-subtle uppercase">suggested</p>
        {remaining.length === 0 ? (
          <p className="px-0.5 py-2 text-center text-[11px] text-subtle">All suggestions applied</p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {remaining.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTags((previous) => [...previous, item])}
                className="inline-flex h-5 items-center rounded-pill border border-line bg-surface-2 px-2 text-[10.5px] text-muted transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary"
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex h-6 shrink-0 items-center gap-2 border-t border-line bg-surface-2/50 px-2 font-mono text-[10.5px] text-subtle">
        <span className="text-fg tabular-nums">{tags.length}</span> selected
        <span className="ml-auto flex items-center gap-1">
          <Trash2 className="size-3" aria-hidden />
          backspace pops
        </span>
      </div>
    </EditorShell>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'editor-tiptap-toolbar',
    name: { zh: '富文本工具栏', en: 'Rich Text Toolbar' },
    description: {
      zh: 'TipTap 3 组合式扩展，工具栏用 useEditorState 订阅当前激活的标记',
      en: 'TipTap 3 composable extensions with a toolbar subscribing to active marks through useEditorState',
    },
    category: 'editor',
    tags: ['tiptap', 'toolbar', 'rich-text'],
    engines: ['css'],
    deps: [
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@tiptap/extension-underline',
      '@tiptap/extension-link',
      '@tiptap/extension-placeholder',
    ],
    demo: RichTextToolbar,
  },
  {
    id: 'editor-tiptap-bubble-menu',
    name: { zh: '选中浮动菜单', en: 'Selection Bubble Menu' },
    description: {
      zh: 'BubbleMenu 借助 floating-ui 把格式按钮钉在选区旁，折叠时自动隐藏',
      en: 'BubbleMenu anchors formatting actions to the selection with floating-ui and hides on collapse',
    },
    category: 'editor',
    tags: ['tiptap', 'bubble-menu', 'rich-text'],
    engines: ['css'],
    deps: [
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@tiptap/extension-underline',
      '@tiptap/extension-link',
      '@tiptap/extension-placeholder',
    ],
    demo: TiptapBubbleMenu,
  },
  {
    id: 'editor-tiptap-word-count',
    name: { zh: '字数统计', en: 'Word Count Footer' },
    description: {
      zh: '用 useEditorState 选择器从文档纯文本派生字数、字符数与阅读时长',
      en: 'A useEditorState selector derives word, character and reading-time metrics from the plain text',
    },
    category: 'editor',
    tags: ['tiptap', 'metrics', 'rich-text'],
    engines: ['css'],
    deps: [
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@tiptap/extension-underline',
      '@tiptap/extension-link',
      '@tiptap/extension-placeholder',
    ],
    demo: TiptapWordCount,
  },
  {
    id: 'editor-codemirror-javascript',
    name: { zh: '代码编辑器', en: 'Code Editor' },
    description: {
      zh: '在定高容器里创建 EditorView，用扩展数组装配 JavaScript 语言与主题',
      en: 'Builds an EditorView inside a fixed-height host, assembling JavaScript language and theme as extensions',
    },
    category: 'editor',
    tags: ['codemirror', 'code', 'syntax'],
    engines: ['css'],
    deps: [
      '@codemirror/view',
      '@codemirror/state',
      '@codemirror/lang-javascript',
      '@codemirror/theme-one-dark',
    ],
    demo: CodeMirrorPlayground,
  },
  {
    id: 'editor-codemirror-line-numbers',
    name: { zh: '行号与活动行', en: 'Line Numbers & Active Line' },
    description: {
      zh: '行号槽与活动行高亮扩展配合 updateListener，把光标位置回写到状态栏',
      en: 'Gutter and active-line extensions pair with an updateListener that mirrors the caret into a status bar',
    },
    category: 'editor',
    tags: ['codemirror', 'gutter', 'code'],
    engines: ['css'],
    deps: [
      '@codemirror/view',
      '@codemirror/state',
      '@codemirror/lang-javascript',
      '@codemirror/theme-one-dark',
    ],
    demo: CodeMirrorLineNumbers,
  },
  {
    id: 'editor-codemirror-readonly',
    name: { zh: '只读查看器', en: 'Read-only Viewer' },
    description: {
      zh: 'readOnly 状态面配合 editable 关闭，仍保留语法高亮，适合展示清单与配置',
      en: 'A read-only state facet with editing disabled keeps syntax highlighting for manifests and config',
    },
    category: 'editor',
    tags: ['codemirror', 'readonly', 'syntax'],
    engines: ['css'],
    deps: [
      '@codemirror/view',
      '@codemirror/state',
      '@codemirror/lang-javascript',
      '@codemirror/theme-one-dark',
    ],
    demo: CodeMirrorReadonly,
  },
  {
    id: 'editor-codemirror-diff',
    name: { zh: '双栏对比', en: 'Two-pane Diff' },
    description: {
      zh: '两个 EditorView 并排，StateField 计算行装饰标记差异并同步滚动位置',
      en: 'Two EditorViews side by side, with a StateField marking changed lines and synchronised scrolling',
    },
    category: 'editor',
    tags: ['codemirror', 'diff', 'code'],
    engines: ['css'],
    deps: [
      '@codemirror/view',
      '@codemirror/state',
      '@codemirror/lang-javascript',
      '@codemirror/theme-one-dark',
    ],
    demo: CodeMirrorDiff,
  },
  {
    id: 'editor-json-tree',
    name: { zh: 'JSON 树', en: 'JSON Tree Viewer' },
    description: {
      zh: '递归组件折叠对象与数组，键名、字符串、数值与字面量分别着色',
      en: 'A recursive component folds objects and arrays, tinting keys, strings, numbers and literals apart',
    },
    category: 'editor',
    tags: ['json', 'tree', 'collapsible'],
    engines: ['css'],
    deps: [],
    demo: JsonTree,
  },
  {
    id: 'editor-dnd-sortable',
    name: { zh: '拖拽排序列表', en: 'Sortable List' },
    description: {
      zh: 'SortableContext 配合 useSortable，位移交给 CSS.Translate 而非布局属性',
      en: 'A SortableContext with useSortable, translating through CSS.Translate instead of layout properties',
    },
    category: 'editor',
    tags: ['dnd-kit', 'sortable', 'reorder'],
    engines: ['css'],
    deps: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities', '@dnd-kit/modifiers'],
    demo: SortableList,
  },
  {
    id: 'editor-dnd-kanban',
    name: { zh: '看板跨列拖拽', en: 'Kanban Board' },
    description: {
      zh: '每列一个可放置区，dragOver 在列之间搬运卡片，dragEnd 负责同列重排',
      en: 'One droppable per column moves cards on dragOver while dragEnd reorders inside a column',
    },
    category: 'editor',
    tags: ['dnd-kit', 'kanban', 'nested'],
    engines: ['css'],
    deps: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities', '@dnd-kit/modifiers'],
    demo: KanbanBoard,
  },
  {
    id: 'editor-markdown-live-preview',
    name: { zh: 'Markdown 实时预览', en: 'Markdown Live Preview' },
    description: {
      zh: '一个极小的行级 Markdown 词法器把源码即时解析成标题、列表与行内标记',
      en: 'A tiny line-level Markdown lexer turns the source into headings, lists and inline marks as you type',
    },
    category: 'editor',
    tags: ['markdown', 'preview', 'lexer'],
    engines: ['css'],
    deps: [],
    demo: MarkdownPreview,
  },
  {
    id: 'editor-tag-input',
    name: { zh: '标签输入', en: 'Tag Input' },
    description: {
      zh: '回车或逗号提交，退格删除末位，重复标签自动合并成药丸',
      en: 'Enter or comma commits, backspace pops the last tag, and duplicates collapse into pills',
    },
    category: 'editor',
    tags: ['tags', 'input', 'keyboard'],
    engines: ['css'],
    deps: [],
    demo: TagInput,
  },
]

export default entries

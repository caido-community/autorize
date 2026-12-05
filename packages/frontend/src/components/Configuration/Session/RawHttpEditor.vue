<script setup lang="ts">
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  lineNumbers,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

const { modelValue, disabled } = defineProps<{
  modelValue: string;
  disabled: boolean;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const container = ref<HTMLElement>();
let view: EditorView | undefined;
let internalUpdate = false;

const theme = EditorView.theme({
  "&": {
    fontSize: "12px",
    border: "1px solid var(--color-line-subtle)",
    borderRadius: "6px",
    backgroundColor: "var(--color-surface-page)",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-content": {
    fontFamily: "'SF Mono', 'Fira Code', 'Consolas', monospace",
    padding: "8px 0",
    caretColor: "var(--color-fg-strong)",
    color: "var(--color-fg-strong)",
  },
  ".cm-line": {
    padding: "0 8px",
  },
  ".cm-gutters": {
    backgroundColor: "var(--color-surface-raised)",
    color: "var(--color-fg-muted)",
    border: "none",
    borderRadius: "6px 0 0 6px",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "var(--color-surface-hover)",
  },
  ".cm-activeLine": {
    backgroundColor:
      "color-mix(in srgb, var(--color-fg-strong) 3%, transparent)",
  },
  ".cm-cursor": {
    borderLeftColor: "var(--color-fg-strong)",
  },
  ".cm-selectionBackground": {
    backgroundColor:
      "color-mix(in srgb, var(--color-fill-info) 25%, transparent) !important",
  },
  ".cm-env-var": {
    backgroundColor:
      "color-mix(in srgb, var(--color-fill-neutral) 30%, transparent)",
    color: "var(--color-fg-default)",
    border:
      "1px solid color-mix(in srgb, var(--color-fill-neutral) 30%, transparent)",
    borderRadius: "3px",
    padding: "0 3px",
  },
});

const envVarMatcher = new MatchDecorator({
  regexp: /\{\{\s*[A-Za-z0-9_]+\s*\}\}/g,
  decoration: Decoration.mark({ class: "cm-env-var" }),
});

const envVarHighlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = envVarMatcher.createDeco(view);
    }

    update(update: ViewUpdate) {
      this.decorations = envVarMatcher.updateDeco(update, this.decorations);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

const buildExtensions = (editable: boolean) => [
  lineNumbers(),
  history(),
  keymap.of([...defaultKeymap, ...historyKeymap]),
  theme,
  envVarHighlighter,
  EditorView.lineWrapping,
  EditorView.editable.of(editable),
  EditorView.domEventHandlers({
    blur() {
      if (view === undefined) return;
      emit("update:modelValue", view.state.doc.toString());
    },
  }),
];

onMounted(() => {
  if (container.value === undefined) return;

  view = new EditorView({
    state: EditorState.create({
      doc: modelValue,
      extensions: buildExtensions(!disabled),
    }),
    parent: container.value,
  });
});

onBeforeUnmount(() => {
  view?.destroy();
  view = undefined;
});

watch(
  () => disabled,
  () => {
    if (view === undefined) return;
    const content = view.state.doc.toString();
    view.setState(
      EditorState.create({
        doc: content,
        extensions: buildExtensions(!disabled),
      }),
    );
  },
);

watch(
  () => modelValue,
  (newVal) => {
    if (view === undefined || internalUpdate) return;
    const current = view.state.doc.toString();
    if (current !== newVal) {
      internalUpdate = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: newVal },
      });
      internalUpdate = false;
    }
  },
);
</script>

<template>
  <div
    ref="container"
    class="min-h-45 max-h-75 overflow-auto [&_.cm-editor]:min-h-45"
  />
</template>

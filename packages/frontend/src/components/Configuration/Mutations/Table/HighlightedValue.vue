<script setup lang="ts">
import { computed } from "vue";

import { useSDK } from "@/plugins/sdk";

const { value } = defineProps<{
  value: string;
}>();

const sdk = useSDK();

type TextPart = { type: "text" | "env"; content: string };

const parts = computed<TextPart[]>(() => {
  const envVarPattern = /{{\s*([A-Za-z0-9_]+)\s*}}/g;
  const result: TextPart[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | undefined;

  while ((match = envVarPattern.exec(value) ?? undefined) !== undefined) {
    if (match.index > lastIndex) {
      result.push({
        type: "text",
        content: value.slice(lastIndex, match.index),
      });
    }

    result.push({
      type: "env",
      content: match[0],
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < value.length) {
    result.push({
      type: "text",
      content: value.slice(lastIndex),
    });
  }

  return result;
});

const handleEnvClick = () => {
  sdk.navigation.goTo("/environment");
};
</script>

<template>
  <span class="inline-flex items-center gap-1">
    <template v-for="(part, index) in parts" :key="index">
      <span v-if="part.type === 'text'">{{ part.content }}</span>
      <span
        v-else
        class="px-1.5 py-0.5 bg-fill-neutral/30 text-fg-default rounded text-caption font-mono border border-line-default hover:bg-fill-neutral/50 cursor-pointer transition-colors"
        @click="handleEnvClick"
      >
        {{ part.content }}
      </span>
    </template>
  </span>
</template>

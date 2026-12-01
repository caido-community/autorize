<script setup lang="ts">
import Card from "primevue/card";
</script>

<template>
  <Card
    class="h-full"
    :pt="{ body: { class: 'h-full' }, content: { class: 'h-full' } }"
  >
    <template #content>
      <div class="flex flex-col justify-center items-center h-full">
        <i
          class="fas fa-file-archive icon-message text-fg-muted mb-3 opacity-35"
        ></i>
        <span class="text-fg-muted">Response too large to display</span>
      </div>
    </template>
  </Card>
</template>

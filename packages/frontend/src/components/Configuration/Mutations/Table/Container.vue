<script setup lang="ts">
import Button from "primevue/button";
import Checkbox from "primevue/checkbox";
import Column from "primevue/column";
import DataTable from "primevue/datatable";
import InputText from "primevue/inputtext";
import type { MutationType } from "shared";
import { computed } from "vue";

import { MUTATION_TYPES } from "../constants";

import HighlightedValue from "./HighlightedValue.vue";
import { useMutationsTable } from "./useMutationsTable";

const { selectedType, requestTypes } = defineProps<{
  selectedType: MutationType;
  requestTypes: ReadonlyArray<{ label: string; value: string }>;
}>();

const {
  mutations,
  isPluginEnabled,
  toggleEdit,
  isEditing,
  handleFieldUpdate,
  handleValueUpdate,
  handleRegexUpdate,
  handleRemove,
  getMutationField,
  getMutationValue,
} = useMutationsTable();

const getMutationTypeLabel = (kind: string) => {
  const type = MUTATION_TYPES.find((t) => t.value === kind);
  return type?.label ?? kind;
};

const filteredMutations = computed(() => {
  return mutations.value.filter((m) => m.type === selectedType);
});
</script>

<template>
  <DataTable
    :value="filteredMutations"
    striped-rows
    class="h-full"
    :pt="{
      root: { class: 'border border-line-subtle rounded' },
      table: { class: 'w-full table-fixed' },
    }"
  >
    <Column field="kind" header="Type" class="w-3/20">
      <template #body="{ data }">
        {{ getMutationTypeLabel(data.kind) }}
      </template>
    </Column>
    <Column class="w-7/25">
      <template #header>
        <span
          v-tooltip.top="
            'Header/cookie name or match pattern (supports {{ VAR_NAME }} for Match and Replace)'
          "
        >
          Field
        </span>
      </template>
      <template #body="{ data, index }">
        <InputText
          v-if="isEditing(index)"
          :model-value="getMutationField(data)"
          autofocus
          fluid
          @blur="handleFieldUpdate(index, $event.target.value)"
          @keyup.enter="handleFieldUpdate(index, $event.target.value)"
        />
        <div
          v-else
          class="block text-ellipsis whitespace-nowrap overflow-hidden"
        >
          <HighlightedValue :value="getMutationField(data)" />
        </div>
      </template>
    </Column>
    <Column class="w-2/5">
      <template #header>
        <span
          v-tooltip.top="'Supports {{ VAR_NAME }} for environment variables'"
        >
          Value
        </span>
      </template>
      <template #body="{ data, index }">
        <InputText
          v-if="
            isEditing(index) &&
            data.kind !== 'HeaderRemove' &&
            data.kind !== 'CookieRemove'
          "
          :model-value="getMutationValue(data)"
          autofocus
          fluid
          @blur="handleValueUpdate(index, $event.target.value)"
          @keyup.enter="handleValueUpdate(index, $event.target.value)"
        />
        <div
          v-else
          class="block text-ellipsis whitespace-nowrap overflow-hidden"
        >
          <HighlightedValue :value="getMutationValue(data)" />
        </div>
      </template>
    </Column>
    <Column class="w-7/100">
      <template #header>
        <span v-tooltip.top="'Use regex for pattern matching'"> Regex </span>
      </template>
      <template #body="{ data, index }">
        <Checkbox
          v-if="data.kind === 'RawMatchAndReplace'"
          :model-value="data.regex"
          :disabled="isPluginEnabled"
          binary
          @update:model-value="handleRegexUpdate(index, $event)"
        />
      </template>
    </Column>
    <Column header="Actions" class="w-1/10">
      <template #body="{ index }">
        <Button
          :icon="isEditing(index) ? 'fas fa-check' : 'fas fa-pencil'"
          text
          :severity="isEditing(index) ? 'success' : 'info'"
          size="small"
          :disabled="isPluginEnabled"
          @click="toggleEdit(index)"
        />
        <Button
          icon="fas fa-trash"
          text
          severity="danger"
          size="small"
          :disabled="isPluginEnabled"
          @click="handleRemove(index)"
        />
      </template>
    </Column>
    <template #empty>
      <div class="text-center py-4 text-fg-muted">
        No mutations configured for
        {{
          requestTypes.find((t) => t.value === selectedType)?.label ??
          selectedType
        }}
        requests
      </div>
    </template>
  </DataTable>
</template>

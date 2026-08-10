<template>
  <div
    class="relative overflow-hidden rounded-2xl p-4 text-white"
    :class="gradient"
  >
    <div class="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
    <div class="relative">
      <p class="text-xs font-medium opacity-90">{{ label }}</p>
      <p class="mt-0.5 text-3xl font-extrabold tracking-tight">{{ value }}</p>
      <p v-if="meta" class="mt-2 flex items-center gap-1.5 text-xs opacity-90">
        <FeatherIcon v-if="icon" :name="icon" class="h-3.5 w-3.5" />
        {{ meta }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { FeatherIcon } from 'frappe-ui'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  meta: { type: String, default: '' },
  icon: { type: String, default: '' },
  theme: { type: String, default: 'indigo' },
})

const gradients = {
  indigo:
    'bg-gradient-to-br from-indigo-600 to-violet-600 shadow-lg shadow-indigo-600/30',
  violet:
    'bg-gradient-to-br from-violet-600 to-pink-600 shadow-lg shadow-violet-600/30',
  emerald:
    'bg-gradient-to-br from-emerald-600 to-teal-600 shadow-lg shadow-emerald-600/30',
}

const gradient = computed(() => gradients[props.theme] || gradients.indigo)
</script>
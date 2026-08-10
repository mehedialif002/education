<template>
  <span
    class="inline-flex flex-none items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
    :class="tone"
  >
    {{ label }}
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: { type: String, required: true },
  theme: { type: String, default: 'slate' },
})

const tones = {
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  slate: 'bg-slate-100 text-slate-600',
}

const tone = computed(() => tones[props.theme] || tones.slate)
</script>
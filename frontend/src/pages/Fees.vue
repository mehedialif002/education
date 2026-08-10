<template>
  <div v-if="rows.length" class="flex w-full max-w-2xl flex-col gap-3 px-4 py-4">
    <HeroStat
      theme="violet"
      icon="clock"
      label="Total outstanding"
      :value="currencySymbol + formatAmount(totalOutstanding)"
      :meta="outstandingMeta"
    />

    <div class="flex items-center justify-between">
      <h3 class="text-sm font-bold text-gray-900">Fee history</h3>
      <span class="text-xs font-semibold text-gray-400">
        {{ rows.length }} invoices
      </span>
    </div>

    <div
      class="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
    >
      <div
        v-for="row in rows"
        :key="row.id"
        class="flex items-center gap-3 border-b border-gray-100 px-3 py-3 last:border-b-0"
      >
        <span class="w-6 flex-none text-center text-xs font-bold text-gray-400">
          {{ monthNumber(row) }}
        </span>

        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-gray-900">
            {{ row.program }}
          </p>
          <p class="mt-0.5 text-xs text-gray-400">
            {{ currencySymbol }}{{ formatAmount(toAmount(row.amount)) }} · due
            {{ formatDate(row.due_date) }}
          </p>
        </div>

        <StatusChip :label="row.status" :theme="chipTheme(row.status)" />

        <button
          v-if="row.status === 'Paid'"
          class="flex-none rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          title="Download invoice"
          @click="openInvoicePDF(row)"
        >
          <FeatherIcon name="download" class="h-4 w-4" />
        </button>

        <button
          v-else
          class="flex-none rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/30"
          @click="openModal(row)"
        >
          Pay
        </button>
      </div>
    </div>

    <FeesPaymentDialog
      v-if="currentRow"
      :row="currentRow"
      :student="studentInfo"
      v-model="showPaymentDialog"
      @success="success()"
    />
  </div>

  <div v-else>
    <MissingData message="No Fees found" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { createResource, FeatherIcon } from 'frappe-ui'
import dayjs from 'dayjs'
import FeesPaymentDialog from '@/components/FeesPaymentDialog.vue'
import HeroStat from '@/components/HeroStat.vue'
import StatusChip from '@/components/StatusChip.vue'
import MissingData from '@/components/MissingData.vue'
import { studentStore } from '@/stores/student'
import { storeToRefs } from 'pinia'
import { createToast } from '@/utils'

const { studentInfo } = storeToRefs(studentStore())

const rows = ref([])
const currentRow = ref(null)
const showPaymentDialog = ref(false)

let printFormat = 'Standard'

const feesResource = createResource({
  url: 'education.education.api.get_student_invoices',
  makeParams() {
    return { student: studentInfo.value?.name }
  },
  onSuccess: (response) => {
    printFormat = response?.print_format
    const statusOrder = { Overdue: 0, Unpaid: 1, 'Partly Paid': 2, Paid: 3 }

    rows.value = (response?.invoices || [])
      .slice()
      .sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9))
  },
})

watch(
  () => studentInfo.value?.name,
  (student) => {
    if (student) feesResource.reload()
    else rows.value = []
  },
  { immediate: true }
)

/* ---------- amount helpers ---------- */
// The API may return amounts as numbers or as pre-formatted strings,
// so normalise before doing any arithmetic.
function toAmount(value) {
  if (typeof value === 'number') return value
  const parsed = parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isNaN(parsed) ? 0 : parsed
}

function formatAmount(value) {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })
}

const currencySymbol = computed(() => {
  const raw = String(rows.value[0]?.amount ?? '')
  const match = raw.match(/^[^\d\s.-]+/)
  return match ? match[0] + ' ' : ''
})

const unpaidRows = computed(() =>
  rows.value.filter((row) => row.status !== 'Paid')
)

const totalOutstanding = computed(() =>
  unpaidRows.value.reduce((sum, row) => sum + toAmount(row.amount), 0)
)

const outstandingMeta = computed(() => {
  const overdue = rows.value.filter((row) => row.status === 'Overdue').length
  const pending = unpaidRows.value.length

  if (!pending) return 'All dues cleared'
  return overdue
    ? `${pending} pending · ${overdue} overdue`
    : `${pending} pending`
})

/* ---------- display helpers ---------- */
function formatDate(value) {
  return value ? dayjs(value).format('D MMM YYYY') : '—'
}

function monthNumber(row) {
  return row.due_date ? dayjs(row.due_date).format('MM') : '··'
}

function chipTheme(status) {
  return (
    {
      Paid: 'emerald',
      Unpaid: 'amber',
      Overdue: 'rose',
      'Partly Paid': 'amber',
    }[status] || 'slate'
  )
}

/* ---------- actions ---------- */
function openInvoicePDF(row) {
  const url =
    `/api/method/frappe.utils.print_format.download_pdf` +
    `?doctype=${encodeURIComponent('Sales Invoice')}` +
    `&name=${encodeURIComponent(row.invoice)}` +
    `&format=${encodeURIComponent(printFormat)}`
  window.open(url, '_blank')
}

function openModal(row) {
  currentRow.value = row
  showPaymentDialog.value = true
}

function success() {
  feesResource.reload()
  createToast({
    title: 'Payment successful',
    icon: 'check',
    iconClasses: 'text-green-600',
  })
}
</script>
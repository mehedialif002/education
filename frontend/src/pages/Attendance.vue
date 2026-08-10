<template>
  <div class="py-4 flex flex-col">
    <div class="px-5 flex items-center gap-2">
      <h2 class="font-semibold text-2xl">{{ programName }}</h2>
      <Dropdown v-if="allStudentGroups?.length" :options="allStudentGroups">
        <template #default="{ open }">
          <Button :label="selectedGroup">
            <template #suffix>
              <FeatherIcon
                :name="open ? 'chevron-up' : 'chevron-down'"
                class="h-4 text-gray-600"
              />
            </template>
          </Button>
        </template>
      </Dropdown>
    </div>

    <div class="flex w-full max-w-2xl flex-col gap-3 px-5 pt-4">
      <HeroStat
        theme="emerald"
        icon="check-circle"
        label="Attendance rate"
        :value="stats.rate + '%'"
        :meta="stats.present + ' / ' + stats.total + ' classes attended'"
      />

      <h3 class="text-sm font-bold text-gray-900">Recent</h3>

      <div
        v-if="recentAttendance.length"
        class="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
      >
        <div
          v-for="entry in recentAttendance"
          :key="entry.date"
          class="flex items-center gap-3 border-b border-gray-100 px-3 py-3 last:border-b-0"
        >
          <div
            class="grid h-9 w-9 flex-none place-items-center rounded-xl"
            :class="tileTone(entry.status)"
          >
            <FeatherIcon :name="statusIcon(entry.status)" class="h-4 w-4" />
          </div>

          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-gray-900">
              {{ formatDate(entry.date) }}
            </p>
          </div>

          <StatusChip :label="entry.status" :theme="chipTheme(entry.status)" />
        </div>
      </div>

      <p v-else class="text-xs text-gray-400">No attendance recorded yet.</p>
    </div>

    <div class="h-full">
      <Calendar
        v-if="!attendanceResource.loading && attendanceResource.data"
        :events="attendanceResource.data"
      />
      <Calendar v-else :events="[]" />
    </div>

    <Dialog
      v-model="isAttendancePage"
      :options="{
        size: '2xl',
        title: 'Apply Leave',
        actions: [{ label: 'Save', variant: 'solid' }],
      }"
    >
      <template #body-content>
        <NewLeave :newLeave="newLeave" />
      </template>
      <template #actions>
        <div class="flex flex-row-reverse gap-2">
          <Button
            :disabled="
              !newLeave.from_date ||
              !newLeave.to_date ||
              !newLeave.total_days ||
              !newLeave.reason
            "
            variant="solid"
            label="Save"
            @click="applyLeave.submit()"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { leaveStore } from '@/stores/leave'
import { studentStore } from '@/stores/student'
import { Dialog, createResource, Dropdown, FeatherIcon } from 'frappe-ui'
import { storeToRefs } from 'pinia'
import NewLeave from '@/components/NewLeave.vue'
import Calendar from '@/components/Calendar.vue'
import HeroStat from '@/components/HeroStat.vue'
import StatusChip from '@/components/StatusChip.vue'
import { createToast } from '@/utils'

const { studentInfo, currentProgram, studentGroups } = storeToRefs(
  studentStore()
)
const programName = ref('')
const { isAttendancePage } = storeToRefs(leaveStore())

const selectedGroup = ref('Select Student Group')
const allStudentGroups = ref([])

const newLeave = reactive({
  student: '',
  student_name: '',
  from_date: '',
  to_date: '',
  reason: '',
  total_days: '',
})

watch(
  studentInfo,
  (info) => {
    newLeave.student = info?.name || ''
    newLeave.student_name = info?.student_name || ''
  },
  { immediate: true, deep: true }
)

const attendanceStatus = {
  Present: 'bg-green-100',
  Absent: 'bg-red-200',
  Leave: 'bg-orange-100',
}

function resetNewLeave() {
  newLeave.from_date = ''
  newLeave.to_date = ''
  newLeave.reason = ''
  newLeave.total_days = ''
}

const attendanceResource = createResource({
  url: 'education.education.api.get_student_attendance',
  makeParams() {
    return {
      student_group: selectedGroup.value,
      student: studentInfo.value?.name,
    }
  },
  transform: (attendance) => {
    attendance = attendance.filter(
      (row, index, self) => index === self.findIndex((t) => t.date === row.date)
    )

    return attendance.map((row) => ({
      name: row.name,
      title: row.status,
      background_color: attendanceStatus[row.status],
      date: row.date,
      status: row.status,
    }))
  },
  onError: (err) => {
    console.warn('Error', err)
  },
})

/* ---------- summary for the hero card ---------- */
const stats = computed(() => {
  const rows = attendanceResource.data || []
  const total = rows.length
  const present = rows.filter((row) => row.status === 'Present').length

  return {
    total,
    present,
    rate: total ? Math.round((present / total) * 100) : 0,
  }
})

const recentAttendance = computed(() =>
  (attendanceResource.data || [])
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5)
)

function formatDate(value) {
  return dayjs(value).format('D MMM, dddd')
}

function chipTheme(status) {
  return (
    { Present: 'emerald', Absent: 'rose', Leave: 'amber' }[status] || 'slate'
  )
}

function tileTone(status) {
  return (
    {
      Present: 'bg-emerald-50 text-emerald-600',
      Absent: 'bg-rose-50 text-rose-600',
      Leave: 'bg-amber-50 text-amber-600',
    }[status] || 'bg-slate-100 text-slate-600'
  )
}

function statusIcon(status) {
  return { Present: 'check', Absent: 'x', Leave: 'clock' }[status] || 'circle'
}

const applyLeave = createResource({
  url: 'education.education.api.apply_leave',
  makeParams() {
    return {
      leave_data: newLeave,
      program_name: currentProgram.value?.program,
    }
  },
  onSuccess: () => {
    isAttendancePage.value = false
    attendanceResource.reload()
    createToast({
      title: 'Leave applied successfully',
      icon: 'check',
      iconClasses: 'text-green-600',
    })
    resetNewLeave()
  },
  onError: (err) => {
    createToast({
      title: err.messages?.[0] ?? 'Error Occured',
      icon: 'x',
      iconClasses: 'text-red-600',
    })
  },
})

function setStudentGroup() {
  const groups = (studentGroups.value || []).map((group) => ({
    label: group.label,
    onClick: () => {
      if (group.label === selectedGroup.value) return
      selectedGroup.value = group.label
      attendanceResource.reload()
    },
  }))

  allStudentGroups.value = groups
  selectedGroup.value = groups[0]?.label || 'Select Student Group'

  if (groups.length && studentInfo.value?.name) {
    attendanceResource.reload()
  }
}

watch(
  [currentProgram, studentGroups, studentInfo],
  () => {
    programName.value = currentProgram.value?.program || ''
    if (currentProgram.value?.program && studentGroups.value?.length) {
      setStudentGroup()
    } else {
      allStudentGroups.value = []
      selectedGroup.value = 'Select Student Group'
    }
  },
  { deep: true, immediate: true }
)
</script>
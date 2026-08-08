// Copyright (c) 2024, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.listview_settings['Student Attendance'] = {
  add_fields: ['status', 'date'],

  get_indicator: function (doc) {
    const colors = {
      Present: 'green',
      Absent: 'red',
      'Half Day': 'orange',
    }
    return [__(doc.status), colors[doc.status] || 'gray', 'status,=,' + doc.status]
  },

  onload: function (listview) {
    listview.page.add_inner_button(__('This Month'), function () {
      const start = moment().startOf('month').format('YYYY-MM-DD')
      const end = moment().endOf('month').format('YYYY-MM-DD')

      listview.filter_area.add([
        ['Student Attendance', 'date', '>=', start],
        ['Student Attendance', 'date', '<=', end],
      ])
    })
  },
}
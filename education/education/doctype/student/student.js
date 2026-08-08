// Copyright (c) 2016, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.ui.form.on('Student', {
  refresh: function (frm) {
    frm.set_query('user', function (doc) {
      return {
        filters: {
          ignore_user_type: 1,
        },
      }
    })

    if (!frm.is_new()) {
      frm.add_custom_button(__('Accounting Ledger'), function () {
        frappe.set_route('query-report', 'General Ledger', {
          party_type: 'Customer',
          party: frm.doc.customer,
        })
      })

      frm.add_custom_button(
        __('Guardian Contacts'),
        function () {
          show_guardian_contacts(frm)
        },
        __('View')
      )

      show_age_indicator(frm)
    }

    frappe.db
      .get_single_value('Education Settings', 'user_creation_skip')
      .then((r) => {
        if (cint(r) !== 1) {
          frm.set_df_property('student_email_id', 'reqd', 1)
        }
      })
  },
})

frappe.ui.form.on('Student Guardian', {
  guardians_add: function (frm) {
    frm.fields_dict['guardians'].grid.get_field('guardian').get_query =
      function (doc) {
        let guardian_list = []
        if (!doc.__islocal) guardian_list.push(doc.guardian)
        $.each(doc.guardians, function (idx, val) {
          if (val.guardian) guardian_list.push(val.guardian)
        })
        return { filters: [['Guardian', 'name', 'not in', guardian_list]] }
      }
  },
})
function show_age_indicator(frm) {
  if (!frm.doc.date_of_birth) return

  const age = moment().diff(frm.doc.date_of_birth, 'years')
  const color = age < 18 ? 'orange' : 'green'
  const note = age < 18 ? __('Minor - guardian consent required') : __('Adult')

  frm.dashboard.set_headline_alert(
    __('Age: {0} years', [age]) + ' &mdash; ' + note,
    color
  )
}

function show_guardian_contacts(frm) {
  const rows = frm.doc.guardians || []

  if (!rows.length) {
    frappe.msgprint(__('No guardian is linked to this student yet.'))
    return
  }

  const body = rows
    .map(function (row) {
      const name = frappe.utils.escape_html(row.guardian_name || row.guardian)
      const relation = frappe.utils.escape_html(row.relation || '-')
      return '<tr><td>' + name + '</td><td>' + relation + '</td></tr>'
    })
    .join('')

  frappe.msgprint({
    title: __('Guardian Contacts'),
    message:
      '<table class="table table-bordered"><thead><tr><th>' +
      __('Name') +
      '</th><th>' +
      __('Relation') +
      '</th></tr></thead><tbody>' +
      body +
      '</tbody></table>',
  })
}
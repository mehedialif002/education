// Copyright (c) 2017, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.provide('erpnext.accounts.dimensions')

frappe.ui.form.on('Fees', {
  company: function (frm) {
    erpnext.accounts.dimensions.update_dimension(frm, frm.doctype)
  },
  onload: function (frm) {
    frm.set_query('academic_term', function () {
      return {
        filters: {
          academic_year: frm.doc.academic_year,
        },
      }
    })
    frm.set_query('fee_structure', function () {
      return {
        filters: {
          academic_year: frm.doc.academic_year,
          program: frm.doc.program,
          docstatus: 1,
        },
      }
    })
    frm.set_query('program_enrollment', function () {
      return {
        filters: {
          student: frm.doc.student,
          academic_year: frm.doc.academic_year,
          docstatus: 1,
        },
      }
    })
    frm.set_query('receivable_account', function (doc) {
      return {
        filters: {
          account_type: 'Receivable',
          is_group: 0,
          company: doc.company,
        },
      }
    })
    frm.set_query('income_account', function (doc) {
      return {
        filters: {
          account_type: 'Income Account',
          is_group: 0,
          company: doc.company,
        },
      }
    })
    if (!frm.doc.posting_date) {
      frm.doc.posting_date = frappe.datetime.get_today()
    }
    erpnext.accounts.dimensions.setup_dimension_filters(frm, frm.doctype)
  },

  refresh: function (frm) {
    show_fee_headline(frm)
    add_fee_summary_button(frm)
    if (frm.doc.docstatus == 0 && frm.doc.set_posting_time) {
      frm.set_df_property('posting_date', 'read_only', 0)
      frm.set_df_property('posting_time', 'read_only', 0)
    } else {
      frm.set_df_property('posting_date', 'read_only', 1)
      frm.set_df_property('posting_time', 'read_only', 1)
    }
    if (frm.doc.docstatus > 0) {
      frm.add_custom_button(
        __('Accounting Ledger'),
        function () {
          frappe.route_options = {
            voucher_no: frm.doc.name,
            from_date: frm.doc.posting_date,
            to_date: moment(frm.doc.modified).format('YYYY-MM-DD'),
            company: frm.doc.company,
            group_by: '',
            show_cancelled_entries: frm.doc.docstatus === 2,
          }
          frappe.set_route('query-report', 'General Ledger')
        },
        __('View')
      )
      frm.add_custom_button(
        __('Payments'),
        function () {
          frappe.set_route('List', 'Payment Entry', {
            'Payment Entry Reference.reference_name': frm.doc.name,
          })
        },
        __('View')
      )
    }
    if (frm.doc.docstatus === 1 && frm.doc.outstanding_amount > 0) {
      frm.add_custom_button(
        __('Payment Request'),
        function () {
          frm.events.make_payment_request(frm)
        },
        __('Create')
      )
      frm.page.set_inner_btn_group_as_primary(__('Create'))
    }
    if (frm.doc.docstatus === 1 && frm.doc.outstanding_amount != 0) {
      frm.add_custom_button(
        __('Payment'),
        function () {
          frm.events.make_payment_entry(frm)
        },
        __('Create')
      )
      frm.page.set_inner_btn_group_as_primary(__('Create'))
    }
  },

  student: function (frm) {
    if (frm.doc.student) {
      frm.set_value('program_enrollment', '')
      frm.set_value('program', '')
      frm.set_value('fee_structure', '')
    }
  },

  make_payment_request: function (frm) {
    if (!frm.doc.contact_email) {
      frappe.msgprint(
        __(
          'Please set the Email ID for the Student to send the Payment Request'
        )
      )
    } else {
      frappe.call({
        method:
          'erpnext.accounts.doctype.payment_request.payment_request.make_payment_request',
        args: {
          dt: frm.doc.doctype,
          dn: frm.doc.name,
          party_type: 'Student',
          party: frm.doc.student,
          recipient_id: frm.doc.contact_email,
          party_name: frm.doc.student_name,
        },
        callback: function (r) {
          if (!r.exc) {
            var doc = frappe.model.sync(r.message)
            frappe.set_route('Form', doc[0].doctype, doc[0].name)
          }
        },
      })
    }
  },

  make_payment_entry: function (frm) {
    return frappe.call({
      method:
        'erpnext.accounts.doctype.payment_entry.payment_entry.get_payment_entry',
      args: {
        dt: frm.doc.doctype,
        dn: frm.doc.name,
        party_type: 'Student',
        payment_type: 'Receive',
      },
      callback: function (r) {
        var doc = frappe.model.sync(r.message)
        frappe.set_route('Form', doc[0].doctype, doc[0].name)
      },
    })
  },

  set_posting_time: function (frm) {
    frm.refresh()
  },

  academic_term: function () {
    frappe.ui.form.trigger('Fees', 'program')
  },

  fee_structure: function (frm) {
    frm.set_value('components', '')
    if (frm.doc.fee_structure) {
      frappe.call({
        method: 'education.education.api.get_fee_components',
        args: {
          fee_structure: frm.doc.fee_structure,
        },
        callback: function (r) {
          if (r.message) {
            $.each(r.message, function (i, d) {
              var row = frappe.model.add_child(
                frm.doc,
                'Fee Component',
                'components'
              )
              row.fees_category = d.fees_category
              row.description = d.description
              row.amount = d.amount
            })
          }
          refresh_field('components')
          frm.trigger('calculate_total_amount')
        },
      })
    }
  },

  calculate_total_amount: function (frm) {
    var grand_total = 0
    for (var i = 0; i < frm.doc.components.length; i++) {
      grand_total += frm.doc.components[i].amount
    }
    frm.set_value('grand_total', grand_total)
  },
})

frappe.ui.form.on('Fee Component', {
  amount: function (frm) {
    frm.trigger('calculate_total_amount')
  },
})
function show_fee_headline(frm) {
  if (frm.doc.docstatus !== 1) return

  const outstanding = flt(frm.doc.outstanding_amount)
  const amount = format_currency(outstanding, frm.doc.currency)

  if (outstanding <= 0) {
    frm.dashboard.set_headline_alert(__('Fully paid'), 'green')
    return
  }

  const due = frm.doc.due_date
  const is_overdue = due && due < frappe.datetime.get_today()

  frm.dashboard.set_headline_alert(
    is_overdue
      ? __('Overdue since {0} &mdash; {1} outstanding', [
          frappe.datetime.str_to_user(due),
          amount,
        ])
      : __('Due on {0} &mdash; {1} outstanding', [
          frappe.datetime.str_to_user(due),
          amount,
        ]),
    is_overdue ? 'red' : 'orange'
  )
}

function add_fee_summary_button(frm) {
  if (!frm.doc.student) return

  frm.add_custom_button(
    __('Fee Summary'),
    function () {
      frappe.call({
        method: 'education.education.doctype.fees.fees.get_student_fee_summary',
        args: { student: frm.doc.student },
        freeze: true,
        freeze_message: __('Fetching fee summary...'),
        callback: function (r) {
          if (!r.message) return
          render_fee_summary(frm, r.message)
        },
      })
    },
    __('View')
  )
}

function render_fee_summary(frm, summary) {
  const currency = frm.doc.currency
  const rows = [
    [__('Submitted Fees'), summary.fee_count],
    [__('Total Billed'), format_currency(summary.total_billed, currency)],
    [
      __('Total Outstanding'),
      format_currency(summary.total_outstanding, currency),
    ],
    [__('Overdue Fees'), summary.overdue_count],
  ]

  const body = rows
    .map(function (row) {
      return (
        '<tr><td>' + row[0] + '</td><td class="text-right">' + row[1] + '</td></tr>'
      )
    })
    .join('')

  frappe.msgprint({
    title: __('Fee Summary for {0}', [frm.doc.student_name || frm.doc.student]),
    message: '<table class="table table-bordered"><tbody>' + body + '</tbody></table>',
  })
}
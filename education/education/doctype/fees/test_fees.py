# Copyright (c) 2015, Frappe Technologies and Contributors
# See license.txt


from frappe.tests.utils import FrappeTestCase
from frappe.utils import add_days, nowdate

from education.education.doctype.fees.fees import summarise_fee_rows


class TestFees(FrappeTestCase):
	def test_empty_rows_give_zero_summary(self):
		summary = summarise_fee_rows([])

		self.assertEqual(summary["fee_count"], 0)
		self.assertEqual(summary["total_billed"], 0)
		self.assertEqual(summary["total_outstanding"], 0)
		self.assertEqual(summary["overdue_count"], 0)

	def test_totals_are_added_up(self):
		rows = [
			{"grand_total": 1000, "outstanding_amount": 400, "due_date": nowdate()},
			{"grand_total": 2500, "outstanding_amount": 0, "due_date": nowdate()},
		]

		summary = summarise_fee_rows(rows)

		self.assertEqual(summary["fee_count"], 2)
		self.assertEqual(summary["total_billed"], 3500)
		self.assertEqual(summary["total_outstanding"], 400)

	def test_past_due_date_with_balance_counts_as_overdue(self):
		rows = [
			{
				"grand_total": 1000,
				"outstanding_amount": 1000,
				"due_date": add_days(nowdate(), -10),
			}
		]

		summary = summarise_fee_rows(rows, as_on=nowdate())

		self.assertEqual(summary["overdue_count"], 1)

	def test_settled_fee_is_never_overdue(self):
		rows = [
			{
				"grand_total": 1000,
				"outstanding_amount": 0,
				"due_date": add_days(nowdate(), -10),
			}
		]

		summary = summarise_fee_rows(rows, as_on=nowdate())

		self.assertEqual(summary["overdue_count"], 0)

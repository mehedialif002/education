# Copyright (c) 2015, Frappe Technologies and Contributors
# See license.txt

import frappe
from frappe.tests.utils import FrappeTestCase

# Status values that the list view colours in
# education/education/doctype/student_attendance/student_attendance_list.js
# If this list and the JS colour map drift apart, rows lose their indicator.
INDICATOR_STATUSES = ["Present", "Absent", "Leave"]


class TestStudentAttendance(FrappeTestCase):
	def test_status_options_match_list_view_colours(self):
		meta = frappe.get_meta("Student Attendance")
		options = meta.get_field("status").options.split("\n")

		self.assertEqual(sorted(options), sorted(INDICATOR_STATUSES))

	def test_status_is_mandatory(self):
		meta = frappe.get_meta("Student Attendance")
		self.assertTrue(meta.get_field("status").reqd)

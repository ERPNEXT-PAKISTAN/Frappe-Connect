# Server Script: Stamp invoice WhatsApp mobile
# Type: DocType Event
# Reference: Sales Invoice
# Event: Before Submit
# Disabled: 0
#
# Copies a WhatsApp number onto Sales Invoice.contact_mobile so the
# on_submit webhook can send it to n8n. Lookup order:
# 1) invoice contact_mobile
# 2) Customer.mobile_no
# 3) Contact linked as contact_person
# 4) any Contact linked to the Customer
# Credit notes (is_return) are skipped.

if not doc.is_return:
    phone = doc.contact_mobile
    if not phone:
        phone = frappe.db.get_value("Customer", doc.customer, "mobile_no")
    if not phone and doc.contact_person:
        phone = frappe.db.get_value("Contact", doc.contact_person, "mobile_no") or frappe.db.get_value(
            "Contact", doc.contact_person, "phone"
        )
    if not phone:
        links = frappe.get_all(
            "Dynamic Link",
            filters={"link_doctype": "Customer", "link_name": doc.customer, "parenttype": "Contact"},
            fields=["parent"],
        )
        for link in links:
            phone = frappe.db.get_value("Contact", link.parent, "mobile_no") or frappe.db.get_value(
                "Contact", link.parent, "phone"
            )
            if phone:
                if not doc.contact_person:
                    doc.contact_person = link.parent
                break
    if phone:
        doc.contact_mobile = phone

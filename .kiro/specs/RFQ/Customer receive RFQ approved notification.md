# Requirement: Customer Receive RFQ Approved Notification

## Summary
B2B customers receive an email notification when a seller approves and sends their RFQ from the admin console. The notification includes a clear message, the RFQ number, and a direct link to review the approved quote.

### Actor
B2B Customer

### Capability
- Receive email notification when RFQ is approved by seller
- Access approved quote details directly from the email

## Scenarios

### Receive Approval Notification
**Description:** Customer receives an email notification when their RFQ is approved and sent by the seller.

**Flow:**
1. Seller reviews and approves an RFQ in the admin console
2. Seller clicks 'Approve and Send to Customer'
3. System triggers an email notification to the customer
4. Email includes:
   - Subject indicating RFQ approval
   - Message stating the RFQ has been approved
   - RFQ number (e.g., %number%)
   - 'Review Quote' button linking to the quote detail page
5. Customer receives the email and clicks the link to review the approved quote
6. UI matches the Figma https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=4064-69794&t=lNqbb3ex8Y4OJSeV-0

**Business Rules:**
- Email is sent only when seller uses 'Approve and Send to Customer' action
- Email must include RFQ number and a direct link to the quote detail page
- Email content and branding must match company standards
- Notification is sent to the email address associated with the RFQ
- No notification is sent for other status changes (e.g., draft, negotiation requested)

## Integration Needs
- Email notification system integrated with RFQ approval workflow
- Dynamic insertion of RFQ number and quote link in email template
- Admin console triggers for 'Approve and Send to Customer' action

## Associations
- **Type:** REQUIRES
  - **Requirement:** Seller Approve & Cancel RFQ in Admin Console
  - **Description:** Notification is triggered by seller approval action

- **Type:** REQUIRES
  - **Requirement:** Customer View RFQ Detail
  - **Description:** Email links to the RFQ detail page for customer review

- **Type:** RECOMMENDED_WITH
  - **Requirement:** Email Template Management
  - **Description:** Email content and branding are managed centrally 
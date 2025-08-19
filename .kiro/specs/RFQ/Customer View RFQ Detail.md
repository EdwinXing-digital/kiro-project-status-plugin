# Requirement: Customer RFQ Detail View

## Summary
B2B customers can view detailed information of their submitted RFQs, including product specifications, pricing, and current status, while being able to cancel requests when needed.

### Actor
B2B Customer

### Capability
- View detailed RFQ information including products and pricing
- Track RFQ status and progress
- Cancel submitted RFQs when permitted
- Access RFQ history and updates
- View submitted RFQ details including customer information and product list
- Print RFQ request
- Expire RFQ request
- Resubmit RFQ request

## Scenarios

### Access RFQ Detail Page
**Description:** User views the submitted RFQ details with all information displayed.

**Flow:**
1. User accesses the RFQ detail page
2. System displays RFQ information including status and creation date
3. System shows customer information and contact details
4. System presents product list with quantities and prices
5. System displays RFQ summary information

**Business Rules:**
- All fields should be displayed in read-only format
- Prices should be displayed with appropriate currency formatting
- Dates should be displayed in user's timezone
- Product table should show all items added during RFQ creation
- UI should exactly match the design in Figma Link https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=7675-95911&t=Lo6nitWhe0DK91KT-0

- Form & fields definition refers to /Request%20Quote/Quote/RFQ%20Detail%20Form.md

### Print RFQ Request
**Description:** User generates a printable version of the RFQ request.

**Flow:**
1. User clicks 'Print RFQ' button
2. System generates a printable version of the RFQ
3. System opens print preview dialog

**Business Rules:**
- Print button should be available for all the status of RFQ 
- Print layout should be properly formatted for paper output
- Print UI should match the design in Figma Link https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=7680-99260&t=VEXLfExgPUB1Eaum-0


### Cancel RFQ 
**Description:** User cancels a submitted RFQ with a reason.

**Flow:**
1. User clicks 'Cancel' button
2. System displays cancel modal 
3. User enters cancellation reason
4. User clicks 'Confirm' to proceed or 'Cancel'/'×' to abort
5. If confirmed, system updates RFQ status to 'Cancelled'

**Business Rules:**
- Only submitted RFQs can be cancelled
- Cancellation reason is required
- Reason text has maximum length of 500 characters
- Error message "Max 500 characters" should be displayed if reason is empty or exceed 500 characters
- System should maintain cancellation history with reason
- Cancelled RFQs cannot be modified
- Modal can be closed by clicking Cancel button, × button, or clicking outside the modal
- Confirm button should be disabled if no reason is provided
- UI matches figma https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=7120-89332&t=lNqbb3ex8Y4OJSeV-0


### Resubmit RFQ
**Description:** User resubmits an RFQ that is in status of Cancelled, Declined, or Expired.

**Flow:**
1. User accesses the RFQ detail page
2. System displays 'Resubmit' button when RFQ status is Cancelled, Declined, or Expired
3. User clicks 'Resubmit' button
4. System redirects user to Request for Quote page with all information from the current RFQ
5. User completes new RFQ creation process

**Business Rules:**
- Resubmit option is only available for RFQs with status Cancelled, Declined, or Expired
- New RFQ should inherit all product information and quantities from the original RFQ
- User should be able to modify RFQ details before submitting
- System should generate a new RFQ ID for the resubmitted request
- Original RFQ remains unchanged with its current status

### Auto Expire RFQ
**Description:** System automatically updates RFQ status to Expired when it exceeds the valid date.

**Flow:**
1. System checks RFQ valid until date
2. When current date exceeds valid until date
3. System updates RFQ status to 'Expired' from submitted
4. System maintains the RFQ details in read-only mode

**Business Rules:**
- Expired RFQs cannot be modified
- All RFQ information remains viewable after expiration
- Expired RFQs can only be resubmitted as new RFQs

## Integration Needs
- Display RFQ details from backend database
- Enable print functionality
- Update RFQ status in real-time

## Associations
- **Type:** REQUIRES
  - **Requirement:** Request for Quote
  - **Description:** Business Requirement for RFQ Request from a B2B Customer's Perspective

- **Type:** RECOMMENDED_WITH
  - **Requirement:** RFQ History Management
  - **Description:** RFQ details should be integrated with RFQ history tracking
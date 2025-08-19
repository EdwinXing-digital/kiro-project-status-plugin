# Requirement: Customer Resubmit RFQ

## Summary
B2B customers can resubmit RFQs that are in final statuses (Ordered, Cancelled, Declined, Expired) by copying all existing information into a new RFQ creation form, allowing them to modify details and resubmit for a new quote.

### Actor
B2B Customer

### Capability
- View resubmit option for RFQs in final statuses
- Copy existing RFQ information to new RFQ creation form
- Modify copied information before resubmitting
- Create new RFQ based on previous request

## Scenarios

### View Resubmit Option
**Description:** Customer views RFQ detail page and sees resubmit button for final status RFQs.

**Flow:**
1. Customer accesses RFQ detail page
2. System checks RFQ status
3. If RFQ status is Ordered, Cancelled, Declined, or Expired, system displays 'Resubmit' button
4. Customer can see the resubmit option at the bottom of the RFQ detail page
5. UI matches Figma https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=7679-97158&t=lNqbb3ex8Y4OJSeV-0

**Business Rules:**
- Resubmit button is only visible for RFQs with final statuses: Ordered, Cancelled, Declined, Expired
- Button should be prominently displayed at the bottom of the RFQ detail page

### Resubmit RFQ
**Description:** Customer clicks resubmit button and navigates to RFQ creation page with pre-filled information.

**Flow:**
1. Customer clicks 'Resubmit' button on final status RFQ
2. System navigates to RFQ creation page
3. System pre-fills form with copied information from original RFQ:
   - Customer information (First Name, Last Name, Email, Phone, Company Account)
   - Notes from original RFQ
   - PO Number from original RFQ
   - All products with quantities and target prices
4. System leaves Valid Until date field empty
5. Customer can modify any pre-filled information
6. Customer enters new Valid Until date
7. Customer can add, remove, or modify products
8. Customer submits new RFQ

**Business Rules:**
- All original RFQ information is copied except Valid Until date
- Valid Until field must be empty to force customer to set new date
- Customer can modify any pre-filled information before submission
- New RFQ is created as a separate entity, not modifying the original
- Original RFQ remains unchanged with its final status
- New RFQ starts with 'Submitted' status after submission
- Form validation follows same rules as new RFQ creation

### Modify Copied Information
**Description:** Customer modifies pre-filled information before resubmitting.

**Flow:**
1. Customer accesses pre-filled RFQ creation form
2. Customer can modify any field:
   - Update notes
   - Change PO number
   - Set new Valid Until date (required)
   - Modify product quantities
   - Adjust target prices
   - Add new products
   - Remove existing products
3. Customer validates all information
4. Customer submits modified RFQ

**Business Rules:**
- All fields remain editable following standard RFQ creation rules
- Valid Until date is required and must be a future date
- Product list can be completely modified
- At least one product must remain for successful submission
- Standard validation rules apply to all modified fields

### Cancel Resubmission
**Description:** Customer cancels the resubmission process and returns to original RFQ detail.

**Flow:**
1. Customer is on pre-filled RFQ creation form
2. Customer clicks 'Back' or 'Cancel' button
3. System displays confirmation if changes were made
4. Customer confirms cancellation
5. System returns to original RFQ detail page
6. No new RFQ is created

**Business Rules:**
- Cancellation returns to original RFQ detail page
- No new RFQ record is created when cancelled
- Confirmation required if customer made changes to pre-filled data
- Original RFQ status and information remain unchanged

## Integration Needs
- RFQ status checking to determine resubmit eligibility
- Data copying functionality from original RFQ to creation form
- Form pre-population with validation
- Navigation between RFQ detail and creation pages
- Standard RFQ creation process integration

## Associations
- **Type:** REQUIRES
  - **Requirement:** Customer Create RFQ
  - **Description:** Resubmit functionality uses the same RFQ creation process

- **Type:** REQUIRES
  - **Requirement:** RFQ Status Management
  - **Description:** Resubmit availability depends on RFQ status checking

- **Type:** REQUIRES
  - **Requirement:** Create RFQ Form
  - **Description:** Resubmit uses the same form structure and validation rules

- **Type:** RECOMMENDED_WITH
  - **Requirement:** Customer View RFQ Detail
  - **Description:** Resubmit button is displayed on RFQ detail page

- **Type:** RECOMMENDED_WITH
  - **Requirement:** RFQ Management Workflow
  - **Description:** Resubmitted RFQs follow the same workflow as new RFQs
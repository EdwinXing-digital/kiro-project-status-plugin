# Requirement: Seller Manage RFQ Detail in Admin Console

## Summary
B2B sellers can view, edit, and manage submitted RFQs in the admin console, including modifying customer information, product details, target prices, notes, valid until dates, and declining requests. Changes are reflected in both admin console and customer view.

### Actor
B2B Seller

### Capability
- View submitted RFQ details including customer information and product list
- Edit submitted RFQ by modifying customer user, products, prices, and other details
- Update RFQ notes and valid until date
- Add or remove products from existing RFQ
- Save changes to update RFQ in both admin console and customer view
- Decline RFQ requests
- Track RFQ status changes

## Scenarios

### Access RFQ Detail Page
**Description:** Seller views the submitted RFQ details with all information displayed in read-only mode initially.

**Flow:**
1. Seller accesses the RFQ detail page from RFQ list
2. System displays RFQ information including status, creation date, and customer details
3. System shows customer information (First Name, Last Name, Email, Phone, Company Account)
4. System presents product list with quantities, target prices, and listed prices
5. System displays RFQ summary information with item count and subtotal
6. System shows available action buttons: Edit, Create Quote, Decline

**Business Rules:**
- Initial view displays all fields in read-only format
- UI mathches the figma https://www.figma.com/design/A5mPbYh8mUVNWo6w0q7jhu/Backoffice?node-id=414-6716&t=NaqtnGOtR0sQ7P4F-0
- Prices should be displayed with appropriate currency formatting
- Dates should be displayed in seller's timezone
- Product table shows all items with customer product numbers, SKUs, and descriptions
- Summary section calculates total items and subtotal
- Action buttons are available based on RFQ status

### Edit RFQ
**Description:** Seller switches RFQ from view mode to edit mode to modify RFQ details.

**Flow:**
1. Seller clicks 'Edit' button on RFQ detail page
2. System switches to edit mode with form fields enabled
3. System displays customer user dropdown for selection
4. System enables editing of notes, PO number, and valid until date
5. System allows product table modifications
6. System shows 'Save' and 'Cancel' buttons

**Business Rules:**
- Only submitted RFQs can be edited
- Edit mode transforms the view into an editable form similar to create RFQ
- All fields become editable except RFQ number and creation date
- Customer user dropdown becomes active for reassignment

### Update Customer Information
**Description:** Seller modifies the customer user associated with the RFQ.

**Flow:**
1. Seller enters edit mode
2. Seller clicks on customer user dropdown
3. Seller searches and selects different customer user
4. System updates customer information display
5. Seller saves changes

**Business Rules:**
- Customer user can be changed to any valid customer user
- Changing customer user updates associated company account information
- Customer user selection is required and cannot be empty

### Update RFQ Information
**Description:** Seller modifies RFQ notes, PO number, and valid until date.

**Flow:**
1. Seller enters edit mode
2. Seller updates notes in text area
3. Seller modifies PO number if needed
4. Seller changes valid until date using date picker
5. Seller saves changes

**Business Rules:**
- Notes can be updated or cleared
- PO number remains editable
- Valid until date must be a future date
- Changes are saved along with other RFQ modifications

### Manage RFQ Products
**Description:** Seller adds, removes, or modifies products in the existing RFQ.

**Flow:**
1. Seller enters edit mode
2. Seller can modify existing product entries:
   - Update quantities
   - Adjust target prices
   - Change UOM if applicable
3. Seller can remove products using remove icons
4. Seller can add new products using 'Add more products' button
5. Seller can clear all products using 'Clean all' button
6. Seller saves changes

**Business Rules:**
- Existing products can be modified or removed
- New products can be added to the RFQ
- Target prices can be adjusted up or down
- Listed prices remain read-only for reference
- At least one product must remain in the RFQ
- 'Clean all' removes all products and resets table to default state
- Product modifications follow same rules as create RFQ

### Save RFQ Changes
**Description:** Seller saves all modifications made to the RFQ.

**Flow:**
1. Seller completes all desired modifications
2. Seller clicks 'Save' button
3. System validates all required fields
4. System updates RFQ record in database
5. System refreshes RFQ detail view with updated information
6. System updates customer view with modified RFQ details

**Business Rules:**
- All required fields must be completed before saving
- System validates data integrity and business rules
- Changes are reflected immediately in both admin console and customer view
- RFQ status remains 'Submitted' after editing
- Success message displayed upon successful save
- Error messages shown for validation failures

### Cancel RFQ Editing
**Description:** Seller cancels editing process and returns to view mode.

**Flow:**
1. Seller clicks 'Cancel' button during editing
2. System discards all unsaved changes
3. System returns to read-only RFQ detail view
4. No changes are saved to the RFQ

**Business Rules:**
- 'Cancel' discards all modifications made during edit session
- System reverts to original RFQ data
- No confirmation required for cancel action

### Decline RFQ
**Description:** Seller declines a submitted RFQ.

**Flow:**
1. Seller clicks 'Decline' button
2. System displays decline modal
3. Seller enters decline reason
4. Seller clicks 'Confirm' to proceed or 'Cancel' to abort
5. If confirmed, system updates RFQ status to 'Declined'

**Business Rules:**
- Only submitted RFQs can be declined
- Decline reason is required
- Declined RFQs cannot be edited
- System should maintain decline history

## Integration Needs
- Access to customer user database for dropdown population
- Product catalog integration for product lookup and pricing
- RFQ management system for saving and tracking updates
- Real-time synchronization between admin console and customer view
- Validation for required fields and data formats
- Error handling and user feedback mechanisms
- RFQ status update mechanism

## Associations
- **Type:** REQUIRES
  - **Requirement:** Customer User Management
  - **Description:** Requires access to customer user data for reassignment

- **Type:** REQUIRES
  - **Requirement:** Product Catalog Access
  - **Description:** Needs product information and pricing data for modifications

- **Type:** REQUIRES
  - **Requirement:** RFQ Management Workflow
  - **Description:** All RFQ operations must integrate with overall workflow

- **Type:** RECOMMENDED_WITH
  - **Requirement:** Quote Management
  - **Description:** Integration with quote creation from RFQs

- **Type:** RECOMMENDED_WITH
  - **Requirement:** RFQ History Management
  - **Description:** RFQ details should be integrated with RFQ history tracking
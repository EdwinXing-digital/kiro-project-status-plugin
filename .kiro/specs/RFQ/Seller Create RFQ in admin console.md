# Requirement: Seller Create RFQ in Admin Console

## Summary
B2B sellers can create RFQs on behalf of customers through the admin console interface, specifying customer information, products, quantities, and target prices.

### Actor
B2B Seller

### Capability
- Select customer user from dropdown list
- Enter RFQ information including notes, PO number, and valid until date
- Add multiple products with quantities, UOM, target prices, and listed prices
- Save RFQ requests for customers
- Cancel RFQ creation process

## Scenarios

### Access Create RFQ Page

**Description:** Seller accesses the create RFQ page in the admin console to create an RFQ on behalf of a customer.

**Flow:**

1. Seller navigates to the create RFQ page in admin console
2. System displays RFQ creation form with auto-generated RFQ number
3. System shows all form elements for RFQ creation

**Business Rules:**
- System auto-generates RFQ number (e.g., RFQ #00001)
- UI should match the Figma https://www.figma.com/design/A5mPbYh8mUVNWo6w0q7jhu/Backoffice?node-id=575-4192&t=OpNit9kag8cvM0lY-0
- All form fields should be accessible and functional
- Form and fields are defined in the [RFQ Quote Creation Form](./Form/RFQ%20Quote%20Creation%20Form.md) document.

### Create RFQ for Customer
**Description:** Seller creates a complete RFQ request for a specific customer.

**Flow:**

1. Seller selects customer user from dropdown list
2. Seller enters notes in the text area (optional)
3. Seller enters PO number
4. Seller selects valid until date using date picker
5. Seller adds products by entering product name or item number
6. Seller specifies quantity, UOM, target price for each product
7. System displays listed price for reference
8. Seller clicks 'Save' to create the RFQ

**Business Rules:**
- Customer User selection is required
- PO Number is required
- Valid Until date is required
- At least one product must be added to the RFQ
- System should validate all required fields before saving
- System shows success message when RFQ is created successfully
- System shows error message if creation fails

### Cancel RFQ Creation
**Description:** Seller starts creating an RFQ but decides to cancel the process.

**Flow:**

1. Seller fills in some RFQ information
2. Seller adds some products to the RFQ
3. Seller clicks 'Cancel' button
4. System returns to previous page without saving the RFQ

**Business Rules:**
- Clicking 'Cancel' discards all entered information
- No RFQ record is created when cancelled
- System should navigate back to the RFQ list or previous page

### Manage RFQ Products
**Description:** Seller adds and manages products in the RFQ during creation.

**Flow:**

1. Seller enters product information in product rows
2. Seller specifies quantity, UOM, and target price for each product
3. Seller can add more products by clicking 'Add more products' button
4. Seller can remove individual product rows using remove icons
5. Seller can clear all products by clicking 'Clean all' button

**Business Rules:**
- Product name/item number is required for each product row
- Quantity must be a positive number
- Target price should be numeric
- Listed price is displayed for reference (read-only)
- 'Add more products' adds additional empty rows to the table
- 'Clean all' removes all product entries and resets table to default state
- At least one product must remain for successful RFQ creation

## Integration Needs
- Access to customer user database for dropdown population
- Product catalog integration for product lookup and pricing
- RFQ management system for saving and tracking requests
- Validation for required fields and data formats
- Error handling and user feedback mechanisms

## Associations
- **Type:** REQUIRES
  - **Requirement:** Customer User Management
  - **Description:** Requires access to customer user data for selection

- **Type:** REQUIRES
  - **Requirement:** Product Catalog Access
  - **Description:** Needs product information and pricing data

- **Type:** RECOMMENDED_WITH
  - **Requirement:** RFQ Management Workflow
  - **Description:** Created RFQs should integrate with the overall RFQ management process
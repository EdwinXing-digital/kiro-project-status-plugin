# Requirement: Request for Quote Creation

## Summary

B2B customers can request quotes for products by viewing their company account details and specifying target quantities and prices.

### Actor

B2B Customer

### Capability

- Search for products using product name, SKU ID, or customer partner number
- Specify quantity and target price for each product
- Add multiple products to the quote request
- Submit quote request to the supplier

## Scenarios

### Access Request Quote Page

**Description:** User accesses the request quote page, which should display the same as in Figma with all elements present.

**Flow:**

1. User navigates to the request quote page
2. User views all elements as designed in Figma

**Business Rules:**

- UI should exactly match the design in Figma Link https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=3978-95656&t=RiG8GIIFaX1LhR3R-0
- Form and fields are defined in the [RFQ Quote Creation Form](./Form/RFQ%20Quote%20Creation%20Form.md) document.

### Submit Quote Request

**Description:** User adds products and submits a complete quote request.

**Flow:**

1. User enters notes, PO number, and Valid Until Date
2. User searches for products using product name, SKU ID, or customer partner number
3. User selects a product and specifies quantity and target price
4. User clicks 'Submit Request' to send the quote request to the supplier
5. User navigates to the quote detail page as submitted status

**Business Rules:**

- User enters notes, PO number and Valid Until Date should be saved to quote with respective field
- All the users under the same company account can view this submitted quote
- System show error message if no products added in the table, "Please add at least one product"
- System show error message if create quote failed, "Create quote request failed, please try again later"

### Cancel Quote Creation

**Description:** User starts creating a quote but decides to return to the quote list.

**Flow:**

1. User enters notes and PO number to quote
2. User searches for products using product name, SKU ID, or customer partner number
3. User selects a product and specifies quantity and target price
4. User clicks 'Back' to quit the creation process and return to the quote list page

**Business Rules:**

- By clicking 'Back', the quote request will not be saved

### Manage Quote Products

**Description:** User adds and removes products during quote creation.

![Remove Column](../Images/Remove%20column.png)

**Flow:**

1. User adds more products by clicking 'Add more products' button
2. User removes specific line items by clicking the remove icon after each line
3. User removes all products added by clicking 'Clean all'

**Business Rules:**

- By clicking 'Clean all', the column added manually will be removed, product table changed to default empty status.
- UI matches Figma https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=3980-97205&t=lNqbb3ex8Y4OJSeV-0

## Integration Needs

- Implement product search functionality
- Enable adding multiple products to the quote request
- Provide validation for required fields and appropriate values
- Display error messages for invalid inputs or missing fields

## Associations

- **Type:** REQUIRES

  - **Requirement:** Product Catalog Access
  - **Description:** Quote request process requires access to the product catalog for selection
- **Type:** RECOMMENDED_WITH

  - **Requirement:** Order Management
  - **Description:** Efficient quote requests are often integrated with order management systems

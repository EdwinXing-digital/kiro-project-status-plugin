# Requirement: RFQ List Management in Admin Console

## Summary
B2B sellers can view, filter, and manage all received RFQs through a comprehensive backend management interface, enabling efficient tracking and processing of customer quote requests.

## Business Requirement for Request For Quote (RFQ) List from a B2B Seller's Perspective

### Description
B2B Sellers can view, filter, and manage all RFQs through a comprehensive backend management interface.

### Actor
B2B Seller

### Capability
- View list of RFQs with status and details
- Filter RFQs by multiple criteria
- Sort RFQs by any column
- Access detailed RFQ information
- Track RFQ status changes

## Scenarios

### Access RFQ List Page
**Description:** Seller views the list of RFQs with filtering options.

**Flow:**
1. Seller accesses the RFQ list page
2. System displays total number of records at the bottom of the list
3. System displays filter options
4. System presents RFQ information in tabular format with columns:
   - RFQ #
   - Status
   - PO Number
   - Created At
   - Valid Until
   - Customer Account
   - Owner
   - Details link

**Business Rules:**
- UI matches the Figma https://www.figma.com/design/A5mPbYh8mUVNWo6w0q7jhu/Backoffice?node-id=414-6440&t=OpNit9kag8cvM0lY-0
- List should display RFQs in chronological order by default (newest first)
- Each RFQ must display a "Details" link
- Status must be visually distinct with color-coded badges:
  - Submitted: Blue
  - Accepted: Green
  - Cancelled: Red
  - Declined: Orange
  - Expired: Gray
- Status definition refers to Status Type section
- Pagination should be available with options to select records per page
- Total records count should be displayed

### Filter RFQs
**Description:** Seller filters RFQ list using available criteria.

**Flow:**
1. Seller enters filter criteria in the respective fields:
   - Quote # (exact match)
   - Status (dropdown selection)
   - PO Number (contains)
   - Created At (date input)
   - Valid Until (date input)
   - Customer Account (contains)
   - Owner (contains)
2. System updates list based on entered filters

**Business Rules:**
- Multiple filters can be applied simultaneously
- Filters should update list view immediately
- Empty filter fields are ignored

### Sort RFQ List
**Description:** Seller sorts RFQ list by column.

**Flow:**
1. Seller clicks on column header
2. System sorts list by selected column
3. Seller can toggle between ascending/descending order

**Business Rules:**
- Default sort is by creation date (newest first)
- All columns should be sortable
- Sort direction should be visually indicated
- Only one column can be sorted at a time

### Access RFQ Details
**Description:** Seller accesses detailed view of specific RFQ.

**Flow:**
1. Seller clicks "Details" link for specific RFQ
2. System navigates to RFQ detail page

**Business Rules:**
- Details link should be available for all RFQs regardless of status

## Status Types

| Status     | Description |
|------------|-------------|
| Submitted  | RFQ has been submitted by customer and is awaiting seller response |
| Accepted   | RFQ has been converted to quote by seller |
| Cancelled  | RFQ has been cancelled by customer |
| Declined   | RFQ has been declined by seller |
| Expired    | RFQ has passed its valid until date |

## Pagination
- Records displayed per page options: 10 (default)
- Navigation includes: Previous, Next, and page numbers
- Total records count displayed
- Current page highlighted

## Integration Needs
- Retrieve RFQ list from backend database
- Enable real-time status updates
- Support advanced filtering functionality
- Track all RFQs across customer accounts

## Associations
- **Type:** REQUIRES
  - **Requirement:** RFQ Detail View
  - **Description:** List view links to detailed RFQ information

- **Type:** RECOMMENDED_WITH
  - **Requirement:** Filter Management
  - **Description:** Advanced filtering capabilities for efficient RFQ management
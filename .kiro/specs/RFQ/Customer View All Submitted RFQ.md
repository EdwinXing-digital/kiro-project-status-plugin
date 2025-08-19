# Requirement: Customer RFQ List Management

## Summary
B2B customers can view, filter, and manage their company's submitted RFQs through a comprehensive list interface, allowing them to track the status and details of all quote requests.


### Actor
B2B Customer

### Capability
- View list of RFQs with status and details
- Filter RFQs by multiple criteria
- Sort RFQs by any column
- Access detailed RFQ information
- Create new RFQ requests
- Track RFQ status changes

## Scenarios

### Access RFQ List Page
**Description:** User views the list of RFQs with filtering options.

**Flow:**
1. User accesses the RFQ list page
2. System displays total number of RFQs under the company
3. System displays filter options (collapsed by default)
4. System presents RFQ information in tabular format with columns:
   - RFQ Number
   - Status
   - PO Number
   - Created At
   - Valid Until
   - Owner
   - Details link

**Business Rules:**
- List should display RFQs in chronological order by default (newest first)
- Each RFQ must display a "Details" link
- Status must be visually distinct with color-coded badges:
  - Submitted: Blue
  - Accepted: Green
  - Cancelled: Red
  - Declined: Orange
  - Expired: Gray
- Status definition refers to Status Type section
- All users under the same company can view the company's RFQ
- UI matches figma https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=4535-77729&t=lNqbb3ex8Y4OJSeV-0

### Filter RFQs
**Description:** User filters RFQ list using available criteria.

**Flow:**
1. User clicks filter icon to expand filter section
2. User applies filters using available fields:
   - Quote Number (contains)
   - Status (dropdown selection)
   - PO Number (contains)
   - Created On or After (date picker)
   - Valid Until (date picker)
   - Owner (search by first/last name)
3. System updates list based on selected filters

**Business Rules:**
- Multiple filters can be applied simultaneously
- Filters should update list view immediately
- Individual filters can be removed via 'x' button
- All filters can be cleared via 'Clear all' button
- Filter section can be collapsed/expanded

### Sort RFQ List
**Description:** User sorts RFQ list by column.

**Flow:**
1. User clicks on column header
2. System sorts list by selected column
3. User can toggle between ascending/descending order
4. User hovers over column header to see sorting options

**Business Rules:**
- Default sort is by creation date (newest first)
- All columns should be sortable
- Sort direction should be visually indicated
- Only one column can be sorted at a time


### Create New RFQ
**Description:** User initiates creation of new RFQ.

**Flow:**
1. User clicks "Create New Quote" button
2. System navigates to "Request a Quote" page

**Business Rules:**
- Create button should always be visible

### Access RFQ Details
**Description:** User accesses detailed view of specific RFQ.

**Flow:**
1. User clicks "Details" link for specific RFQ
2. System navigates to RFQ detail page

**Business Rules:**
- Details link should be available for all RFQs regardless of status

## Status Types

| Status     | Description |
|------------|-------------|
| Submitted  | RFQ has been submitted for review |
| Accepted   | RFQ has been Accepted |
| Declined   | RFQ has been declined |
| Cancelled  | RFQ has been cancelled |
| Expired    | RFQ has been expired |


## Integration Needs
- Retrieve RFQ list from backend database
- Enable real-time status updates
- Support advanced filtering functionality
- Track company-specific quote totals

## Associations
- **Type:** REQUIRES
  - **Requirement:** RFQ Detail View
  - **Description:** List view links to detailed RFQ information

- **Type:** RECOMMENDED_WITH
  - **Requirement:** RFQ Creation
  - **Description:** List view provides access to RFQ creation
  - **Requirement:** Filter Management
  - **Description:** Advanced filtering capabilities for efficient quote management
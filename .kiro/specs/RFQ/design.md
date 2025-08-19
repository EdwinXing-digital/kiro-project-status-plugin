# Design Document

## Overview

This document outlines the design for implementing a comprehensive B2B Request for Quote (RFQ) system within the BFF (Backend for Frontend) service. The BFF service will provide specialized APIs that enable B2B customers to create, manage, and track RFQs through a storefront interface, while allowing sellers to manage these requests through an admin console.

The design is based on the requirements specified in the requirements document and aims to provide a seamless experience for both customers and sellers throughout the RFQ lifecycle by optimizing the API layer between the frontend applications and the commercetools backend.

## Architecture

The RFQ system will be implemented as a module within the NestJS-based BFF service, following the established architectural patterns of the project. The BFF service acts as a specialized middleware layer that transforms complex commerce operations into optimized, purpose-built APIs.

### High-Level Architecture

```mermaid
graph TD
    A[Customer Storefront UI] --> B[BFF Service]
    C[Admin Console UI] --> B
    B --> D[commercetools API]
    B --> E[Custom Business Logic]
    E --> F[RFQ Module]
    B --> G[Email Service]
    B --> H[Audit Service]
    
    subgraph "BFF Service"
    E
    F
    end
```

### Components

1. **Customer Storefront UI**: React-based frontend for B2B customers to create and manage RFQs
2. **Admin Console UI**: React-based frontend for sellers to manage and respond to RFQs
3. **BFF Service**: NestJS-based service that provides optimized GraphQL and REST APIs for the frontend applications
4. **commercetools API**: Core e-commerce platform providing product, customer, and order management capabilities
5. **Custom Business Logic**: Extended capabilities beyond standard commercetools features
6. **RFQ Module**: Specialized module within the BFF service that implements RFQ-specific business logic
7. **Email Service**: Integration for handling email notifications for RFQ status changes
8. **Audit Service**: Integration for tracking and logging all changes to RFQs

## Data Models

### RFQ Model

```typescript
interface RFQ {
  id: string;                   // Unique identifier for the RFQ
  rfqNumber: string;            // Human-readable RFQ number (e.g., RFQ-00001)
  status: RFQStatus;            // Current status of the RFQ
  customerId: string;           // ID of the customer who created the RFQ
  customerInfo: {               // Customer information
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    companyAccount: string;
  };
  notes: string;                // Optional notes from the customer
  poNumber: string;             // Purchase Order number (required)
  validUntil: Date;             // Date until which the RFQ is valid
  createdAt: Date;              // Creation date
  updatedAt: Date;              // Last update date
  products: RFQProduct[];       // List of products in the RFQ
  cancellationReason?: string;  // Reason for cancellation (if applicable, max 500 chars)
  declineReason?: string;       // Reason for declining (if applicable)
  owner?: string;               // Seller assigned to handle the RFQ
}

enum RFQStatus {
  SUBMITTED = 'Submitted',      // Initial status when RFQ is created
  ACCEPTED = 'Accepted',        // RFQ has been approved by seller
  CANCELLED = 'Cancelled',      // RFQ has been cancelled by customer
  DECLINED = 'Declined',        // RFQ has been declined by seller
  EXPIRED = 'Expired',          // RFQ has passed its valid until date
  ORDERED = 'Ordered'           // RFQ has been converted to an order (final status)
}

interface RFQProduct {
  id: string;                   // Unique identifier for the product in the RFQ
  productId: string;            // ID of the product in the catalog
  sku: string;                  // Product SKU
  name: string;                 // Product name
  customerPartnerNumber?: string; // Customer's partner number for the product
  quantity: number;             // Requested quantity
  uom: string;                  // Unit of measure
  targetPrice: number;          // Customer's target price
  listedPrice: number;          // Current listed price (for reference)
}
```

### RFQ Audit Model

```typescript
interface RFQAudit {
  id: string;                   // Unique identifier for the audit record
  rfqId: string;                // ID of the RFQ being audited
  timestamp: Date;              // When the change occurred
  userId: string;               // ID of the user who made the change
  userType: 'CUSTOMER' | 'SELLER'; // Type of user who made the change
  action: string;               // Action performed (e.g., CREATE, UPDATE, STATUS_CHANGE)
  previousState?: Partial<RFQ>; // Previous state of changed fields
  newState?: Partial<RFQ>;      // New state of changed fields
}
```

## API Design

The BFF service will expose both RESTful APIs and GraphQL endpoints for the RFQ system, optimizing the interface between frontend applications and the commercetools backend. The API design follows the established patterns of the BFF service architecture.

### REST APIs

The REST APIs will be implemented using NestJS controllers and will follow RESTful principles:

#### Customer APIs

```
POST   /api/rfq                 # Create a new RFQ
GET    /api/rfq                 # List RFQs for the customer's company
GET    /api/rfq/{id}            # Get RFQ details
PUT    /api/rfq/{id}/cancel     # Cancel an RFQ
POST   /api/rfq/{id}/resubmit   # Resubmit an RFQ
GET    /api/rfq/{id}/print      # Get printable version of an RFQ
```

#### Seller APIs

```
GET    /api/admin/rfq           # List all RFQs with filtering
GET    /api/admin/rfq/{id}      # Get RFQ details
PUT    /api/admin/rfq/{id}      # Update an RFQ
PUT    /api/admin/rfq/{id}/decline # Decline an RFQ
POST   /api/admin/rfq           # Create an RFQ on behalf of a customer
```

### GraphQL Schema

The GraphQL schema will be implemented using NestJS GraphQL resolvers with a code-first approach, leveraging TypeScript decorators:

```graphql
type RFQ {
  id: ID!
  rfqNumber: String!
  status: RFQStatus!
  customer: Customer!
  notes: String
  poNumber: String!
  validUntil: DateTime!
  createdAt: DateTime!
  updatedAt: DateTime!
  products: [RFQProduct!]!
  cancellationReason: String
  declineReason: String
  owner: String
}

enum RFQStatus {
  SUBMITTED
  ACCEPTED
  CANCELLED
  DECLINED
  EXPIRED
}

type RFQProduct {
  id: ID!
  product: Product!
  customerPartnerNumber: String
  quantity: Int!
  uom: String!
  targetPrice: Float!
  listedPrice: Float!
}

type Query {
  rfq(id: ID!): RFQ
  rfqs(
    filter: RFQFilterInput
    sort: RFQSortInput
    pagination: PaginationInput
  ): RFQConnection!
}

type Mutation {
  createRFQ(input: CreateRFQInput!): RFQ!
  updateRFQ(id: ID!, input: UpdateRFQInput!): RFQ!
  cancelRFQ(id: ID!, reason: String!): RFQ!
  declineRFQ(id: ID!, reason: String!): RFQ!
  resubmitRFQ(id: ID!): RFQ!
}

# Additional types for filtering, sorting, pagination, etc.
```

### BFF Service Implementation

The BFF service will implement these APIs using the following components:

1. **Module Structure**: An RFQ module will be created within the BFF service following NestJS module patterns
2. **Resolvers**: GraphQL resolvers will handle GraphQL queries and mutations
3. **Controllers**: REST controllers will handle HTTP requests
4. **Services**: Business logic will be encapsulated in service classes
5. **DTOs**: Data Transfer Objects will define the structure of request and response data
6. **Models**: GraphQL object types will be defined using TypeScript classes with decorators
7. **Interfaces**: TypeScript interfaces will define the data structures used throughout the module

## API Contract Design

This section outlines the API contracts that the BFF service will provide to support the UI requirements referenced in the Figma designs. These contracts define the data structures and operations needed by the frontend applications.

### Customer Storefront API Contracts

1. **RFQ Creation API**
   - Endpoint: `POST /api/rfq`
   - GraphQL Mutation: `createRFQ`
   - Required Fields: PO number, valid until date, at least one product with quantity and target price
   - Optional Fields: notes, customer partner number
   - Response: Created RFQ with ID and status
   - Supports product search by name, SKU ID, or customer partner number
   - Validation rules enforced for required fields and data formats

2. **RFQ Detail API**
   - Endpoint: `GET /api/rfq/{id}`
   - GraphQL Query: `rfq(id: ID!)`
   - Response: Complete RFQ details including status, products, and action availability
   - Includes authorization checks to ensure customers can only access their company's RFQs
   - Provides status-specific action availability (cancel, resubmit)

3. **RFQ Cancellation API**
   - Endpoint: `PUT /api/rfq/{id}/cancel`
   - GraphQL Mutation: `cancelRFQ`
   - Required Fields: cancellation reason (max 500 characters)
   - Response: Updated RFQ with cancelled status
   - Includes validation for reason length and RFQ eligibility for cancellation

4. **RFQ Print API**
   - Endpoint: `GET /api/rfq/{id}/print`
   - Response: Formatted RFQ data suitable for printing
   - Available for all RFQ statuses
   - Includes all relevant RFQ details in a print-friendly format

5. **RFQ List API**
   - Endpoint: `GET /api/rfq`
   - GraphQL Query: `rfqs`
   - Supports filtering, sorting, and pagination
   - Response: Paginated list of RFQs with key information
   - Includes empty state handling

### Admin Console API Contracts

1. **RFQ Management List API**
   - Endpoint: `GET /api/admin/rfq`
   - GraphQL Query: `rfqs` (with admin-specific filters)
   - Supports filtering by status, date, customer, and PO number
   - Supports sorting by multiple fields
   - Implements pagination with configurable page size (default 10)
   - Response includes total count for pagination controls

2. **RFQ Detail Management API**
   - Endpoint: `GET /api/admin/rfq/{id}`
   - GraphQL Query: `rfq` (with admin-specific fields)
   - Response: Complete RFQ details including customer information and product details
   - Includes authorization checks for seller access

3. **RFQ Update API**
   - Endpoint: `PUT /api/admin/rfq/{id}`
   - GraphQL Mutation: `updateRFQ`
   - Supports updating customer user, products, quantities, prices, notes, and valid until date
   - Includes validation for required fields and business rules
   - Response: Updated RFQ with modified fields

4. **RFQ Decline API**
   - Endpoint: `PUT /api/admin/rfq/{id}/decline`
   - GraphQL Mutation: `declineRFQ`
   - Required Fields: decline reason
   - Response: Updated RFQ with declined status
   - Includes validation for reason and RFQ eligibility for declining

5. **Seller RFQ Creation API**
   - Endpoint: `POST /api/admin/rfq`
   - GraphQL Mutation: `createRFQ` (with admin-specific fields)
   - Required Fields: customer user, PO number, valid until date, at least one product
   - Response: Created RFQ with ID and status
   - Includes validation for required fields and business rules

Each API contract is designed to support the specific UI requirements while maintaining the separation of concerns between the frontend and backend. The BFF service will implement these contracts using NestJS controllers for REST endpoints and GraphQL resolvers for GraphQL operations.

## Workflow

The RFQ system will follow this workflow:

```mermaid
stateDiagram-v2
    [*] --> Submitted: Customer Creates RFQ
    Submitted --> Cancelled: Customer Cancels
    Submitted --> Declined: Seller Declines
    Submitted --> Accepted: Seller Accepts
    Submitted --> Expired: Auto-expire
    Accepted --> Ordered: Convert to Order
    Cancelled --> [*]
    Declined --> [*]
    Accepted --> [*]
    Ordered --> [*]
    Expired --> [*]
    
    Cancelled --> Submitted: Resubmit
    Declined --> Submitted: Resubmit
    Expired --> Submitted: Resubmit
    Ordered --> Submitted: Resubmit
```

1. **RFQ Creation**: Customer creates an RFQ with products, quantities, and target prices
2. **RFQ Submission**: RFQ is submitted and enters the 'Submitted' status with blue color-coded badge
3. **RFQ Processing**: Seller reviews the RFQ and can:
   - Edit the RFQ details
   - Accept the RFQ (changes status to 'Accepted' with green color-coded badge)
   - Decline the RFQ with a reason (changes status to 'Declined' with orange color-coded badge)
4. **RFQ Cancellation**: Customer can cancel the RFQ with a reason (max 500 characters, changes status to 'Cancelled' with red color-coded badge)
5. **RFQ Expiration**: System automatically expires RFQs that exceed their valid until date (changes status to 'Expired' with gray color-coded badge)
6. **RFQ Resubmission**: Customer can resubmit RFQs in final status (Ordered, Cancelled, Declined, Expired) with pre-filled data
7. **RFQ to Order**: Seller can convert an approved RFQ to an order (changes status to 'Ordered')

## Email Notifications

The system will send email notifications for the following events:

1. **RFQ Approval**: When a seller approves an RFQ
   - Recipient: Customer who created the RFQ
   - Content: RFQ number, approval message, link to RFQ detail page
   - Subject: Indicates RFQ approval
   - Design: Follows Figma design (https://www.figma.com/design/yQ5QTo2zyH58KwaFIRcSY2/Aaxis-Accelerator?node-id=4064-69794&t=lNqbb3ex8Y4OJSeV-0)
   - Action: Includes 'Review Quote' button linking to the quote detail page

2. **RFQ Decline**: When a seller declines an RFQ
   - Recipient: Customer who created the RFQ
   - Content: RFQ number, decline reason, link to RFQ detail page
   - Subject: Indicates RFQ decline
   - Design: Follows company branding standards

3. **RFQ Expiration Reminder**: 3 days before an RFQ expires
   - Recipient: Customer who created the RFQ
   - Content: RFQ number, expiration date, link to RFQ detail page
   - Subject: Indicates upcoming RFQ expiration
   - Design: Follows company branding standards

All email notifications will:
- Be sent to the email address associated with the RFQ
- Include relevant details like RFQ numbers and customer information
- Match company branding standards
- Include direct links to relevant pages
- Have a retry mechanism in case of delivery failures

## Integration Points

The RFQ system will integrate with the following external systems:

1. **Product Catalog Service**
   - Purpose: Retrieve product information for RFQs
   - Integration Method: REST API
   - Data: Product details, pricing, availability

2. **Customer Service**
   - Purpose: Retrieve customer information for RFQs
   - Integration Method: REST API
   - Data: Customer details, company account information

3. **Email Service**
   - Purpose: Send email notifications
   - Integration Method: Message queue
   - Data: Email templates, recipient information, email content

## Error Handling

The system will implement comprehensive error handling:

1. **Validation Errors**: Form validation errors will be displayed inline with the relevant fields
2. **API Errors**: API errors will return appropriate HTTP status codes and error messages
3. **Integration Errors**: Integration failures will be logged and retried according to configured policies
4. **System Errors**: Unexpected errors will be logged and monitored, with user-friendly error messages displayed

## Security Considerations

1. **Authentication**: All API endpoints will require authentication
2. **Authorization**: Access control will ensure that:
   - Customers can only access RFQs from their own company
   - Sellers can only access RFQs they are authorized to view
3. **Data Protection**: Sensitive data will be encrypted in transit and at rest
4. **Audit Trail**: All changes to RFQs will be logged in the audit system

## Performance Considerations

1. **Pagination**: All list views will implement pagination to handle large datasets
2. **Caching**: Product and customer information will be cached to reduce external service calls
3. **Indexing**: Database indexes will be created for frequently queried fields
4. **Asynchronous Processing**: Email notifications will be processed asynchronously

## Testing Strategy

1. **Unit Testing**: Test individual components and functions
2. **Integration Testing**: Test interactions between components
3. **API Testing**: Test API endpoints for correct behavior
4. **UI Testing**: Test user interfaces for correct rendering and interaction
5. **Performance Testing**: Test system performance under load
6. **Security Testing**: Test for security vulnerabilities

## Deployment Strategy

The RFQ system will be deployed using a CI/CD pipeline:

1. **Build**: Compile and package the application
2. **Test**: Run automated tests
3. **Deploy**: Deploy to staging environment
4. **Validate**: Perform manual validation
5. **Release**: Deploy to production environment

## Monitoring and Logging

The system will implement comprehensive monitoring and logging:

1. **Application Logs**: Log application events and errors
2. **Metrics**: Track system performance and usage
3. **Alerts**: Configure alerts for critical errors and performance issues
4. **Dashboards**: Create dashboards for monitoring system health and usage
5. **Audit Trail**: Maintain complete audit trail of all RFQ status transitions and modifications
6. **Email Delivery Tracking**: Monitor email notification delivery status with retry mechanism

## Future Considerations

1. **Multi-language Support**: Add support for multiple languages
2. **Advanced Analytics**: Implement analytics for RFQ conversion rates and performance
3. **Mobile Support**: Optimize UI for mobile devices
4. **Integration with Order Management**: Connect RFQ system with order management system
5. **Bulk RFQ Operations**: Allow customers and sellers to perform bulk operations on multiple RFQs
6. **Enhanced Notification System**: Add SMS notifications and in-app notifications
7. **Collaborative RFQ Editing**: Allow multiple users to collaborate on RFQ creation and management
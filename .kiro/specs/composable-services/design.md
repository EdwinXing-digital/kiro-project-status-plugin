# Design Document

## Overview

This document outlines the comprehensive design for a multi-service e-commerce monorepo that includes Backend for Frontend (BFF) services, admin management services, and frontend applications. The system is built around a multi-commerce platform abstraction layer that initially supports commercetools with future extensibility to BigCommerce, Shopify, and other platforms.

The architecture follows a modular monorepo approach where each service and application is independently deployable and scalable, using pnpm workspaces for efficient package management. Backend services are built with NestJS and GraphQL, while frontend applications use Next.js with modern tooling.

**Implementation Scope**: This design focuses on establishing the architectural framework and infrastructure with **product management as the primary implementation example**. The system architecture is designed to be extensible for additional e-commerce entities in future iterations.

**Key Design Principles:**
- **Monorepo Architecture**: All services and applications in a single repository with pnpm workspaces
- **Independent Deployment**: Each module can be built, tested, and deployed independently
- **Platform Abstraction**: Commerce platform agnostic design with pluggable adapters
- **Frontend-Optimized APIs**: GraphQL schemas tailored for specific frontend requirements
- **Shared Utilities**: Common packages for types, utilities, and configurations across modules
- **Workflow Integration**: Robust workflow orchestration with built-in compensation and rollback
- **Custom Business Logic**: Support for business functionality beyond platform capabilities

## Design Source Analysis

**Design Source**: This design is based on comprehensive requirements analysis without visual designs. The design decisions are informed by:

- **Functional Requirements**: Detailed requirements document specifying monorepo architecture, multi-platform support, and service-specific needs
- **Technical Research**: commercetools API analysis revealing OAuth 2.0 authentication, REST API patterns, and standard CRUD operations
- **Architecture Patterns**: Industry best practices for BFF architecture, GraphQL API design, and microservices patterns
- **Platform Capabilities**: Deep understanding of commercetools platform features including product management capabilities

Design assumptions are based on modern e-commerce requirements, scalability needs, and developer experience optimization.

## Architecture


### High-Level Architecture

The system is designed as a composable services architecture with clear separation between frontend applications, backend services, and shared infrastructure. Each component can be independently deployed and scaled while maintaining consistent interfaces through the platform abstraction layer.

```mermaid
graph TB
    subgraph "Client Layer"
        BROWSER[Web Browser]
        MOBILE[Mobile App]
        API_CLIENT[API Client]
    end
    
    subgraph "Frontend Applications"
        STOREFRONT[Storefront App<br/>Next.js SSR]
        ADMIN_UI[Admin Frontend<br/>Next.js + Tailwind]
    end
    
    subgraph "API Gateway Layer"
        BFF_API[BFF GraphQL API<br/>Storefront Optimized]
        ADMIN_API[Admin GraphQL API<br/>Management Optimized]
    end
    
    subgraph "Backend Services"
        BFF_SERVICE[BFF Service<br/>NestJS + GraphQL]
        ADMIN_SERVICE[Admin Service<br/>NestJS + GraphQL]
    end
    
    subgraph "Business Logic Layer"
        WORKFLOW_ENGINE[Medusa Workflow Engine<br/>Transaction Management]
        CUSTOM_LOGIC[Custom Business Logic<br/>Domain Services]
    end
    
    subgraph "Platform Abstraction Layer"
        PLATFORM_FACTORY[Platform Factory<br/>Dynamic Adapter Selection]
        COMMERCE_ADAPTERS[Commerce Adapters<br/>Platform-Specific Logic]
    end
    
    subgraph "External Commerce Platforms"
        COMMERCETOOLS[commercetools<br/>Primary Platform]
        BIGCOMMERCE[BigCommerce<br/>Future Support]
        SHOPIFY[Shopify<br/>Future Support]
    end
    
    subgraph "Infrastructure Services"
        REDIS[Redis Cache<br/>Session & Data Cache]
        DATABASE[Database<br/>Custom Data Storage]
        LOGGING[Distributed Logging<br/>Winston + Correlation IDs]
        TRACING[Distributed Tracing<br/>Request Tracking]
        MONITORING[Health Monitoring<br/>Service Status]
    end
    
    %% Client connections
    BROWSER --> STOREFRONT
    API_CLIENT --> ADMIN_API
    
    %% Frontend to API connections
    STOREFRONT --> BFF_API
    ADMIN_UI --> ADMIN_API
    
    %% API to Service connections
    BFF_API --> BFF_SERVICE
    ADMIN_API --> ADMIN_SERVICE
    
    %% Service to Business Logic connections
    BFF_SERVICE --> WORKFLOW_ENGINE
    ADMIN_SERVICE --> WORKFLOW_ENGINE
    BFF_SERVICE --> CUSTOM_LOGIC
    ADMIN_SERVICE --> CUSTOM_LOGIC
    
    %% Business Logic to Platform connections
    WORKFLOW_ENGINE --> PLATFORM_FACTORY
    CUSTOM_LOGIC --> PLATFORM_FACTORY
    
    %% Platform abstraction connections
    PLATFORM_FACTORY --> COMMERCE_ADAPTERS
    COMMERCE_ADAPTERS --> COMMERCETOOLS
    COMMERCE_ADAPTERS -.-> BIGCOMMERCE
    COMMERCE_ADAPTERS -.-> SHOPIFY
    
    %% Infrastructure connections
    BFF_SERVICE --> REDIS
    ADMIN_SERVICE --> REDIS
    BFF_SERVICE --> DATABASE
    ADMIN_SERVICE --> DATABASE
    
    %% Observability connections
    BFF_SERVICE --> LOGGING
    ADMIN_SERVICE --> LOGGING
    WORKFLOW_ENGINE --> LOGGING
    COMMERCE_ADAPTERS --> LOGGING
    
    BFF_SERVICE --> TRACING
    ADMIN_SERVICE --> TRACING
    WORKFLOW_ENGINE --> TRACING
    COMMERCE_ADAPTERS --> TRACING
    
    BFF_SERVICE --> MONITORING
    ADMIN_SERVICE --> MONITORING
    WORKFLOW_ENGINE --> MONITORING
    
    %% Styling
    classDef frontend fill:#e1f5fe
    classDef backend fill:#f3e5f5
    classDef platform fill:#fff3e0
    classDef external fill:#ffebee
    classDef infrastructure fill:#e8f5e8
    
    class STOREFRONT,ADMIN_UI frontend
    class BFF_SERVICE,ADMIN_SERVICE,WORKFLOW_ENGINE,CUSTOM_LOGIC backend
    class PLATFORM_FACTORY,COMMERCE_ADAPTERS platform
    class COMMERCETOOLS,BIGCOMMERCE,SHOPIFY external
    class REDIS,DATABASE,LOGGING,TRACING,MONITORING infrastructure
```

### Monorepo Architecture Overview

The system follows a monorepo architecture using pnpm workspaces, enabling efficient dependency management and code sharing while maintaining module independence.

```mermaid
graph TB
    subgraph "Monorepo Structure"
        subgraph "Frontend Applications"
            SF["Storefront App<br/>@aaxis-acce-b2b/storefront<br/>Next.js + SSR"]
            AF["Admin Frontend<br/>@aaxis-acce-b2b/admin-frontend<br/>Next.js + Tailwind + shadcn/ui"]
        end
        
        subgraph "Backend Services"
            BFF["BFF Service<br/>@aaxis-acce-b2b/bff-service<br/>NestJS + GraphQL"]
            ADMIN["Admin Service<br/>@aaxis-acce-b2b/admin-service<br/>NestJS + GraphQL"]
        end
        
        subgraph "Shared Domain Packages"
            TYPES["Common Types<br/>@aaxis-acce-b2b/shared-types"]
            UTILS["Shared Utilities<br/>@aaxis-acce-b2b/shared-utils"]
            CONFIG["Configuration<br/>@aaxis-acce-b2b/shared-config"]
            VALIDATION["Validation Schemas<br/>@aaxis-acce-b2b/shared-validation"]
            CONSTANTS["Constants<br/>@aaxis-acce-b2b/shared-constants"]
        end
        
        subgraph "Platform Domain Packages"
            CORE["Platform Core<br/>@aaxis-acce-b2b/platform-core"]
            FACTORY["Platform Factory<br/>@aaxis-acce-b2b/platform-factory"]
            CT_CORE["commercetools Core<br/>@aaxis-acce-b2b/platform-commercetools-core"]
            CT_PRODUCT["commercetools Product<br/>@aaxis-acce-b2b/platform-commercetools-product"]
            CT_OTHER["Other commercetools Entities<br/>(inventory, order, customer, cart)<br/>(Future)"]
            BC["BigCommerce Adapter<br/>@aaxis-acce-b2b/platform-bigcommerce<br/>(Future)"]
            SH["Shopify Adapter<br/>@aaxis-acce-b2b/platform-shopify<br/>(Future)"]
        end
        
        subgraph "Frontend Domain Packages"
            SF_TYPES["Storefront Types<br/>@aaxis-acce-b2b/storefront-types"]
            SF_UTILS["Storefront Utils<br/>@aaxis-acce-b2b/storefront-utils"]
            SF_COMP["Storefront Components<br/>@aaxis-acce-b2b/storefront-components"]
            SF_HOOKS["Storefront Hooks<br/>@aaxis-acce-b2b/storefront-hooks"]
            ADMIN_TYPES["Admin Types<br/>@aaxis-acce-b2b/admin-types"]
            ADMIN_UTILS["Admin Utils<br/>@aaxis-acce-b2b/admin-utils"]
            ADMIN_COMP["Admin Components<br/>@aaxis-acce-b2b/admin-components"]
            ADMIN_HOOKS["Admin Hooks<br/>@aaxis-acce-b2b/admin-hooks"]
        end
        
        subgraph "Tools Domain Packages"
            TOOLS_COMMON["Tools Common<br/>@aaxis-acce-b2b/tools-common"]
            TOOLS_AUTH["Tools Auth<br/>@aaxis-acce-b2b/tools-auth"]
            TOOLS_LOG["Tools Logging<br/>@aaxis-acce-b2b/tools-logging"]
            TOOLS_TRACE["Tools Tracing<br/>@aaxis-acce-b2b/tools-tracing"]
        end
        
        subgraph "Services Domain Packages"
            SVC_CORE["Services Core<br/>@aaxis-acce-b2b/services-core"]
            SVC_PRODUCT["Product Services<br/>@aaxis-acce-b2b/services-product"]
            SVC_CUSTOM["Custom Services<br/>@aaxis-acce-b2b/services-custom"]
        end
    end
    
    subgraph "External Platforms"
        CTP["commercetools Platform"]
        BCP["BigCommerce Platform"]
        SHP["Shopify Platform"]
    end
    
    subgraph "Infrastructure"
        REDIS[("Redis Cache")]
        DB[("Optional Database<br/>Custom Logic")]
        LOG["Logging System"]
        TRACE["Distributed Tracing"]
    end
    
    %% Frontend to Backend connections
    SF --> BFF
    AF --> ADMIN
    
    %% Backend to Commerce Platform connections
    BFF --> FACTORY
    ADMIN --> FACTORY
    
    %% Commerce Platform Architecture
    FACTORY --> CORE
    FACTORY -.-> CT_PRODUCT
    FACTORY -.-> CT_OTHER
    FACTORY -.-> BC
    FACTORY -.-> SH
    
    CT_PRODUCT --> CORE
    CT_PRODUCT --> CT_CORE
    CT_OTHER --> CORE
    CT_OTHER --> CT_CORE
    BC --> CORE
    SH --> CORE
    
    CT_CORE --> CTP
    BC --> BCP
    SH --> SHP
    
    %% Infrastructure connections
    BFF --> REDIS
    ADMIN --> REDIS
    BFF --> DB
    ADMIN --> DB
    
    %% Shared package dependencies (dotted lines)
    SF -.-> TYPES
    AF -.-> TYPES
    BFF -.-> TYPES
    ADMIN -.-> TYPES
    CT_CORE -.-> TYPES
    CT_PRODUCT -.-> TYPES
    CT_OTHER -.-> TYPES
    BC -.-> TYPES
    SH -.-> TYPES
    
    SF -.-> UTILS
    AF -.-> UTILS
    BFF -.-> UTILS
    ADMIN -.-> UTILS
    
    SF -.-> SF_TYPES
    SF -.-> SF_UTILS
    SF -.-> SF_COMP
    SF -.-> SF_HOOKS
    
    AF -.-> ADMIN_TYPES
    AF -.-> ADMIN_UTILS
    AF -.-> ADMIN_COMP
    AF -.-> ADMIN_HOOKS
    
    BFF -.-> VALIDATION
    ADMIN -.-> VALIDATION
    CT_PRODUCT -.-> VALIDATION
    CT_OTHER -.-> VALIDATION
    BC -.-> VALIDATION
    SH -.-> VALIDATION
    
    BFF -.-> CONFIG
    ADMIN -.-> CONFIG
    FACTORY -.-> CONFIG
    
    BFF -.-> TOOLS_COMMON
    BFF -.-> TOOLS_AUTH
    BFF -.-> TOOLS_LOG
    BFF -.-> TOOLS_TRACE
    
    ADMIN -.-> TOOLS_COMMON
    ADMIN -.-> TOOLS_AUTH
    ADMIN -.-> TOOLS_LOG
    ADMIN -.-> TOOLS_TRACE
    
    BFF -.-> SVC_CORE
    BFF -.-> SVC_PRODUCT
    BFF -.-> SVC_CUSTOM
    
    ADMIN -.-> SVC_CORE
    ADMIN -.-> SVC_PRODUCT
    ADMIN -.-> SVC_CUSTOM
    
    %% Observability connections
    LOG -.-> BFF
    LOG -.-> ADMIN
    LOG -.-> CT_CORE
    LOG -.-> CT_PRODUCT
    LOG -.-> CT_OTHER
    LOG -.-> BC
    LOG -.-> SH
    
    TRACE -.-> BFF
    TRACE -.-> ADMIN
    TRACE -.-> CT_CORE
    TRACE -.-> CT_PRODUCT
    TRACE -.-> CT_OTHER
    TRACE -.-> BC
    TRACE -.-> SH
```

### Monorepo Structure and Workspace Configuration

The monorepo is organized with domain-based scoped packages that group related functionality and enable clear separation of concerns:

#### Directory Structure

```
project-root/
├── apps/
│   ├── storefront/                 # Next.js storefront application
│   ├── admin-frontend/             # Next.js admin application
│   ├── bff-service/               # NestJS BFF service
│   └── admin-service/             # NestJS admin service
├── packages/
│   ├── shared/                    # Shared Domain Packages
│   │   ├── types/                 # @aaxis-acce-b2b/shared-types
│   │   ├── utils/                 # @aaxis-acce-b2b/shared-utils
│   │   ├── validation/            # @aaxis-acce-b2b/shared-validation
│   │   ├── config/                # @aaxis-acce-b2b/shared-config
│   │   └── constants/             # @aaxis-acce-b2b/shared-constants
│   ├── platform/                  # Commerce Platform Domain
│   │   ├── core/                  # @aaxis-acce/platform-core
│   │   │   ├── interfaces/        # Common platform interfaces
│   │   │   ├── types/             # Shared data models
│   │   │   └── errors/            # Platform error definitions
│   │   ├── factory/               # @aaxis-acce-b2b/platform-factory
│   │   │   ├── registry/          # Platform adapter registry
│   │   │   └── config/            # Platform configuration
│   │   ├── commercetools/         # commercetools Platform Integration
│   │   │   ├── core/              # @aaxis-acce-b2b/platform-commercetools-core
│   │   │   │   ├── auth/          # Authentication & credentials management
│   │   │   │   ├── client/        # HTTP client configuration & middleware
│   │   │   │   ├── service/       # Workflow service integration
│   │   │   │   ├── errors/        # Platform-specific error handling
│   │   │   │   ├── cache/         # Caching strategies
│   │   │   │   ├── config/        # commercetools configuration
│   │   │   │   └── workflows/     # Core platform workflows
│   │   │   │       ├── workflows/ # Core platform workflows
│   │   │   │       └── steps/     # Core platform steps
│   │   │   ├── product/           # @aaxis-acce-b2b/platform-commercetools-product
│   │   │   │   ├── adapters/      # Product adapter implementation
│   │   │   │   ├── workflows/     # Product Medusa workflows
│   │   │   │   │   ├── workflows/ # Product Medusa workflows
│   │   │   │   │   └── steps/     # Product Medusa steps
│   │   │   │   ├── mappers/       # Product data mappers
│   │   │   │   └── validators/    # Product validation
│   │   │   ├── inventory/         # @aaxis-acce-b2b/platform-commercetools-inventory (future)
│   │   │   ├── order/             # @aaxis-acce-b2b/platform-commercetools-order (future)
│   │   │   ├── customer/          # @aaxis-acce-b2b/platform-commercetools-customer (future)
│   │   │   └── cart/              # @aaxis-acce-b2b/platform-commercetools-cart (future)
│   │   ├── bigcommerce/           # @aaxis-acce-b2b/platform-bigcommerce (future)
│   │   └── shopify/               # @aaxis-acce-b2b/platform-shopify (future)
│   ├── storefront/                # Storefront Domain Packages
│   │   ├── types/                 # @aaxis-acce-b2b/storefront-types
│   │   ├── utils/                 # @aaxis-acce-b2b/storefront-utils
│   │   ├── components/            # @aaxis-acce-b2b/storefront-components
│   │   └── hooks/                 # @aaxis-acce-b2b/storefront-hooks
│   ├── admin/                     # Admin Domain Packages
│   │   ├── types/                 # @aaxis-acce-b2b/admin-types
│   │   ├── utils/                 # @aaxis-acce-b2b/admin-utils
│   │   ├── components/            # @aaxis-acce-b2b/admin-components
│   │   └── hooks/                 # @aaxis-acce-b2b/admin-hooks
│   ├── tools/                     # Backend Tools Domain
│   │   ├── common/                # @aaxis-acce-b2b/tools-common
│   │   ├── auth/                  # @aaxis-acce-b2b/tools-auth
│   │   ├── logging/               # @aaxis-acce-b2b/tools-logging
│   │   └── tracing/               # @aaxis-acce-b2b/tools-tracing
│   └── Authorization/             # ACL(future)
│   └── services/                  # Business Services Domain (Workflow Engine)
│       ├── core/                  # @aaxis-acce-b2b/services-core
│       │   ├── service/           # Workflow service (Medusa abstraction)
│       │   ├── registry/          # Workflow registry
│       │   └── types/             # Workflow type definitions
│       ├── product/               # @aaxis-acce-b2b/services-product
│       │   ├── workflows/         # Product workflows
│       │   │   ├── workflows/     # Product workflows
│       │   │   └── steps/         # Product steps
│       │   └── types/             # Product workflow types
│       └── custom/                # @aaxis-acce-b2b/services-custom
│           ├── workflows/         # Custom business workflows
│           │   ├── workflows/     # Custom workflows
│           │   └── steps/         # Custom steps
│           └── types/             # Custom workflow types
├── tools/
│   ├── docker/                    # Docker configurations
│   └── scripts/                   # Build and deployment scripts
├── cli/
├── pnpm-workspace.yaml           # pnpm workspace configuration
├── package.json                  # Root package.json
└── docker-compose.yml           # Local development environment
```

### Package Naming Conventions

The package naming follows a consistent scoped approach: `@aaxis-acce-b2b/{domain}-{function}`

**Domain Groups:**
- **shared-***: Common utilities and types used across all applications
- **platform-***: Commerce platform integrations and abstractions
- **storefront-***: Frontend storefront-specific packages
- **admin-***: Admin frontend-specific packages  
- **services-***: Business workflow services and orchestration
- **tools-***: Backend tools utilities and common functionality
- **authorization**: Access control and permission management (future)

**Examples:**
```json
{
  "name": "@aaxis-acce-b2b/shared-types",
  "name": "@aaxis-acce-b2b/platform-core",
  "name": "@aaxis-acce-b2b/platform-commercetools-core", 
  "name": "@aaxis-acce-b2b/platform-commercetools-product",
  "name": "@aaxis-acce-b2b/storefront-components",
  "name": "@aaxis-acce-b2b/storefront-hooks",
  "name": "@aaxis-acce-b2b/admin-utils",
  "name": "@aaxis-acce-b2b/admin-hooks",
  "name": "@aaxis-acce-b2b/services-core",
  "name": "@aaxis-acce-b2b/services-product",
  "name": "@aaxis-acce-b2b/tools-logging"
}
```

### Package Organization Benefits

This domain-based organization provides:
- **Clear Boundaries**: Each domain has its own namespace and clear responsibilities
- **Scalable Structure**: Large domains can be further subdivided without confusion
- **Easy Discovery**: Developers can quickly find relevant packages by domain
- **Independent Versioning**: Each package can be versioned and updated independently
- **Logical Grouping**: Related functionality is co-located within domain boundaries

## Multi-Language and Multi-Theme Architecture

### Internationalization (i18n) Design

The system implements comprehensive internationalization support across both storefront and admin applications using Next.js built-in i18n capabilities combined with a centralized translation management system. The system uses static translation files without automatic translation functionality, requiring all translations to be manually created and maintained.

```mermaid
graph TB
    subgraph "Frontend Applications"
        SF[Storefront App]
        AF[Admin Frontend]
    end
    
    subgraph "Internationalization Layer"
        I18N_PROVIDER["i18n Provider"]
        LANG_DETECTOR["Language Detector"]
        LANG_SWITCHER["Language Switcher Component"]
    end
    
    subgraph "Translation Management"
        TRANS_STORE["Translation Store"]
        FALLBACK["Fallback Handler"]
        LOCALE_FORMAT["Locale Formatter"]
    end
    
    subgraph "Translation Sources"
        JSON_FILES["Static JSON Translation Files\n(Primary Source)"]
        REMOTE_API["Remote Translation API\n(Future - Not Implemented)"]
        CMS["Content Management System\n(Future - Not Implemented)"]
    end
    
    subgraph "Shared i18n Packages"
        I18N_TYPES["i18n Types\n@aaxis-acce-b2b/shared-i18n-types"]
        I18N_UTILS["i18n Utils\n@aaxis-acce-b2b/shared-i18n-utils"]
        SF_I18N["Storefront i18n\n@aaxis-acce-b2b/storefront-i18n"]
        ADMIN_I18N["Admin i18n\n@aaxis-acce-b2b/admin-i18n"]
    end
    
    %% Application Dependencies
    SF --> I18N_PROVIDER
    AF --> I18N_PROVIDER
    
    %% i18n Provider Dependencies
    I18N_PROVIDER --> LANG_DETECTOR
    I18N_PROVIDER --> TRANS_STORE
    I18N_PROVIDER --> FALLBACK
    I18N_PROVIDER --> LOCALE_FORMAT
    
    %% Translation Store Dependencies
    TRANS_STORE --> JSON_FILES
    TRANS_STORE -.-> REMOTE_API
    TRANS_STORE -.-> CMS
    
    %% Component Dependencies
    SF --> LANG_SWITCHER
    AF --> LANG_SWITCHER
    LANG_SWITCHER --> I18N_PROVIDER
    
    %% Package Dependencies
    SF --> SF_I18N
    AF --> ADMIN_I18N
    SF_I18N --> I18N_TYPES
    SF_I18N --> I18N_UTILS
    ADMIN_I18N --> I18N_TYPES
    ADMIN_I18N --> I18N_UTILS
    
    %% Styling
    classDef frontend fill:#e1f5fe
    classDef i18n fill:#f3e5f5
    classDef translation fill:#fff3e0
    classDef source fill:#ffebee
    classDef package fill:#e8f5e8
    
    class SF,AF frontend
    class I18N_PROVIDER,LANG_DETECTOR,LANG_SWITCHER i18n
    class TRANS_STORE,FALLBACK,LOCALE_FORMAT translation
    class JSON_FILES,REMOTE_API,CMS source
    class I18N_TYPES,I18N_UTILS,SF_I18N,ADMIN_I18N package
```

#### Language Detection and Switching Flow

```mermaid
sequenceDiagram
    participant User as User
    participant App as Next.js App
    participant LD as Language Detector
    participant LS as Language Switcher
    participant TS as Translation Store
    participant Storage as Local Storage
    participant Browser as Browser API
    
    Note over User,Browser: Initial Language Detection
    
    User->>+App: Access Application
    App->>+LD: detectLanguage()
    
    LD->>Storage: getStoredLanguage()
    alt Language stored
        Storage-->>LD: storedLanguage
    else No stored language
        LD->>Browser: navigator.language
        Browser-->>LD: browserLanguage
    end
    
    LD-->>-App: detectedLanguage
    
    App->>+TS: loadTranslations(detectedLanguage)
    TS-->>-App: translations
    
    App-->>-User: Rendered content in detected language
    
    Note over User,Browser: Language Switching
    
    User->>+LS: selectLanguage(newLanguage)
    LS->>Storage: setLanguage(newLanguage)
    Storage-->>LS: stored
    
    LS->>+TS: loadTranslations(newLanguage)
    TS-->>-LS: newTranslations
    
    LS->>App: updateLanguage(newLanguage, newTranslations)
    App-->>User: Re-render content in new language
    LS-->>-User: Language switched confirmation
    
    Note over User,Browser: Fallback Handling
    
    User->>App: Request content
    App->>+TS: getTranslation(key, currentLanguage)
    
    alt Translation exists
        TS-->>-App: translation
    else Translation missing
        TS->>TS: getFallbackTranslation(key, fallbackLanguage)
        alt Fallback exists
            TS-->>App: fallbackTranslation
        else No fallback
            TS-->>App: key (as fallback)
        end
    end
    
    App-->>User: Display content with appropriate translation
```

### Theme Management Architecture

The system implements a flexible theming system that supports multiple visual themes with real-time switching capabilities using CSS custom properties and Tailwind CSS configuration.

```mermaid
graph TB
    %% Frontend Applications
    subgraph Frontend_Applications [Frontend Applications]
        SF[Storefront App]
        AF[Admin Frontend]
    end

    %% Theme Management Layer
    subgraph Theme_Management_Layer [Theme Management Layer]
        THEME_PROVIDER[Theme Provider]
        THEME_DETECTOR[Theme Detector]
        THEME_SWITCHER[Theme Switcher Component]
    end

    %% Theme Configuration
    subgraph Theme_Configuration [Theme Configuration]
        THEME_STORE[Theme Store]
        THEME_REGISTRY[Theme Registry]
        CSS_VARS[CSS Custom Properties]
    end

    %% Theme Definitions
    subgraph Theme_Definitions [Theme Definitions]
        LIGHT_THEME[Light Theme]
        DARK_THEME[Dark Theme]
        CUSTOM_THEMES["Custom Themes (Future)"]
    end

    %% Styling Infrastructure
    subgraph Styling_Infrastructure [Styling Infrastructure]
        TAILWIND_CONFIG[Tailwind Config]
        CSS_FRAMEWORK[CSS Framework]
        COMPONENT_STYLES[Component Styles]
    end

    %% Shared Theme Packages
    subgraph Shared_Theme_Packages [Shared Theme Packages]
        THEME_TYPES["Theme Types<br>@aaxis-acce-b2b/shared-theme-types"]
        THEME_UTILS["Theme Utils<br>@aaxis-acce-b2b/shared-theme-utils"]
        SF_THEMES["Storefront Themes<br>@aaxis-acce-b2b/storefront-themes"]
        ADMIN_THEMES["Admin Themes<br>@aaxis-acce-b2b/admin-themes"]
    end

    %% Application Dependencies
    SF --> THEME_PROVIDER
    AF --> THEME_PROVIDER

    %% Theme Provider Dependencies
    THEME_PROVIDER --> THEME_DETECTOR
    THEME_PROVIDER --> THEME_STORE
    THEME_PROVIDER --> CSS_VARS

    %% Theme Store Dependencies
    THEME_STORE --> THEME_REGISTRY
    THEME_REGISTRY --> LIGHT_THEME
    THEME_REGISTRY --> DARK_THEME
    THEME_REGISTRY -.-> CUSTOM_THEMES

    %% Component Dependencies
    SF --> THEME_SWITCHER
    AF --> THEME_SWITCHER
    THEME_SWITCHER --> THEME_PROVIDER

    %% Styling Dependencies
    THEME_PROVIDER --> TAILWIND_CONFIG
    TAILWIND_CONFIG --> CSS_FRAMEWORK
    CSS_FRAMEWORK --> COMPONENT_STYLES

    %% Package Dependencies
    SF --> SF_THEMES
    AF --> ADMIN_THEMES
    SF_THEMES --> THEME_TYPES
    SF_THEMES --> THEME_UTILS
    ADMIN_THEMES --> THEME_TYPES
    ADMIN_THEMES --> THEME_UTILS

    %% Styling
    classDef frontend fill:#e1f5fe
    classDef theme fill:#f3e5f5
    classDef config fill:#fff3e0
    classDef definition fill:#ffebee
    classDef styling fill:#e8f5e8
    classDef package fill:#f0f4c3

    class SF,AF frontend
    class THEME_PROVIDER,THEME_DETECTOR,THEME_SWITCHER theme
    class THEME_STORE,THEME_REGISTRY,CSS_VARS config
    class LIGHT_THEME,DARK_THEME,CUSTOM_THEMES definition
    class TAILWIND_CONFIG,CSS_FRAMEWORK,COMPONENT_STYLES styling
    class THEME_TYPES,THEME_UTILS,SF_THEMES,ADMIN_THEMES package
```

#### Theme Detection and Switching Flow

```mermaid
sequenceDiagram
    participant User as User
    participant App as Next.js App
    participant TD as Theme Detector
    participant TS as Theme Switcher
    participant Store as Theme Store
    participant Storage as Local Storage
    participant System as System Preferences
    participant CSS as CSS Variables
    
    Note over User,CSS: Initial Theme Detection
    
    User->>+App: Access Application
    App->>+TD: detectTheme()
    
    TD->>Storage: getStoredTheme()
    alt Theme stored
        Storage-->>TD: storedTheme
    else No stored theme
        TD->>System: window.matchMedia('(prefers-color-scheme: dark)')
        System-->>TD: systemPreference
    end
    
    TD-->>-App: detectedTheme
    
    App->>+Store: loadTheme(detectedTheme)
    Store->>CSS: applyThemeVariables(themeConfig)
    CSS-->>Store: applied
    Store-->>-App: themeLoaded
    
    App-->>-User: Rendered content with detected theme
    
    Note over User,CSS: Theme Switching
    
    User->>+TS: selectTheme(newTheme)
    TS->>Storage: setTheme(newTheme)
    Storage-->>TS: stored
    
    TS->>+Store: loadTheme(newTheme)
    Store->>CSS: applyThemeVariables(newThemeConfig)
    CSS-->>Store: applied
    Store-->>-TS: themeLoaded
    
    TS->>App: updateTheme(newTheme)
    App-->>User: Re-render content with new theme
    TS-->>-User: Theme switched confirmation
    
    Note over User,CSS: System Theme Change Detection
    
    System->>App: Theme preference changed
    App->>+TD: handleSystemThemeChange()
    
    alt User has manual theme preference
        TD-->>-App: Keep current theme
    else User follows system preference
        TD->>+Store: loadTheme(systemTheme)
        Store->>CSS: applyThemeVariables(systemThemeConfig)
        CSS-->>Store: applied
        Store-->>-TD: themeLoaded
        TD-->>App: Theme updated to match system
        App-->>User: Content updated with system theme
    end
```

### pnpm Workspace Configuration

The `pnpm-workspace.yaml` configuration supports the domain-based package structure:

```yaml
packages:
  # Applications
  - 'apps/*'
  
  # Domain-based packages
  - 'packages/shared/*'
  - 'packages/platform/*'
  - 'packages/platform/commercetools/*'
  - 'packages/storefront/*'
  - 'packages/admin/*'
  - 'packages/services/*'
  - 'packages/tools/*'
  - 'packages/authorization'
  
  # Development tools
  - 'tools/*'
  
  # CLI tools (future)
  - 'cli/*'
```

**Package.json Example** for domain packages:

```json
{
  "name": "@aaxis-acce-b2b/platform-commercetools-product",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "@aaxis-acce-b2b/platform-core": "workspace:*",
    "@aaxis-acce-b2b/platform-commercetools-core": "workspace:*",
    "@aaxis-acce-b2b/shared-types": "workspace:*",
    "@commercetools/sdk-client-v2": "^2.0.0"
  },
  "devDependencies": {
    "@aaxis-acce-b2b/shared-config": "workspace:*"
  }
}
```

**Design Rationale**: This structure enables:
- **Independent Development**: Each application/service can be developed independently
- **Shared Code Reuse**: Common functionality is centralized in shared packages
- **Efficient Dependency Management**: pnpm workspaces optimize package installation and linking
- **Clear Boundaries**: Explicit separation between frontend, backend, and shared code

## Components and Interfaces

### Core System Components

The system is composed of several key components that work together to provide a comprehensive e-commerce platform:

#### Frontend Applications
- **Storefront Application**: Customer-facing Next.js application for product browsing and purchasing
- **Admin Frontend**: Management interface built with Next.js, Tailwind CSS, and shadcn/ui components

#### Backend Services
- **BFF Service**: Backend for Frontend service providing GraphQL API optimized for storefront needs
- **Admin Service**: Backend service providing GraphQL API optimized for administrative operations

#### Platform Abstraction Layer
- **Platform Core**: Abstract interfaces defining commerce platform contracts
- **Platform Factory**: Factory pattern implementation for creating platform-specific adapters
- **Platform Adapters**: Platform-specific implementations (commercetools, BigCommerce, Shopify)

#### Shared Infrastructure
- **Workflow Engine**: Orchestrates complex business operations with built-in compensation
- **Validation Framework**: Zod-based input validation and data sanitization
- **Authentication & Authorization**: JWT-based security with role-based access control
- **Caching Layer**: Redis-based caching for performance optimization
- **Logging & Tracing**: Distributed observability with correlation tracking

### Interface Definitions

#### Platform Adapter Interface
```typescript
interface ProductAdapter {
  getProduct(id: string): Promise<Product>;
  queryProducts(params: ProductQueryParams): Promise<ProductPagedResult>;
  createProduct(draft: ProductDraft): Promise<Product>;
  updateProduct(id: string, actions: ProductUpdateAction[]): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
}
```

#### Workflow Service Interface
```typescript
interface WorkflowService {
  executeWorkflow<T>(workflowId: string, input: any): Promise<WorkflowResult<T>>;
  registerWorkflow(workflow: WorkflowDefinition): void;
  getWorkflowStatus(executionId: string): Promise<WorkflowStatus>;
}
```

#### Data Transformation Interface
```typescript
interface DataMapper<TCommon, TPlatform> {
  mapToCommonFormat(platformData: TPlatform): TCommon;
  mapToPlatformFormat(commonData: TCommon): TPlatform;
}
```

#### Internationalization Interfaces
```typescript
interface I18nProvider {
  currentLanguage: string;
  availableLanguages: string[];
  t(key: string, params?: Record<string, any>): string;
  changeLanguage(language: string): Promise<void>;
  detectLanguage(): string;
}

interface TranslationStore {
  loadTranslations(language: string): Promise<TranslationData>;
  getTranslation(key: string, language: string): string | null;
  getFallbackTranslation(key: string): string;
  addTranslations(language: string, translations: TranslationData): void;
}

interface LanguageDetector {
  detectFromStorage(): string | null;
  detectFromBrowser(): string;
  detectFromSystem(): string;
  getPreferredLanguage(): string;
}
```

#### Theme Management Interfaces
```typescript
interface ThemeProvider {
  currentTheme: string;
  availableThemes: string[];
  themeConfig: ThemeConfig;
  changeTheme(theme: string): void;
  detectTheme(): string;
}

interface ThemeStore {
  loadTheme(theme: string): ThemeConfig;
  registerTheme(theme: string, config: ThemeConfig): void;
  getThemeConfig(theme: string): ThemeConfig | null;
  applyTheme(config: ThemeConfig): void;
}

interface ThemeDetector {
  detectFromStorage(): string | null;
  detectFromSystem(): 'light' | 'dark';
  getPreferredTheme(): string;
  watchSystemTheme(callback: (theme: string) => void): void;
}
```

## Commerce Platform Integration Architecture

### Platform Abstraction Layer Structure

The commerce platform integrations are organized as shared packages that provide a unified interface for different e-commerce platforms. This architecture enables configuration-based platform switching without code changes in the consuming services.

```mermaid
graph TB
    subgraph "Applications Layer"
        BFF[BFF Service]
        ADMIN[Admin Service]
    end
    
    subgraph "Commerce Abstraction Layer"
        FACTORY["Commerce Factory<br/>@aaxis-acce-b2b/platform-factory"]
        CORE["Platform Core<br/>@aaxis-acce-b2b/platform-core"]
    end
    
    subgraph "Workflow Abstraction Layer"
        WF_SERVICE["Workflow Service<br/>@aaxis-acce-b2b/services-core"]
        WF_REGISTRY["Workflow Registry"]
    end
    
    subgraph "Platform Adapters"
        CT_ADAPTER["commercetools Product Adapter<br/>@aaxis-acce-b2b/platform-commercetools"]
        BC_ADAPTER["BigCommerce Adapter<br/>@aaxis-acce-b2b/platform-bigcommerce<br/>(Future)"]
        SH_ADAPTER["Shopify Adapter<br/>@aaxis-acce-b2b/platform-shopify<br/>(Future)"]
    end
    
    subgraph "Medusa Workflow Engine"
        MW["Medusa Workflows"]
        MS["Medusa Steps"]
        ME["Medusa Engine"]
    end
    
    subgraph "External Platforms"
        CT_API["commercetools API"]
        BC_API["BigCommerce API"]
        SH_API["Shopify API"]
    end
    
    %% Application Dependencies
    BFF --> FACTORY
    ADMIN --> FACTORY
    
    %% Factory Dependencies
    FACTORY --> CORE
    FACTORY --> CT_ADAPTER
    FACTORY -.-> BC_ADAPTER
    FACTORY -.-> SH_ADAPTER
    
    %% Adapter Dependencies
    CT_ADAPTER --> CORE
    CT_ADAPTER --> WF_SERVICE
    BC_ADAPTER --> CORE
    SH_ADAPTER --> CORE
    
    %% Workflow Service Dependencies
    WF_SERVICE --> WF_REGISTRY
    WF_SERVICE --> MW
    
    %% Medusa Dependencies
    MW --> MS
    MW --> ME
    
    %% External API Dependencies
    MS --> CT_API
    MS --> BC_API
    MS --> SH_API
```


### Commerce Integration Sequence Diagram

```mermaid
sequenceDiagram
    participant Client as Client Application
    participant CA as Commerce Adapter
    participant AM as Auth Manager
    participant CM as Config Manager
    participant DM as Data Mapper
    participant WE as Workflow Engine
    participant WF as Workflow
    participant VS as Validation Service
    participant ST as Step
    participant PC as Platform Client
    participant API as Platform API
    participant Cache as Cache Service
    
    Note over Client,Cache: Product Creation Flow
    
    Client->>+CA: createProduct(productDraft)
    
    Note over CA: Initialize Platform Client
    CA->>CM: getConfiguration()
    CM-->>CA: config
    CA->>PC: new PlatformClient(authManager, configManager)
    
    Note over CA: Transform Input Data
    CA->>+DM: mapToPlatformFormat(productDraft)
    DM-->>-CA: platformDraft
    
    Note over CA: Execute Business Workflow
    CA->>+WE: run(createProductWorkflow, {platformDraft, platformClient})
    
    WE->>+WF: execute(input)
    
    Note over WF: Validate Business Logic
    WF->>+VS: validateProductDraft(platformDraft)
    VS-->>-WF: validation result
    
    Note over WF: Execute Steps
    WF->>+ST: createProductStep(platformDraft, platformClient)
    
    Note over ST: Make API Call
    ST->>+PC: createProduct(platformDraft)
    Note over PC: Check token validity, refresh if needed
    alt Token expired or missing
        PC->>AM: getValidToken()
        AM-->>PC: freshToken
    end
    PC->>+API: POST /products (with auth)
    API-->>-PC: platformProduct
    PC-->>-ST: platformProduct
    
    ST-->>-WF: StepResponse(platformProduct)
    WF-->>-WE: WorkflowResponse(platformProduct)
    WE-->>-CA: {result: platformProduct}
    
    Note over CA: Transform Output Data
    CA->>+DM: mapToCommonFormat(platformProduct)
    DM-->>-CA: commonProduct
    
    Note over CA: Cache Result (Optional)
    CA->>Cache: set(productId, commonProduct)
    Cache-->>CA: cached
    
    CA-->>-Client: commonProduct
    
    Note over Client,Cache: Error Scenario with Compensation
    
    Client->>+CA: createProduct(invalidDraft)
    CA->>+DM: mapToPlatformFormat(invalidDraft)
    DM-->>-CA: platformDraft
    CA->>+WE: run(createProductWorkflow, {platformDraft, platformClient})
    WE->>+WF: execute(input)
    WF->>+VS: validateProductDraft(platformDraft)
    VS-->>-WF: validation error
    
    Note over WF: Validation Failed - No Steps Executed
    WF-->>-WE: WorkflowError(validation failed)
    WE-->>-CA: {error: validation failed}
    CA-->>-Client: ValidationError
    
    Note over Client,Cache: API Failure with Compensation
    
    Client->>+CA: createProduct(validDraft)
    CA->>DM: mapToPlatformFormat(validDraft)
    CA->>+WE: run(createProductWorkflow, {platformDraft, platformClient})
    WE->>+WF: execute(input)
    WF->>VS: validateProductDraft(platformDraft)
    WF->>+ST: createProductStep(platformDraft, platformClient)
    ST->>+PC: createProduct(platformDraft)
    PC->>+API: POST /products
    API-->>-PC: API Error (500)
    PC-->>-ST: PlatformError
    
    Note over ST: Step Failed - Execute Compensation
    ST->>ST: executeCompensation()
    ST-->>-WF: StepError(API failed)
    
    Note over WF: Workflow Failed - Rollback
    WF->>WF: rollbackExecutedSteps()
    WF-->>-WE: WorkflowError(step failed)
    WE-->>-CA: {error: step failed}
    CA-->>-Client: PlatformError
```

### Commerce Platform Package Structure

#### Separation of Concerns Architecture

Each platform integration follows a layered architecture with clear separation of cross-cutting concerns:

```mermaid
graph TD
    subgraph "Platform Integration Architecture"
        subgraph "Orchestration Layer"
            WORKFLOWS[Platform Workflows]
            STEPS[Platform Steps]
        end
        
        subgraph "Business Logic Layer"
            CA[Commerce Adapter]
        end
        
        subgraph "Data Transformation Layer"
            MAPPERS[Data Mappers]
            VALID[Validation Service]
        end
        
        subgraph "Platform Integration Layer"
            PLATFORM_CLIENT[Platform Client]
            CACHE[Caching Service]
        end
        
        subgraph "Internal Services Layer"
            AUTH[Authentication Manager]
            CONFIG[Configuration Manager]
            ERROR[Error Handler]
        end
        
        subgraph "External Systems"
            API[Platform API]
        end
        
        %% Business Logic Dependencies
        CA --> WORKFLOWS
        
        %% Orchestration Dependencies
        WORKFLOWS --> STEPS
        
        %% Business Logic Dependencies
        CA --> MAPPERS
        
        %% Orchestration Dependencies
        WORKFLOWS --> VALID
        
        %% Step Dependencies (Atomic Operations)
        STEPS --> PLATFORM_CLIENT
        
        %% Commerce Adapter Dependencies
        CA --> AUTH
        CA --> CONFIG
        
        %% Platform Client Dependencies (Provided by Adapter)
        CA --> PLATFORM_CLIENT
        
        %% External Dependencies
        PLATFORM_CLIENT --> API
        
        %% Optional Dependencies (as needed)
        CA -.-> CACHE
        STEPS -.-> CACHE
        PLATFORM_CLIENT -.-> ERROR
    end
```

**Component Responsibilities:**

- **Commerce Adapter**: High-level business interface that manages authentication, configuration, data transformation, and workflow execution
- **Workflows**: Orchestrate multiple Steps and handle business validation
- **Steps**: Atomic API operations that use Platform Client for communication
- **Platform Client**: Pure communication layer with external platform API (receives auth/config from adapter)
- **Data Mappers**: Transform data between platform format and common format (used by Commerce Adapter)
- **Validation Service**: Validates business logic and inputs (used by Workflows)
- **Authentication Manager**: Handles OAuth flows and token management (managed by Commerce Adapter)
- **Configuration Manager**: Provides platform-specific configuration (managed by Commerce Adapter)
- **Cache Service**: Optional caching functionality (used as needed by Adapter/Steps)
- **Error Handler**: Optional error transformation (used as needed by Platform Client)

**Design Principles:**
- **Proper Separation**: Data transformation at adapter level, validation at workflow level
- **Atomic Operations**: Steps focus purely on API operations
- **Optional Dependencies**: Cache and error handling used only when needed
- **Clean Interfaces**: Each layer has clear responsibilities and boundaries

### Platform Abstraction Layer

The platform abstraction layer provides a unified interface for different e-commerce platforms through a factory pattern and adapter architecture.

#### Core Platform Packages

**@aaxis-acce-b2b/platform-core**
- Defines abstract interfaces for commerce operations
- Contains common data models and error definitions
- Provides base contracts that all platform adapters must implement

**@aaxis-acce-b2b/platform-factory**
- Implements factory pattern for creating platform-specific adapters
- Handles configuration-based platform selection
- Manages adapter lifecycle and dependency injection

**@aaxis-acce-b2b/platform-commercetools**
- commercetools-specific adapter implementation
- Handles OAuth 2.0 authentication and API communication
- Provides data transformation between commercetools and common formats

#### Platform Selection Strategy

Platform selection is handled through environment-based configuration:

```typescript
interface CommerceConfig {
  platform: 'commercetools' | 'bigcommerce' | 'shopify';
  config: PlatformSpecificConfig;
}
```

**Configuration Sources:**
- Environment variables for platform selection
- Platform-specific configuration (credentials, endpoints)
- Feature flags for gradual platform migration
- Runtime platform switching capabilities

#### Data Transformation Architecture

Each platform adapter includes data mappers that transform between:
- **Common Format**: Standardized data models used across the application
- **Platform Format**: Platform-specific data structures and API formats

**Transformation Responsibilities:**
- Field mapping and data structure conversion
- Validation and sanitization of transformed data
- Caching of transformation results for performance
- Error handling for transformation failures

### Workflow Integration Architecture

Platform adapters integrate with the workflow system to provide robust transaction management and compensation capabilities.

#### Workflow Integration Strategy

**Workflow Service Abstraction**
- Platform adapters delegate complex operations to workflow service
- Workflows handle multi-step operations with built-in compensation
- Clean separation between business logic and platform communication

**Workflow Organization**
- **Platform-Specific Workflows**: Handle platform API patterns and data transformations
- **Business Workflows**: Orchestrate multiple platform adapters or custom business logic
- **Compensation Workflows**: Automatic rollback when operations fail

**Integration Benefits**
- **Automatic Rollback**: Built-in compensation when operations fail
- **Platform Independence**: Services don't depend on specific platform implementations
- **Configuration-Based Switching**: Platform selection through factory pattern
- **Feature-Specific Adapters**: Focused adapters for each business domain (product only in demo)
- **Built-in Rollback**: Automatic compensation when operations fail
- **Type Safety**: Strong typing across all platform implementations
- **Testability**: Easy mocking of platform adapters for testing
#### Workflow Organization Clarification

The system has two types of workflows to avoid confusion:

1. **Platform-Specific Workflows** (in `@aaxis-acce-b2b/platform-commercetools-product/workflows/`):
   - Workflows that are specific to commercetools API patterns
   - Handle commercetools-specific data transformations and API calls
   - Example: `create-commercetools-product-workflow`

2. **General Business Workflows** (in `@aaxis-acce-b2b/services-product/`):
   - Platform-agnostic business workflows
   - Orchestrate multiple platform adapters or custom business logic
   - Example: `create-product-with-categories-workflow` (future)

For the **product demo**, we focus on platform-specific workflows within the commercetools package to keep the implementation simple and focused.

### Service Architecture Pattern

Each service follows a layered architecture with Medusa workflow integration:

```mermaid
graph TD
    subgraph "GraphQL API Layer"
        GQL["GraphQL Schema & Resolvers"]
        AUTH["Authentication & Authorization"]
        VALID["Input Validation - Zod"]
        RATE["Rate Limiting & Complexity Analysis"]
    end
    
    subgraph "Business Logic Layer"
        RESOLV["GraphQL Resolvers"]
        SERV["Business Services"]
        CUSTOM["Custom Business Logic"]
    end
    
    subgraph "Integration Layer"
        ADAPT["Platform Adapters"]
        WF_SERVICE["Workflow Service"]
        CACHE["Caching Layer - Redis"]
    end
    
    subgraph "Medusa Workflow Layer"
        MW["Medusa Workflows"]
        MS["Medusa Steps"]
        COMP["Automatic Compensation"]
    end
    
    subgraph "External Systems"
        COMMERCE["Commerce Platforms"]
        EXT_DB["External Databases"]
    end
    
    %% API Layer Dependencies
    GQL --> RESOLV
    AUTH --> RESOLV
    VALID --> RESOLV
    RATE --> RESOLV
    
    %% Business Logic Dependencies
    RESOLV --> SERV
    SERV --> CUSTOM
    
    %% Integration Layer Dependencies
    SERV --> ADAPT
    SERV --> CACHE
    ADAPT --> WF_SERVICE
    
    %% Workflow Dependencies
    WF_SERVICE --> MW
    MW --> MS
    MS --> COMP
    
    %% External Dependencies
    MS --> COMMERCE
    CUSTOM --> EXT_DB
```

**Key Architecture Benefits:**
- **Clean Separation**: Each layer has distinct responsibilities
- **Medusa Integration**: Workflows handle complex operations with built-in compensation
- **Platform Abstraction**: Adapters provide consistent interface to different commerce platforms
- **Automatic Rollback**: Medusa's compensation mechanism handles failures automatically
- **Testability**: Each layer can be tested independently with clear interfaces

## Frontend Applications

### Storefront Application Architecture

**Purpose**: Customer-facing shopping experience optimized for performance and SEO

**Key Design Decisions:**
- **Next.js Framework**: Server-side rendering for optimal performance and SEO
- **GraphQL Integration**: Consumes BFF service APIs for all data needs
- **Responsive Design**: Mobile-first approach with responsive layouts
- **Independent Deployment**: Can be deployed separately from backend services

**Architecture:**
```mermaid
graph TD
    subgraph "Storefront Application"
        PAGES[Next.js Pages]
        COMPONENTS[React Components]
        GRAPHQL_CLIENT[GraphQL Client]
        SSR[Server-Side Rendering]
    end
    
    subgraph "BFF Service"
        BFF_API[GraphQL API]
    end
    
    PAGES --> COMPONENTS
    COMPONENTS --> GRAPHQL_CLIENT
    SSR --> GRAPHQL_CLIENT
    GRAPHQL_CLIENT --> BFF_API
```

**Technical Stack:**
- **Framework**: Next.js with TypeScript
- **GraphQL Client**: Apollo Client for state management and caching
- **Styling**: Modern CSS solution (CSS Modules or Styled Components)
- **State Management**: React Context with Apollo Client cache
- **Build Optimization**: Next.js built-in bundler with performance optimizations

### Admin Frontend Application Architecture

**Purpose**: Comprehensive management interface for e-commerce operations

**Key Design Decisions:**
- **Modern UI Framework**: shadcn/ui component library for consistent design system
- **Utility-First Styling**: Tailwind CSS for rapid development and maintainability
- **Admin-Optimized Workflows**: Specialized interfaces for management tasks and bulk operations
- **Secure Authentication**: JWT-based authentication with role-based access control

**Architecture:**
```mermaid
graph TD
    subgraph "Admin Frontend"
        ADMIN_PAGES[Admin Pages]
        ADMIN_COMPONENTS[shadcn/ui Components]
        ADMIN_CLIENT[GraphQL Client]
        AUTH[Authentication Layer]
    end
    
    subgraph "Admin Service"
        ADMIN_API[GraphQL API]
    end
    
    ADMIN_PAGES --> ADMIN_COMPONENTS
    ADMIN_COMPONENTS --> ADMIN_CLIENT
    AUTH --> ADMIN_CLIENT
    ADMIN_CLIENT --> ADMIN_API
```

**Technical Stack:**
- **Framework**: Next.js with TypeScript
- **UI Components**: shadcn/ui component library
- **Styling**: Tailwind CSS utility framework
- **GraphQL Client**: Apollo Client for data management
- **Authentication**: Secure JWT implementation with session management
- **Form Management**: React Hook Form with Zod validation integration

## API Design

### GraphQL Schema Architecture

The GraphQL schemas are designed to be frontend-centric, optimizing for specific use cases while maintaining consistency across services.

#### Schema Design Principles

**BFF Service Schema (Storefront-Optimized)**
- Optimized for customer-facing operations (browsing, searching)
- Simplified data structures focused on presentation needs
- Performance-optimized queries with efficient field selection
- Customer-appropriate error handling and messaging


```graphql
# Product Management API (Demonstration Implementation)
type Query {
  # Product Operations
  product(id: ID!): Product
  products(
    filter: ProductFilterInput
    sort: ProductSortInput
    pagination: PaginationInput
  ): ProductConnection
  
  # Health Check
  health: HealthStatus
}

type Mutation {
  # Product Management
  createProduct(input: CreateProductInput!): Product
  updateProduct(id: ID!, input: UpdateProductInput!): Product
  deleteProduct(id: ID!): Boolean
}

# Product Types
type Product {
  id: ID!
  key: String
  name: LocalizedString!
  description: LocalizedString
  slug: LocalizedString!
  masterVariant: ProductVariant!
  variants: [ProductVariant!]!
  categories: [Category!]!
  images: [Image!]!
  prices: [Price!]!
  availability: ProductAvailability
  seo: SEOData
  createdAt: DateTime!
  lastModifiedAt: DateTime!
}

type ProductVariant {
  id: Int!
  sku: String
  key: String
  prices: [Price!]!
  images: [Image!]!
  attributes: [Attribute!]!
  availability: ProductVariantAvailability
}

# Supporting Types
type LocalizedString {
  locale: String!
  value: String!
}

type Price {
  value: Money!
  country: String
  validFrom: DateTime
  validUntil: DateTime
}

type Money {
  currencyCode: String!
  centAmount: Int!
  fractionDigits: Int!
}

# Input Types
input ProductFilterInput {
  name: String
  categories: [String!]
  priceRange: PriceRangeInput
  availability: Boolean
}

input CreateProductInput {
  key: String
  name: [LocalizedStringInput!]!
  description: [LocalizedStringInput!]
  slug: [LocalizedStringInput!]!
  masterVariant: ProductVariantDraftInput!
  variants: [ProductVariantDraftInput!]
  categories: [String!]
}

# Pagination and Connection Types
type ProductConnection {
  edges: [ProductEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type ProductEdge {
  node: Product!
  cursor: String!
}

type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}
```

**Admin Service Schema (Management-Optimized)**
- Extended data models with administrative metadata
- Bulk operation support for management workflows
- Detailed audit information and version tracking
- Administrative error details for troubleshooting

#### Key Schema Features

**Product Management API**
- CRUD operations for product lifecycle management
- Advanced filtering and pagination capabilities
- Localized content support for multi-language requirements
- Variant management with pricing and inventory integration

**Data Structure Design**
- Connection-based pagination following GraphQL best practices
- Localized string support for internationalization
- Money type with currency and precision handling
- Flexible attribute system for product customization

**Input Validation Integration**
- Zod schema validation at GraphQL input layer
- Structured error responses with field-level details
- Business rule validation before platform operations
- Sanitization and transformation of input data

```graphql

type Query {
  # Product Management
  products(
    filter: AdminProductFilterInput
    sort: ProductSortInput
    pagination: PaginationInput
  ): ProductConnection
  product(id: ID!): AdminProduct
  
  # Health Check
  health: HealthStatus
}

type Mutation {
  # Product Management
  createProduct(input: CreateProductInput!): AdminProduct
  updateProduct(id: ID!, input: UpdateProductInput!): AdminProduct
  publishProduct(id: ID!): AdminProduct
  unpublishProduct(id: ID!): AdminProduct
  deleteProduct(id: ID!): Boolean
}

# Admin-Optimized Types with Extended Information
type AdminProduct {
  id: ID!
  version: Int!
  key: String
  name: LocalizedString!
  description: LocalizedString
  slug: LocalizedString!
  masterVariant: AdminProductVariant!
  variants: [AdminProductVariant!]!
  categories: [Category!]!
  state: ProductState!
  createdAt: DateTime!
  lastModifiedAt: DateTime!
  lastModifiedBy: LastModifiedBy
  # Admin-specific fields
  inventoryTracking: InventoryTracking
  taxCategory: TaxCategory
  searchKeywords: [LocalizedString!]!
  metaTitle: LocalizedString
  metaDescription: LocalizedString
}

type AdminProductVariant {
  id: Int!
  sku: String
  key: String
  prices: [Price!]!
  images: [Image!]!
  attributes: [Attribute!]!
  availability: ProductVariantAvailability
  # Admin-specific fields
  inventoryEntries: [InventoryEntry!]!
  costs: [ProductVariantCost!]!
}

# Admin Input Types
input AdminProductFilterInput {
  name: String
  categories: [String!]
  state: ProductState
  createdAt: DateRangeInput
  lastModifiedAt: DateRangeInput
}

# Supporting Admin Types
type ProductState {
  initial: Boolean!
  transitions: [StateTransition!]!
}

type LastModifiedBy {
  id: String!
  type: String!
}

type InventoryTracking {
  trackInventory: Boolean!
  restockableInDays: Int
}
```

### Input Validation Framework

The system implements a comprehensive validation framework using Zod for schema validation, data transformation, and sanitization across all services.

#### Validation Architecture Strategy

```mermaid
graph TD
    subgraph "Validation Framework Architecture"
        GraphQLInput[GraphQL Input] --> ValidationMiddleware[Validation Middleware]
        ValidationMiddleware --> ZodSchemas[Zod Validation Schemas]
        ZodSchemas --> SharedValidation[Shared Validation Package]
        
        ValidationMiddleware --> ValidationResult{Validation Result}
        ValidationResult -->|Valid| DataTransformation[Data Transformation & Sanitization]
        ValidationResult -->|Invalid| ErrorFormatter[Error Formatter]
        
        DataTransformation --> ProcessRequest[Process Request]
        ErrorFormatter --> StructuredError[Structured Error Response]
        ProcessRequest --> OutputValidation[Output Validation]
        OutputValidation --> ResponseFormatter[Response Formatter]
        
        ValidationLogger[Validation Logger] -.-> ValidationMiddleware
        ValidationLogger -.-> ErrorFormatter
        ValidationLogger -.-> OutputValidation
    end
```

**Multi-Layer Validation Approach**
1. **Schema Validation**: Type checking, format validation, and data transformation using Zod
2. **Business Logic Validation**: Domain-specific rules and cross-field validation
3. **Output Validation**: Response data integrity and consistent error formatting

**Shared Validation Framework**
- **Common Schemas**: Shared Zod schemas across services for consistency
- **Validation Middleware**: NestJS integration for GraphQL input validation
- **Error Standardization**: Structured error responses with field-level details
- **Data Sanitization**: Input cleaning and normalization beyond basic validation

#### Validation Components

**Shared Validation Package** (`@aaxis-acce-b2b/shared-validation`)
- Common validation schemas for basic data types (email, currency, UUID)
- Reusable validation utilities and transformers
- Base validation patterns for commerce entities
- Shared error message definitions and formatting

**Service-Specific Validation**
- **BFF Service**: Validation schemas optimized for storefront operations
- **Admin Service**: Enhanced validation for administrative operations
- **Context-Aware Rules**: Validation based on user roles and permissions
- **Platform Integration**: Commerce platform-specific validation requirements

#### Data Integrity Requirements

**Input Format Standards**
- Product keys: Alphanumeric with hyphens/underscores, normalized to lowercase
- Localized content: ISO 639-1 locale codes, required in at least one locale
- Pricing data: Valid currency codes, positive amounts within platform limits
- File uploads: Size limits, filename sanitization, content type validation

**Business Rule Validation**
- Entity relationship validation (categories, product types)
- Platform capability constraints
- Cross-field validation rules
- Audit trail requirements for administrative operations



### Validation Flow Architecture

```mermaid
sequenceDiagram
    participant Client as Client Application
    participant GQL as GraphQL Resolver
    participant VM as Validation Middleware
    participant ZS as Zod Schema
    participant BL as Business Logic
    participant PA as Platform Adapter
    participant API as External API

    Note over Client,API: Input Validation & Processing Flow

    Client->>+GQL: Sends GraphQL Request with Input

    Note over GQL: Schema-level Type Validation
    GQL->>+VM: Pass Input for Validation
    VM->>+ZS: Apply Zod Schema Validation

    alt Validation Successful
        ZS-->>VM: Validated Data
        VM-->>GQL: Sanitized Input
        GQL->>+BL: Execute Business Logic
        BL->>+ZS: Validate Business Rules
        ZS-->>BL: Business Rules Validated
        BL->>+PA: Transform for Platform
        PA->>+ZS: Validate Platform Schema
        ZS-->>PA: Platform Data Validated
        PA->>+API: Send to External API
        API-->>PA: API Response
        PA-->>BL: Transformed Response
        BL-->>GQL: Business Result
        GQL-->>Client: Success Response

    else Validation Failed
        ZS-->>VM: Validation Error
        VM-->>GQL: Structured Validation Error
        GQL-->>Client: Error with Field Details
        VM->>VM: Log Validation Failure
    end
```

## Data Models

### Product Entity Relationships

```mermaid
erDiagram
    Product ||--o{ ProductVariant : contains
    Product ||--o{ Category : "belongs to"
    ProductVariant ||--o{ Price : has
    ProductVariant ||--o{ Image : has
    ProductVariant ||--o{ Attribute : has
    
    Category ||--o{ Product : contains
    Price ||--|| Money : "has value"
    
    Product ||--o{ CustomField : "may have"
    ProductVariant ||--o{ CustomField : "may have"
```

### Internationalization Data Models

```mermaid
erDiagram
    Application ||--o{ Language : supports
    Language ||--o{ TranslationNamespace : contains
    TranslationNamespace ||--o{ TranslationKey : contains
    TranslationKey ||--|| TranslationValue : has
    
    User ||--|| LanguagePreference : has
    LanguagePreference ||--|| Language : references
    
    LocalizedContent ||--o{ LocalizedString : contains
    LocalizedString ||--|| Language : "for language"
    
    Application {
        string id
        string name
        string defaultLanguage
        string[] supportedLanguages
    }
    
    Language {
        string code
        string name
        string nativeName
        string direction
        boolean isRTL
    }
    
    TranslationNamespace {
        string namespace
        string description
        date lastModified
    }
    
    TranslationKey {
        string key
        string description
        string context
        boolean isPlural
    }
    
    TranslationValue {
        string value
        string pluralForm
        date lastModified
    }
```

### Theme Management Data Models

```mermaid
erDiagram
    Application ||--o{ Theme : supports
    Theme ||--o{ ThemeVariable : contains
    ThemeVariable ||--|| VariableValue : has
    
    User ||--|| ThemePreference : has
    ThemePreference ||--|| Theme : references
    
    ComponentStyle ||--o{ ThemeVariable : uses
    
    Application {
        string id
        string name
        string defaultTheme
        string[] supportedThemes
    }
    
    Theme {
        string id
        string name
        string description
        string type
        boolean isDefault
        boolean isDark
    }
    
    ThemeVariable {
        string name
        string category
        string type
        string description
        string cssProperty
    }
    
    VariableValue {
        string value
        string unit
        string fallback
    }
    
    ComponentStyle {
        string component
        string selector
        string[] dependencies
    }
```

### Data Model Architecture Strategy

The system uses a **two-level data model architecture** to balance platform abstraction with platform-specific capabilities:

#### Common Data Models (Platform-Agnostic)
- **Purpose**: Unified interface for all business logic operations
- **Location**: Defined in `@aaxis-acce-b2b/platform-core`
- **Key Entities**: Product, ProductVariant, Price, Category, LocalizedString
- **Features**: Version control, localization support, custom fields, SEO metadata

#### Platform-Specific Data Models
- **Purpose**: Raw data structures from each platform's API
- **Usage**: Internal to platform adapters for API communication
- **Scope**: Platform-native formats (commercetools, BigCommerce, Shopify)
- **Benefits**: Full platform feature access, optimized API integration

#### Data Transformation Strategy

**Data Mappers** handle bidirectional transformation between platform-specific and common models:
- **Common → Platform**: For API requests and operations
- **Platform → Common**: For API responses and business logic integration
- **Validation**: Ensure data integrity during transformation
- **Caching**: Optimize repeated transformation operations

**Architecture Benefits:**
- **Platform Independence**: Business logic isolated from platform specifics
- **Type Safety**: Strong typing at both abstraction levels
- **Extensibility**: Easy addition of new commerce platforms
- **Optimization**: Platform-specific performance optimizations possible

#### Level 1: Common Data Models (Platform-Agnostic)

These are defined in `@aaxis-acce-b2b/platform-core` and provide a unified interface that all business logic works with:

```typescript
// Common data models - what business logic sees
interface Product {
  id: string;
  version?: number; // For optimistic concurrency control
  key?: string;
  name: LocalizedString;
  description?: LocalizedString;
  slug: LocalizedString;
  masterVariant: ProductVariant;
  variants: ProductVariant[];
  categories: CategoryReference[];
  images: Image[];
  prices: Price[];
  availability?: ProductAvailability;
  seo?: SEOData;
  customFields?: CustomField[];
  createdAt: Date;
  lastModifiedAt: Date;
}

interface ProductVariant {
  id: number;
  sku?: string;
  key?: string;
  prices: Price[];
  images: Image[];
  attributes: Attribute[];
  availability?: ProductVariantAvailability;
  customFields?: CustomField[];
}

// Platform capability detection
interface PlatformFeatures {
  productManagement: boolean;
  customFields: boolean;
  multiCurrency: boolean;
  inventoryTracking: boolean;
  b2bFeatures: boolean;
}
```

#### Level 2: Platform-Specific Data Models

These represent the raw data structures from each platform's API and are used internally by adapters:

```typescript
// commercetools-specific models (internal to adapter)
interface CommercetoolsProduct {
  id: string;
  version: number;
  key?: string;
  productType: ProductTypeReference;
  name: LocalizedString;
  description?: LocalizedString;
  slug: LocalizedString;
  categories: CategoryReference[];
  masterData: {
    current: {
      name: LocalizedString;
      description?: LocalizedString;
      slug: LocalizedString;
      masterVariant: CommercetoolsProductVariant;
      variants: CommercetoolsProductVariant[];
      categories: CategoryReference[];
      searchKeywords?: SearchKeywords;
    };
    staged: {
      // Same structure as current
    };
    published: boolean;
    hasStagedChanges: boolean;
  };
  createdAt: string;
  lastModifiedAt: string;
}

interface CommercetoolsProductVariant {
  id: number;
  sku?: string;
  key?: string;
  prices?: CommercetoolsPrice[];
  images?: CommercetoolsImage[];
  attributes?: CommercetoolsAttribute[];
  assets?: CommercetoolsAsset[];
}

// BigCommerce-specific models (future)
interface BigCommerceProduct {
  id: number;
  name: string;
  type: string;
  sku: string;
  description: string;
  weight: number;
  width: number;
  depth: number;
  height: number;
  price: number;
  cost_price: number;
  retail_price: number;
  sale_price: number;
  // ... BigCommerce-specific fields
}

```

#### Internationalization Data Models

These models support multi-language functionality across both storefront and admin applications:

```typescript
// Core i18n data models
interface LanguageConfig {
  code: string; // ISO 639-1 language code (e.g., 'en', 'es', 'fr')
  name: string; // English name (e.g., 'English', 'Spanish', 'French')
  nativeName: string; // Native name (e.g., 'English', 'Español', 'Français')
  direction: 'ltr' | 'rtl'; // Text direction
  isDefault: boolean; // Whether this is the default language
  isEnabled: boolean; // Whether this language is currently enabled
}

interface TranslationData {
  [namespace: string]: {
    [key: string]: string | TranslationPlural;
  };
}

interface TranslationPlural {
  zero?: string;
  one: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

interface LocalizedString {
  [languageCode: string]: string;
}

interface I18nConfiguration {
  defaultLanguage: string;
  supportedLanguages: string[];
  fallbackLanguage: string;
  namespaces: string[];
  interpolation: {
    prefix: string; // Default: '{{'
    suffix: string; // Default: '}}'
    escapeValue: boolean;
  };
}

// User language preferences
interface LanguagePreference {
  userId?: string; // For authenticated users
  sessionId?: string; // For anonymous users
  selectedLanguage: string;
  detectedLanguage?: string;
  browserLanguage?: string;
  lastUpdated: Date;
}

// Translation management
interface TranslationNamespace {
  namespace: string;
  description?: string;
  keys: TranslationKey[];
  lastModified: Date;
}

interface TranslationKey {
  key: string;
  description?: string;
  context?: string;
  isPlural: boolean;
  defaultValue?: string;
  translations: Record<string, TranslationValue>;
}

interface TranslationValue {
  value: string;
  pluralForm?: TranslationPlural;
  lastModified: Date;
  translator?: string;
  isApproved: boolean;
}
```

#### Theme Management Data Models

These models support multi-theme functionality with real-time theme switching:

```typescript
// Core theme data models
interface ThemeConfig {
  id: string;
  name: string;
  description?: string;
  type: 'light' | 'dark' | 'custom';
  isDefault: boolean;
  isEnabled: boolean;
  variables: ThemeVariables;
  metadata?: ThemeMetadata;
}

interface ThemeVariables {
  colors: ColorPalette;
  typography: TypographyConfig;
  spacing: SpacingConfig;
  borders: BorderConfig;
  shadows: ShadowConfig;
  animations: AnimationConfig;
  custom?: Record<string, string>;
}

interface ColorPalette {
  // Primary colors
  primary: ColorScale;
  secondary: ColorScale;
  accent: ColorScale;
  
  // Semantic colors
  success: ColorScale;
  warning: ColorScale;
  error: ColorScale;
  info: ColorScale;
  
  // Neutral colors
  gray: ColorScale;
  
  // Background colors
  background: {
    primary: string;
    secondary: string;
    tertiary: string;
    overlay: string;
  };
  
  // Text colors
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    inverse: string;
    disabled: string;
  };
  
  // Border colors
  border: {
    primary: string;
    secondary: string;
    focus: string;
    error: string;
  };
}

interface ColorScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string; // Base color
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

interface TypographyConfig {
  fontFamily: {
    sans: string[];
    serif: string[];
    mono: string[];
  };
  fontSize: {
    xs: string;
    sm: string;
    base: string;
    lg: string;
    xl: string;
    '2xl': string;
    '3xl': string;
    '4xl': string;
    '5xl': string;
    '6xl': string;
  };
  fontWeight: {
    thin: string;
    light: string;
    normal: string;
    medium: string;
    semibold: string;
    bold: string;
    extrabold: string;
  };
  lineHeight: {
    tight: string;
    snug: string;
    normal: string;
    relaxed: string;
    loose: string;
  };
}

interface SpacingConfig {
  0: string;
  1: string;
  2: string;
  3: string;
  4: string;
  5: string;
  6: string;
  8: string;
  10: string;
  12: string;
  16: string;
  20: string;
  24: string;
  32: string;
  40: string;
  48: string;
  56: string;
  64: string;
}

interface BorderConfig {
  width: {
    0: string;
    1: string;
    2: string;
    4: string;
    8: string;
  };
  radius: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    '2xl': string;
    '3xl': string;
    full: string;
  };
}

interface ShadowConfig {
  sm: string;
  md: string;
  lg: string;
  xl: string;
  '2xl': string;
  inner: string;
  none: string;
}

interface AnimationConfig {
  duration: {
    75: string;
    100: string;
    150: string;
    200: string;
    300: string;
    500: string;
    700: string;
    1000: string;
  };
  easing: {
    linear: string;
    in: string;
    out: string;
    'in-out': string;
  };
}

interface ThemeMetadata {
  version: string;
  author?: string;
  description?: string;
  tags?: string[];
  createdAt: Date;
  lastModified: Date;
  compatibility: {
    minVersion: string;
    maxVersion?: string;
  };
}

// User theme preferences
interface ThemePreference {
  userId?: string; // For authenticated users
  sessionId?: string; // For anonymous users
  selectedTheme: string;
  systemTheme?: 'light' | 'dark';
  followSystemTheme: boolean;
  lastUpdated: Date;
}

// Theme registry for managing available themes
interface ThemeRegistry {
  themes: Record<string, ThemeConfig>;
  defaultTheme: string;
  systemThemeMapping: {
    light: string; // Theme ID to use for light system preference
    dark: string; // Theme ID to use for dark system preference
  };
}
```

#### Data Flow Architecture

**Complete Data Transformation Flow:**

```mermaid
graph TD
    subgraph "Client Layer"
        CLIENT_APP[Frontend Application]
    end
    
    subgraph "GraphQL API Layer"
        GQL[GraphQL Resolver]
        VALIDATION[Input Validation]
    end
    
    subgraph "Business Logic Layer"
        BL[Business Service]
        COMMON[Common Product Model]
    end
    
    subgraph "Platform Abstraction Layer"
        ADAPTER[Commerce Adapter<br/>+ Data Mapper]
        WF_SERVICE[Workflow Service]
    end
    
    subgraph "Workflow Execution Layer"
        WORKFLOW[Product Workflow]
        STEPS[Workflow Steps]
    end
    
    subgraph "Platform Integration Layer"
        CLIENT_PLATFORM[Platform Client<br/>+ Auth Manager]
        PLATFORM[Platform-Specific Model]
    end
    
    subgraph "External Systems"
        API[Commerce Platform API]
        RAW[Raw API Response]
    end
    
    subgraph "Infrastructure"
        CACHE[Cache Service]
        ERROR_HANDLER[Error Handler]
    end
    
    %% Request Flow (Create/Update Operations)
    CLIENT_APP -->|GraphQL Request| GQL
    GQL -->|Validate Input| VALIDATION
    VALIDATION -->|Valid Input| BL
    BL -->|Common Model| ADAPTER
    
    %% Data Transformation & Workflow Execution
    ADAPTER -->|Transform to Platform Format| ADAPTER
    ADAPTER -->|Execute Workflow| WF_SERVICE
    WF_SERVICE -->|Orchestrate Steps| WORKFLOW
    WORKFLOW -->|Execute Individual Steps| STEPS
    STEPS -->|Platform-Specific Calls| CLIENT_PLATFORM
    
    %% Platform Communication
    CLIENT_PLATFORM -->|Authenticate & Call API| API
    API -->|Raw Response| CLIENT_PLATFORM
    CLIENT_PLATFORM -->|Platform Model| STEPS
    
    %% Response Flow
    STEPS -->|Step Results| WORKFLOW
    WORKFLOW -->|Workflow Result| WF_SERVICE
    WF_SERVICE -->|Platform Result| ADAPTER
    ADAPTER -->|Transform to Common Format| ADAPTER
    ADAPTER -->|Common Model| BL
    BL -->|Business Result| GQL
    GQL -->|GraphQL Response| CLIENT_APP
    
    %% Error Handling Flow
    API -.->|API Error| ERROR_HANDLER
    ERROR_HANDLER -.->|Transformed Error| CLIENT_PLATFORM
    STEPS -.->|Step Error + Compensation| WORKFLOW
    WORKFLOW -.->|Rollback Executed| WF_SERVICE
    WF_SERVICE -.->|Workflow Error| ADAPTER
    ADAPTER -.->|Business Error| BL
    
    %% Caching Flow (Optional)
    ADAPTER -.->|Cache Result| CACHE
    CACHE -.->|Cached Data| ADAPTER
    
    %% Data Model Representations
    COMMON -.->|"Product { id, name, variants[] }"| COMMON
    PLATFORM -.->|"CommercetoolsProduct { masterData, ... }"| PLATFORM
    RAW -.->|"{ id, masterData: { current: {...} } }"| RAW
```


**Complete Architecture Flow:**

```
Request Flow:
Frontend Application
    ↓ (GraphQL Request)
GraphQL Resolver
    ↓ (Validated Input)
Business Service
    ↓ (Common Product Model)
Commerce Adapter
    ↓ (Transform to Platform Format)
Workflow Service
    ↓ (Execute Workflow)
Product Workflow
    ↓ (Orchestrate Steps)
Workflow Steps
    ↓ (Platform-Specific Calls)
Platform Client
    ↓ (Authenticated API Requests)
External Platform API

Response Flow:
External Platform API
    ↑ (Raw API Response)
Platform Client
    ↑ (Platform-Specific Model)
Product Workflow
    ↑ (Workflow Result)
Workflow Service
    ↑ (Completed Workflow)
Commerce Adapter
    ↑ (Transform to Common Format)
Business Service
    ↑ (Common Product Model)
GraphQL Resolver
    ↑ (GraphQL Response)
Frontend Application

Error Flow (with Automatic Compensation):
External Platform API
    ↑ (API Error)
Platform Client
    ↑ (Transformed Error)
Workflow Steps
    ↑ (Step Error + Execute Compensation)
Product Workflow
    ↑ (Rollback All Completed Steps)
Workflow Service
    ↑ (Workflow Error + Audit Log)
Commerce Adapter
    ↑ (Business Error)
Business Service
    ↑ (Error Response)
GraphQL Resolver
    ↑ (GraphQL Error)
Frontend Application
```

## Business Rules and Validation

### Core Business Rules

#### Product Management Rules

**Product Structure Requirements**:
- Every product must have exactly one master variant
- Products may have zero or more additional variants
- All variants within a product must have unique SKUs (when provided)
- Product keys must be unique across the entire project when specified

**Product Lifecycle Rules**:
- Draft products can be modified without restrictions
- Published products require staged changes for modifications
- Published products cannot have their master variant removed
- Product deletion is only allowed for unpublished products

**Slug and URL Management**:
- Product slugs must be unique within each locale
- Slugs must be URL-safe (alphanumeric, hyphens, underscores only)
- Slug changes on published products require URL redirect handling
- Minimum slug length: 2 characters, maximum: 256 characters

**Pricing and Currency Rules**:
- Each variant may have multiple prices for different currencies
- Price changes on published products require version control
- All prices must include currency code and amount
- Negative prices are not permitted

**Category and Classification Rules**:
- Products may belong to multiple categories
- Category assignments must reference existing, active categories
- Category hierarchy must be respected in product classification
- Orphaned category references are automatically cleaned up

#### Transaction and Rollback Rules

**Multi-Step Operation Requirements**:
- All operations spanning multiple API calls must be transactional
- Each step in a multi-step operation must define compensation logic
- Operations must be idempotent to support safe retries
- Transaction boundaries must be clearly defined and documented

**Rollback Execution Rules**:
- Failed operations trigger automatic rollback of all completed steps
- Rollback operations execute in reverse order of original execution
- Each rollback action must be logged with correlation tracking
- Rollback failures escalate to manual intervention alerts

**Audit and Compliance Rules**:
- All business operations must be logged with user context
- Sensitive operations require additional audit trail details
- Rollback operations include reason codes and failure context
- Audit logs must be immutable and tamper-evident

#### Data Integrity Rules

**Input Validation Requirements**:
- All user inputs must be validated before processing
- Validation errors must provide field-level detail
- Business rule violations must be clearly distinguished from format errors
- Validation must occur at both API boundary and business logic layers

**Concurrency Control Rules**:
- Optimistic concurrency control using version numbers
- Concurrent modification attempts must be detected and handled
- Version conflicts require user intervention or automatic retry
- Critical resources may require pessimistic locking

**Data Consistency Rules**:
- Related entity references must be validated for existence
- Cascade operations must maintain referential integrity
- Soft deletes preserve data relationships
- Data migrations must maintain consistency across all related entities

#### Internationalization Business Rules

**Language Configuration Rules**:
- At least one language must be configured and enabled at all times
- The default language cannot be disabled
- Language codes must follow ISO 639-1 standard (two-letter codes)
- Language direction (LTR/RTL) must be correctly configured for proper text rendering

**Translation Management Rules**:
- All user-facing text must have translations for enabled languages using pre-defined static translation files
- Missing translations must fallback to the default language gracefully
- Translation keys must follow consistent naming conventions (namespace.section.key)
- Plural forms must be provided for languages that require them
- The system uses static translation files without automatic translation functionality
- All translations must be manually created and maintained in JSON translation files

**Content Localization Rules**:
- LocalizedString fields must include the default language at minimum
- Content updates must maintain consistency across all language versions
- Language-specific content (like product descriptions) may vary between locales
- URL slugs must be unique within each language but may be the same across languages

**User Language Preference Rules**:
- Anonymous users' language preferences are stored in session/local storage
- Authenticated users' language preferences are persisted in user profiles
- System language detection respects browser Accept-Language headers
- Manual language selection overrides automatic detection

#### Theme Management Business Rules

**Theme Configuration Rules**:
- At least one light theme and one dark theme must be available
- The default theme must always be enabled and functional
- Theme IDs must be unique and follow kebab-case naming convention
- Theme variables must include all required CSS custom properties

**Theme Switching Rules**:
- Theme changes must apply immediately without page refresh
- Theme preferences are persisted per user (authenticated) or session (anonymous)
- System theme detection respects user's OS/browser dark mode preference
- Manual theme selection overrides automatic system theme detection

**Theme Compatibility Rules**:
- All themes must maintain proper contrast ratios for accessibility compliance
- Theme variables must be compatible with existing component styles
- Custom themes must include all required color scales and typography settings
- Theme updates must not break existing component functionality

**Visual Consistency Rules**:
- Color palettes must provide sufficient contrast for text readability
- Typography scales must maintain visual hierarchy across all themes
- Spacing and border configurations must ensure consistent layout
- Animation and transition settings must provide smooth user experience





## Transaction Management and Rollback Support

### Medusa Workflow-Based Transaction Management

The system leverages Medusa's built-in workflow engine to provide comprehensive transaction management and rollback capabilities. This addresses **Requirement 10: Transaction Management and Rollback Support** by implementing compensation-based transactions that can span multiple APIs and services.

#### Key Features

- **Automatic Compensation**: Each step that modifies state includes a compensation function
- **Rollback Chain**: Failed workflows automatically execute compensation functions in reverse order
- **Audit Trail**: All operations and compensations are logged for monitoring
- **Cross-System Coordination**: Rollback works across local and external API calls
- **Idempotent Operations**: Steps are designed to be safely retried

#### Implementation Patterns

**1. Compensatable Operations**
```typescript
export const createProductStep = createStep(
  "create-product",
  async function (input, { container }) {
    const product = await platformClient.createProduct(input.draft);
    return new StepResponse(product, product.id); // Compensation data
  },
  async function (productId, { container }) {
    if (productId) {
      await platformClient.deleteProduct(productId);
      console.log(`Compensated: Deleted product ${productId}`);
    }
  }
);
```

**2. Multi-Step Product Workflow**
```typescript
export const createProductWithCategoriesWorkflow = createWorkflow(
  "create-product-with-categories-workflow",
  function (input: CreateProductInput) {
    // Step 1: Create product (compensatable)
    const product = createProductStep(input.productData);
    
    // Step 2: Assign categories (compensatable)
    const categorizedProduct = assignCategoriesStep({ 
      productId: product.id, 
      categories: input.categories 
    });
    
    // Step 3: Update search index (compensatable)
    const indexedProduct = updateSearchIndexStep({
      productId: product.id,
      productData: categorizedProduct
    });
    
    return new WorkflowResponse(indexedProduct);
  }
);
```

**3. Error Handling and Automatic Compensation**
```typescript
// Service layer handles workflow execution
async createProductWithCategories(input: CreateProductInput): Promise<Product> {
  try {
    const result = await this.workflowService.executeWorkflow(
      'create-product-with-categories-workflow', 
      input
    );
    
    // Log successful completion
    this.logger.info('Product created successfully', {
      productId: result.result.id,
      workflowId: 'create-product-with-categories-workflow'
    });
    
    return result.result;
  } catch (error) {
    // Medusa automatically executed compensation functions
    this.logger.error('Product creation failed, all changes rolled back', {
      workflowId: 'create-product-with-categories-workflow',
      error: error.message,
      input: input.productData.name
    });
    
    throw new BusinessLogicException(
      'Product creation failed. All changes have been automatically reverted.'
    );
  }
}
```

#### WorkflowService Integration

The system uses the WorkflowService abstraction to decouple applications from Medusa:

```typescript
// Service Layer Usage (BFF/Admin Services)
@Injectable()
export class ProductService {
  constructor(private workflowService: WorkflowService) {}
  
  async createProduct(input: CreateProductInput): Promise<Product> {
    try {
      const result = await this.workflowService.executeWorkflow(
        'create-product-workflow', 
        input
      );
      return result.result;
    } catch (error) {
      // Medusa automatically handled compensation
      logger.error('Product creation failed, changes rolled back', {
        error: error.message,
        input: input
      });
      throw new BusinessLogicException('Product creation failed');
    }
  }
}

// Workflow Definition (Platform-Specific Package)
export const createProductWorkflow = createWorkflow(
  "create-product-workflow",
  function (input: CreateProductInput) {
    // Step 1: Validate input (no compensation needed)
    const validatedInput = validateProductStep(input);
    
    // Step 2: Transform to platform format (reversible)
    const platformDraft = transformProductStep(validatedInput);
    
    // Step 3: Create product via API (compensatable)
    const product = createProductStep(platformDraft);
    
    // Step 4: Assign categories (compensatable)
    const categorizedProduct = assignCategoriesStep({
      productId: product.id,
      categories: input.categories
    });
    
    return new WorkflowResponse(categorizedProduct);
  }
);
```

**Key Benefits:**
- **Clean Abstraction**: Services don't depend directly on Medusa
- **Automatic Compensation**: Failed workflows trigger rollback automatically
- **Cross-System Consistency**: Compensation works across multiple APIs
- **Audit Trail**: All operations and compensations are logged

### Transaction Flow Example

#### Product Creation with Automatic Compensation

```mermaid
sequenceDiagram
    participant Client
    participant Service as BFF/Admin Service
    participant WS as Workflow Service
    participant MW as Medusa Workflow
    participant MS as Medusa Step
    participant CT as commercetools API
    
    Note over Client,CT: Successful Flow
    Client->>Service: GraphQL: createProduct(input)
    Service->>WS: executeWorkflow('create-product-workflow', input)
    WS->>MW: run(createProductWorkflow)
    
    MW->>MS: validateProductStep(input)
    MS-->>MW: StepResponse(validatedInput)
    
    MW->>MS: createProductStep(validatedInput)
    MS->>CT: POST /products
    CT-->>MS: Created product
    MS-->>MW: StepResponse(product, product.id)
    
    MW->>MS: assignCategoriesStep(product, categories)
    MS->>CT: POST /products/{id}/categories
    CT-->>MS: Categories assigned
    MS-->>MW: StepResponse(categorizedProduct)
    
    MW-->>WS: WorkflowResponse(categorizedProduct)
    WS-->>Service: {result: categorizedProduct}
    Service-->>Client: Product created successfully
    
    Note over Client,CT: Failure with Compensation
    Client->>Service: GraphQL: createProduct(invalidInput)
    Service->>WS: executeWorkflow('create-product-workflow', invalidInput)
    WS->>MW: run(createProductWorkflow)
    
    MW->>MS: validateProductStep(invalidInput)
    MS-->>MW: StepResponse(validatedInput)
    
    MW->>MS: createProductStep(validatedInput)
    MS->>CT: POST /products
    CT-->>MS: Created product
    MS-->>MW: StepResponse(product, product.id)
    
    MW->>MS: assignCategoriesStep(product, invalidCategories)
    MS->>CT: POST /products/{id}/categories
    CT-->>MS: Error: Invalid category
    MS-->>MW: StepError(category assignment failed)
    
    Note over MW: Automatic Compensation
    MW->>MS: createProductStep.compensate(product.id)
    MS->>CT: DELETE /products/{id}
    CT-->>MS: Product deleted
    MS-->>MW: Compensation complete
    
    MW-->>WS: WorkflowError(category assignment failed)
    WS-->>Service: {error: category assignment failed}
    Service-->>Client: Error: Product creation failed (changes reverted)
```





## API Research and Integration Analysis

### commercetools API Research Findings

**Research Methodology**: Comprehensive analysis of commercetools platform capabilities using the context7-local MCP server to understand API structure, authentication patterns, and integration requirements.

#### Core API Endpoints for Product Management

**Product API Endpoints**:
- `GET /{projectKey}/products` - Query products with filtering, sorting, and pagination
- `GET /{projectKey}/products/{id}` - Get product by ID
- `POST /{projectKey}/products` - Create new product
- `POST /{projectKey}/products/{id}` - Update product with actions
- `DELETE /{projectKey}/products/{id}` - Delete product

**Authentication Requirements**:
- OAuth 2.0 Client Credentials flow
- Required scopes: `manage_products:{projectKey}`, `view_products:{projectKey}`
- Token endpoint: `https://auth.{region}.commercetools.com/oauth/token`
- API endpoint: `https://api.{region}.commercetools.com`

#### Data Model Mapping Analysis

**commercetools Product Structure**:
```typescript
interface CommercetoolsProduct {
  id: string;
  version: number;
  key?: string;
  productType: ProductTypeReference;
  name: LocalizedString;
  description?: LocalizedString;
  slug: LocalizedString;
  categories: CategoryReference[];
  masterVariant: ProductVariant;
  variants: ProductVariant[];
  searchKeywords?: SearchKeywords;
  hasStagedChanges: boolean;
  published: boolean;
  // ... additional fields
}
```

**Mapping to Common Interface**:
- Direct field mappings: `id`, `name`, `description`, `slug`
- Complex mappings: `masterVariant` + `variants` → unified variant array
- Business logic: `published` status affects availability
- Localization: All text fields support multiple locales

#### API Integration Patterns

**Query Patterns**:
- Filtering: `where=name(en="Product Name")`
- Sorting: `sort=createdAt desc`
- Pagination: `limit=20&offset=0`
- Field selection: `expand=productType,categories`

**Update Patterns**:
- Action-based updates: `{version, actions: [{action: "changeName", name: {...}}]}`
- Optimistic concurrency control via version numbers
- Atomic operations through action arrays

#### Error Handling Patterns

**Common Error Responses**:
- `400 Bad Request`: Invalid input data or malformed requests
- `401 Unauthorized`: Invalid or expired authentication token
- `403 Forbidden`: Insufficient permissions for operation
- `404 Not Found`: Resource does not exist
- `409 Conflict`: Version mismatch in optimistic concurrency control
- `429 Too Many Requests`: Rate limiting exceeded
- `500 Internal Server Error`: Platform-side errors

**Retry Strategy**:
- Exponential backoff for 5xx errors and 429 rate limiting
- No retry for 4xx client errors (except 429)
- Maximum 3 retry attempts with jitter

## Integration Points

### commercetools Integration Patterns

#### Authentication Flow
```typescript
interface CommercetoolsAuthConfig {
  host: string; // https://auth.{region}.commercetools.com
  projectKey: string;
  credentials: {
    clientId: string;
    clientSecret: string;
  };
  scopes: string[]; // ['manage_project:{projectKey}', 'view_products:{projectKey}']
}

class CommercetoolsAuthService {
  async authenticate(config: CommercetoolsAuthConfig): Promise<AuthToken> {
    const response = await fetch(`${config.host}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: config.scopes.join(' ')
      }),
      auth: `${config.credentials.clientId}:${config.credentials.clientSecret}`
    });
    
    return response.json();
  }
}
```

#### API Request Patterns
```typescript
// Standard Resource Operations
interface CommercetoolsEndpoints {
  // Products
  getProduct: (id: string) => `/products/${id}`;
  queryProducts: () => '/products';
  
  // Additional product operations
  publishProduct: (id: string) => `/products/${id}`;
  unpublishProduct: (id: string) => `/products/${id}`;
  
  getBusinessUnit: (associateId: string, key: string) => 
    `/as-associate/${associateId}/business-units/key=${key}`;
}

// Data Transformation Layer
class CommercetoolsMapper {
  mapProduct(ctProduct: CommercetoolsProduct): Product {
    return {
      id: ctProduct.id,
      key: ctProduct.key,
      name: ctProduct.name,
      description: ctProduct.description,
      slug: ctProduct.slug,
      masterVariant: this.mapVariant(ctProduct.masterData.current.masterVariant),
      variants: ctProduct.masterData.current.variants.map(v => this.mapVariant(v)),
      categories: ctProduct.masterData.current.categories.map(ref => ({ id: ref.id })),
      // Additional field mappings...
    };
  }
  
  mapToProductVariantDraft(input: CreateProductVariantInput): CommercetoolsProductVariantDraft {
    return {
      sku: input.sku,
      key: input.key,
      prices: input.prices?.map(price => ({
        value: {
          currencyCode: price.currencyCode,
          centAmount: price.centAmount
        },
        country: price.country
      })),
      images: input.images?.map(image => ({
        url: image.url,
        label: image.label
      })),
      attributes: input.attributes
    };
  }
}
```

### Future Platform Integration Strategy

```typescript
// Platform Factory Pattern
interface PlatformAdapterFactory {
  createAdapter(platform: CommercePlatform): CommerceAdapter;
}

class AdapterFactory implements PlatformAdapterFactory {
  createAdapter(platform: CommercePlatform): CommerceAdapter {
    switch (platform) {
      case 'commercetools':
        return new CommercetoolsAdapter(this.commercetoolsConfig);
      case 'bigcommerce':
        return new BigCommerceAdapter(this.bigcommerceConfig);
      case 'shopify':
        return new ShopifyAdapter(this.shopifyConfig);
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }
}

// Configuration-Based Platform Selection
interface PlatformConfig {
  active: CommercePlatform;
  commercetools?: CommercetoolsConfig;
  bigcommerce?: BigCommerceConfig;
  shopify?: ShopifyConfig;
}
```

## Error Handling

### Error Categories and Strategies

#### Client Errors (4xx)
- **Validation Errors**: Invalid input data, field-level validation failures
- **Authentication Errors**: Invalid credentials, expired tokens
- **Authorization Errors**: Insufficient permissions, business unit access denied
- **Business Rule Violations**: Invalid state transitions, constraint violations

#### External API Errors (Commerce Platform)
- **Rate Limiting**: Implement exponential backoff and retry logic
- **Temporary Failures**: Retry with circuit breaker pattern
- **Data Conflicts**: Handle optimistic concurrency control failures
- **Platform Unavailability**: Graceful degradation with cached data

#### System Errors (5xx)
- **Database Failures**: Connection issues, query timeouts
- **Service Unavailability**: Downstream service failures
- **Memory/Resource Issues**: Out of memory, connection pool exhaustion

### Error Handling Implementation

```typescript
// Structured Error Response
interface GraphQLErrorResponse {
  errors: GraphQLError[];
  data?: any;
}

interface GraphQLError {
  message: string;
  code: ErrorCode;
  path?: (string | number)[];
  extensions?: {
    field?: string;
    value?: any;
    retryable?: boolean;
    correlationId: string;
  };
}

// Error Categories
enum ErrorCode {
  // Client Errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',
  
  // External API Errors
  EXTERNAL_API_ERROR = 'EXTERNAL_API_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  CONCURRENT_MODIFICATION = 'CONCURRENT_MODIFICATION',
  
  // System Errors
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR'
}

// Retry Strategy Implementation
class RetryHandler {
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const { maxRetries = 3, baseDelay = 1000, maxDelay = 10000 } = options;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        if (!this.isRetryable(error) || attempt === maxRetries) {
          throw error;
        }
        
        const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
        await this.sleep(delay);
      }
    }
  }
  
  private isRetryable(error: any): boolean {
    return error.code === 'RATE_LIMIT_EXCEEDED' ||
           error.code === 'SERVICE_UNAVAILABLE' ||
           error.status >= 500;
  }
}
```

## Performance Considerations

### Caching Strategy

#### Multi-Level Caching Architecture
```mermaid
graph TD
    Client[Client Request]
    L1[L1: GraphQL Response Cache<br/>TTL: 30s-5min]
    L2[L2: Entity Cache<br/>TTL: 5-30min]
    L3[L3: Platform API Cache<br/>TTL: 1-24hrs]
    API[Commerce Platform API]
    
    Client --> L1
    L1 --> L2
    L2 --> L3
    L3 --> API
    
    L1 -.-> Redis1[Redis Cluster]
    L2 -.-> Redis2[Redis Cluster]
    L3 -.-> Redis3[Redis Cluster]
```

#### Caching Implementation
```typescript
interface CacheStrategy {
  key: string;
  ttl: number; // seconds
  tags?: string[]; // for cache invalidation
}

class CacheManager {
  // GraphQL Response Caching
  async cacheGraphQLResponse(
    query: string,
    variables: any,
    response: any,
    ttl: number = 300
  ): Promise<void> {
    const key = this.generateCacheKey(query, variables);
    await this.redis.setex(key, ttl, JSON.stringify(response));
  }
  
  // Entity-Level Caching
  async cacheEntity(
    entityType: string,
    id: string,
    data: any,
    ttl: number = 1800
  ): Promise<void> {
    const key = `${entityType}:${id}`;
    await this.redis.setex(key, ttl, JSON.stringify(data));
    
    // Add to entity index for bulk invalidation
    await this.redis.sadd(`index:${entityType}`, key);
  }
  
  // Cache Invalidation
  async invalidateEntity(entityType: string, id: string): Promise<void> {
    const key = `${entityType}:${id}`;
    await this.redis.del(key);
    await this.redis.srem(`index:${entityType}`, key);
  }
}
```

### Query Optimization

#### DataLoader Pattern Implementation
```typescript
class ProductDataLoader {
  private loader: DataLoader<string, Product>;
  
  constructor(private adapter: CommerceAdapter) {
    this.loader = new DataLoader(
      async (ids: string[]) => {
        const products = await this.adapter.getProductsByIds(ids);
        return ids.map(id => products.find(p => p.id === id) || null);
      },
      {
        maxBatchSize: 100,
        cache: true,
        cacheKeyFn: (id: string) => id
      }
    );
  }
  
  async load(id: string): Promise<Product> {
    return this.loader.load(id);
  }
  
  async loadMany(ids: string[]): Promise<Product[]> {
    return this.loader.loadMany(ids);
  }
}

// Usage in GraphQL Resolvers
@Resolver(() => Product)
export class ProductResolver {
  @Query(() => Product)
  async product(
    @Args('id') id: string,
    @Context() { dataloaders }: GraphQLContext
  ): Promise<Product> {
    return dataloaders.product.load(id);
  }
  
  @ResolveField(() => [Category])
  async categories(
    @Parent() product: Product,
    @Context() { dataloaders }: GraphQLContext
  ): Promise<Category[]> {
    const categoryIds = product.categoryRefs.map(ref => ref.id);
    return dataloaders.category.loadMany(categoryIds);
  }
}
```

## Security Considerations

### Authentication and Authorization

#### JWT-Based Authentication
```typescript
interface JWTPayload {
  sub: string; // User ID
  email: string;
  roles: string[];
  businessUnits?: string[]; // B2B context
  permissions: Permission[];
  iat: number;
  exp: number;
}

@Injectable()
export class AuthService {
  async validateToken(token: string): Promise<JWTPayload> {
    try {
      return jwt.verify(token, this.jwtSecret) as JWTPayload;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
  
  async hasPermission(
    user: JWTPayload,
    resource: string,
    action: string,
    context?: { businessUnitKey?: string }
  ): Promise<boolean> {
    // Check role-based permissions
    const hasRolePermission = user.permissions.some(p => 
      p.resource === resource && p.actions.includes(action)
    );
    
    // Check business unit context for B2B operations
    if (context?.businessUnitKey) {
      const hasBusinessUnitAccess = user.businessUnits?.includes(context.businessUnitKey);
      return hasRolePermission && hasBusinessUnitAccess;
    }
    
    return hasRolePermission;
  }
}
```

#### GraphQL Field-Level Authorization
```typescript
@Directive('auth')
export class AuthDirective extends SchemaDirectiveVisitor {
  visitFieldDefinition(field: GraphQLField<any, any>) {
    const { resolve = defaultFieldResolver } = field;
    
    field.resolve = async function(source, args, context, info) {
      const { user, authService } = context;
      
      if (!user) {
        throw new ForbiddenException('Authentication required');
      }
      
      const hasPermission = await authService.hasPermission(
        user,
        info.parentType.name,
        'read',
        { businessUnitKey: args.businessUnitKey }
      );
      
      if (!hasPermission) {
        throw new ForbiddenException('Insufficient permissions');
      }
      
      return resolve.call(this, source, args, context, info);
    };
  }
}

// Usage in Schema
const typeDefs = gql`
  type Query {
    businessUnit(key: String!): BusinessUnit @auth(resource: "BusinessUnit", action: "read")
    products(businessUnitKey: String!): [Product!]! @auth(resource: "Product", action: "read")
  }
`;
```

#### Platform Authentication Flow

```mermaid
sequenceDiagram
    participant Service as BFF/Admin Service
    participant Auth as Auth Manager
    participant Config as Config Manager
    participant CT as commercetools Auth API
    participant Cache as Token Cache
    
    Note over Service: Service Startup
    Service->>Auth: initialize()
    Auth->>Config: getAuthConfig()
    Config-->>Auth: {clientId, clientSecret, authUrl, scopes}
    Auth-->>Service: Auth manager ready
    
    Note over Service: First API Call
    Service->>Auth: getValidToken()
    
    alt No Token Cached
        Auth->>Cache: getToken()
        Cache-->>Auth: null
        
        Note over Auth: OAuth 2.0 Client Credentials Flow
        Auth->>CT: POST /oauth/token
        Note over CT: {grant_type: client_credentials, scope: scopes}
        CT-->>Auth: {access_token, expires_in, token_type}
        
        Auth->>Cache: cacheToken(token, expiresIn)
        Auth-->>Service: accessToken
        
    else Token Cached and Valid
        Auth->>Cache: getToken()
        Cache-->>Auth: cachedToken
        Auth->>Auth: validateTokenExpiry()
        Auth-->>Service: accessToken
        
    else Token Expired
        Auth->>Cache: getToken()
        Cache-->>Auth: expiredToken
        
        Note over Auth: Refresh Token
        Auth->>CT: POST /oauth/token (refresh)
        CT-->>Auth: {access_token, expires_in}
        
        Auth->>Cache: cacheToken(newToken, expiresIn)
        Auth-->>Service: newAccessToken
    end
```

#### Admin Authentication and Authorization Flow

```mermaid
sequenceDiagram
    participant Admin as Admin User
    participant Frontend as Admin Frontend
    participant IDP as Keycloak IDP
    participant Service as Admin Service
    participant JWT as JWT Validator
    participant RBAC as Role Service
    participant Platform as Commerce Platform
    
    Note over Admin,Platform: OAuth 2.0 / OIDC Login Flow
    Admin->>Frontend: Access admin application
    Frontend->>Frontend: Check for valid token
    
    alt No Valid Token
        Frontend->>IDP: Redirect to Keycloak login
        Admin->>IDP: Enter credentials (email, password)
        IDP->>IDP: Authenticate user
        
        alt Authentication Failed
            IDP-->>Admin: Login failed
            
        else Authentication Success
            IDP->>IDP: Generate JWT token with roles/claims
            IDP-->>Frontend: Redirect with authorization code
            Frontend->>IDP: Exchange code for JWT token
            IDP-->>Frontend: JWT token + refresh token
            Frontend->>Frontend: Store tokens in secure storage
            Frontend-->>Admin: Login successful - redirect to dashboard
        end
    end
    
    Note over Admin,Platform: Protected GraphQL Operation
    Admin->>Frontend: Create product
    Frontend->>Frontend: Get JWT token from storage
    Frontend->>Service: GraphQL: createProduct(input) + Bearer JWT
    
    Service->>JWT: Validate JWT token signature & expiry
    JWT-->>Service: Token validation result
    
    alt Token Invalid/Expired
        Service-->>Frontend: 401 Unauthorized
        Frontend->>IDP: Refresh token or re-authenticate
        
    else Token Valid
        Service->>Service: Extract user claims (sub, roles, permissions)
        Service->>RBAC: Check permission(userId, 'product:create')
        
        alt Permission Denied
            RBAC-->>Service: Access denied
            Service-->>Frontend: 403 Forbidden
            Frontend-->>Admin: Access denied message
            
        else Permission Granted
            RBAC-->>Service: Permission granted
            Service->>Platform: Execute product creation workflow
            Platform-->>Service: Product created
            Service-->>Frontend: GraphQL response: Product
            Frontend-->>Admin: Success notification
        end
    end
    
    Note over Admin,Platform: Token Refresh Flow
    Frontend->>Frontend: Check token expiry (before API calls)
    
    alt Token Near Expiry
        Frontend->>IDP: Refresh token request
        IDP->>IDP: Validate refresh token
        
        alt Refresh Token Valid
            IDP-->>Frontend: New JWT token + refresh token
            Frontend->>Frontend: Update stored tokens
            
        else Refresh Token Invalid
            IDP-->>Frontend: Authentication required
            Frontend->>IDP: Redirect to login
        end
    end
```

### Rate limit

Use @nestjs/throttler to implement the rate limiting

## Testing Strategy

### Testing Pyramid Implementation

#### Unit Testing (70% of tests)
```typescript
// Service Unit Tests
describe('ProductService', () => {
  let service: ProductService;
  let mockAdapter: jest.Mocked<CommerceAdapter>;
  let mockCache: jest.Mocked<CacheManager>;
  
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: CommerceAdapter, useValue: createMockAdapter() },
        { provide: CacheManager, useValue: createMockCache() }
      ]
    }).compile();
    
    service = module.get<ProductService>(ProductService);
    mockAdapter = module.get(CommerceAdapter);
    mockCache = module.get(CacheManager);
  });
  
  describe('createProduct', () => {
    it('should create product with valid input', async () => {
      const input: CreateProductInput = {
        name: { en: 'Test Product' },
        slug: { en: 'test-product' },
        productType: { key: 'standard-product' }
      };
      
      const expectedProduct = { id: 'product-123', ...input };
      mockAdapter.createProduct.mockResolvedValue(expectedProduct);
      
      const result = await service.createProduct(input);
      
      expect(result).toEqual(expectedProduct);
      expect(mockAdapter.createProduct).toHaveBeenCalledWith(input);
    });
    
    it('should handle validation errors', async () => {
      const input: CreateProductInput = {
        name: { en: '' }, // Invalid empty name
        slug: { en: 'invalid slug with spaces' }, // Invalid slug format
        productType: { key: '' } // Invalid empty product type
      };
      
      await expect(service.createProduct(input)).rejects.toThrow(ValidationException);
    });
  });
});

// Resolver Unit Tests
describe('ProductResolver', () => {
  let resolver: ProductResolver;
  let mockService: jest.Mocked<ProductService>;
  
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ProductResolver,
        { provide: ProductService, useValue: createMockProductService() }
      ]
    }).compile();
    
    resolver = module.get<ProductResolver>(ProductResolver);
    mockService = module.get(ProductService);
  });
  
  it('should return product by id', async () => {
    const productId = 'product-123';
    const expectedProduct = { id: productId, name: 'Test Product' };
    
    mockService.getProduct.mockResolvedValue(expectedProduct);
    
    const result = await resolver.product(productId);
    
    expect(result).toEqual(expectedProduct);
    expect(mockService.getProduct).toHaveBeenCalledWith(productId);
  });
});
```

#### Integration Testing (20% of tests)
```typescript
// GraphQL Integration Tests
describe('Product GraphQL Integration', () => {
  let app: INestApplication;
  let mockCommercetoolsClient: jest.Mocked<CommercetoolsClient>;
  
  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    })
    .overrideProvider(CommercetoolsClient)
    .useValue(createMockCommercetoolsClient())
    .compile();
    
    app = moduleFixture.createNestApplication();
    await app.init();
    
    mockCommercetoolsClient = moduleFixture.get(CommercetoolsClient);
  });
  
  it('should query product with variants', async () => {
    const productQuery = `
      query GetProduct($id: ID!) {
        product(id: $id) {
          id
          name
          masterVariant {
            id
            sku
            prices {
              value {
                centAmount
                currencyCode
              }
            }
          }
        }
      }
    `;
    
    mockCommercetoolsClient.products.withId.mockReturnValue({
      get: jest.fn().mockReturnValue({
        execute: jest.fn().mockResolvedValue({
          body: mockCommercetoolsProduct
        })
      })
    });
    
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: productQuery,
        variables: { id: 'product-123' }
      })
      .expect(200);
    
    expect(response.body.data.product).toBeDefined();
    expect(response.body.data.product.id).toBe('product-123');
  });
});

// Database Integration Tests
describe('Custom Business Logic Integration', () => {
  let service: CustomBusinessService;
  let database: TestDatabase;
  
  beforeEach(async () => {
    database = await createTestDatabase();
    service = new CustomBusinessService(database);
  });
  
  afterEach(async () => {
    await database.cleanup();
  });
  
  it('should persist custom business data', async () => {
    const customData = { key: 'test', value: 'data' };
    
    const result = await service.saveCustomData(customData);
    
    expect(result.id).toBeDefined();
    
    const retrieved = await service.getCustomData(result.id);
    expect(retrieved).toEqual(expect.objectContaining(customData));
  });
});
```

#### End-to-End Testing (10% of tests)
```typescript
// E2E Workflow Tests
describe('E2E: Complete Shopping Flow', () => {
  let app: INestApplication;
  let authToken: string;
  
  beforeEach(async () => {
    app = await createTestApp();
    authToken = await getTestAuthToken();
  });
  
  it('should complete full product management workflow', async () => {
    // 1. Create product
    const createProductResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        query: CREATE_PRODUCT_MUTATION,
        variables: { 
          input: { 
            name: { en: 'Test Product' },
            slug: { en: 'test-product' },
            productType: { key: 'standard-product' }
          } 
        }
      });
    
    const productId = createProductResponse.body.data.createProduct.id;
    
    // 2. Update product with variants
    await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        query: UPDATE_PRODUCT_MUTATION,
        variables: {
          id: productId,
          input: {
            masterVariant: {
              sku: 'TEST-SKU-001',
              prices: [{ currencyCode: 'EUR', centAmount: 2999 }]
            }
          }
        }
      })
      .expect(200);
    
    // 3. Publish product
    await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        query: PUBLISH_PRODUCT_MUTATION,
        variables: { id: productId }
      })
      .expect(200);
    
    // 4. Query published product
    const productResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        query: GET_PRODUCT_QUERY,
        variables: { id: productId }
      })
      .expect(200);
    
    expect(productResponse.body.data.product.id).toBe(productId);
    expect(productResponse.body.data.product.masterData.published).toBe(true);
  });
});
```

### Test Data Management

```typescript
// Test Fixtures
export const testProductFixture: Product = {
  id: 'product-123',
  key: 'test-product',
  name: { en: 'Test Product' },
  description: { en: 'Test product description' },
  slug: { en: 'test-product' },
  masterVariant: {
    id: 1,
    sku: 'TEST-SKU-001',
    prices: [{
      value: { centAmount: 1999, currencyCode: 'EUR' },
      country: 'DE'
    }],
    images: [{
      url: 'https://example.com/image.jpg',
      dimensions: { w: 800, h: 600 }
    }]
  },
  variants: [],
  categories: [{ id: 'category-123' }]
};

export const testBusinessUnitFixture: BusinessUnit = {
  id: 'bu-123',
  key: 'test-business-unit',
  name: 'Test Business Unit',
  unitType: 'Company',
  associates: [{
    id: 'associate-123',
    email: 'associate@test.com',
    roles: [{ id: 'role-123', name: 'Buyer' }]
  }],
  addresses: [testAddressFixture]
};

// Mock Factory
export function createMockCommercetoolsClient(): jest.Mocked<CommercetoolsClient> {
  return {
    products: {
      withId: jest.fn().mockReturnValue({
        get: jest.fn().mockReturnValue({
          execute: jest.fn().mockResolvedValue({
            body: testProductFixture
          })
        })
      }),
      get: jest.fn().mockReturnValue({
        execute: jest.fn().mockResolvedValue({
          body: { results: [testProductFixture], total: 1 }
        })
      })
    },
    carts: {
      post: jest.fn().mockReturnValue({
        execute: jest.fn().mockResolvedValue({
          body: testCartFixture
        })
      })
    }
  } as any;
}
```

### Internationalization Testing Strategy

#### Unit Testing for i18n Components
```typescript
// Language Detection Tests
describe('LanguageDetector', () => {
  let detector: LanguageDetector;
  let mockStorage: jest.Mocked<Storage>;
  
  beforeEach(() => {
    mockStorage = createMockStorage();
    detector = new LanguageDetector(mockStorage);
  });
  
  it('should detect language from storage', () => {
    mockStorage.getItem.mockReturnValue('es');
    
    const result = detector.detectFromStorage();
    
    expect(result).toBe('es');
    expect(mockStorage.getItem).toHaveBeenCalledWith('preferred-language');
  });
  
  it('should fallback to browser language when storage is empty', () => {
    mockStorage.getItem.mockReturnValue(null);
    Object.defineProperty(navigator, 'language', { value: 'fr-FR', configurable: true });
    
    const result = detector.detectFromBrowser();
    
    expect(result).toBe('fr');
  });
});

// Translation Provider Tests
describe('TranslationProvider', () => {
  let provider: TranslationProvider;
  let mockStore: jest.Mocked<TranslationStore>;
  
  beforeEach(() => {
    mockStore = createMockTranslationStore();
    provider = new TranslationProvider(mockStore);
  });
  
  it('should translate simple keys', () => {
    mockStore.getTranslation.mockReturnValue('Hola');
    
    const result = provider.t('common.hello');
    
    expect(result).toBe('Hola');
    expect(mockStore.getTranslation).toHaveBeenCalledWith('common.hello', 'es');
  });
  
  it('should handle interpolation', () => {
    mockStore.getTranslation.mockReturnValue('Hola {{name}}');
    
    const result = provider.t('common.greeting', { name: 'Juan' });
    
    expect(result).toBe('Hola Juan');
  });
  
  it('should fallback to default language for missing translations', () => {
    mockStore.getTranslation.mockReturnValueOnce(null);
    mockStore.getFallbackTranslation.mockReturnValue('Hello');
    
    const result = provider.t('common.hello');
    
    expect(result).toBe('Hello');
    expect(mockStore.getFallbackTranslation).toHaveBeenCalledWith('common.hello');
  });
});
```

#### Integration Testing for i18n Features
```typescript
// Language Switching Integration Tests
describe('Language Switching Integration', () => {
  let app: INestApplication;
  let translationService: TranslationService;
  
  beforeEach(async () => {
    app = await createTestApp();
    translationService = app.get(TranslationService);
  });
  
  it('should switch language and persist preference', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/user/language')
      .send({ language: 'es' })
      .expect(200);
    
    expect(response.body.success).toBe(true);
    
    // Verify language is persisted
    const userPrefs = await translationService.getUserLanguagePreference('user-123');
    expect(userPrefs.selectedLanguage).toBe('es');
  });
  
  it('should serve localized content based on Accept-Language header', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/content/welcome')
      .set('Accept-Language', 'fr-FR,fr;q=0.9,en;q=0.8')
      .expect(200);
    
    expect(response.body.message).toBe('Bienvenue');
    expect(response.body.language).toBe('fr');
  });
});
```

### Theme Management Testing Strategy

#### Unit Testing for Theme Components
```typescript
// Theme Detection Tests
describe('ThemeDetector', () => {
  let detector: ThemeDetector;
  let mockStorage: jest.Mocked<Storage>;
  let mockMediaQuery: jest.Mocked<MediaQueryList>;
  
  beforeEach(() => {
    mockStorage = createMockStorage();
    mockMediaQuery = createMockMediaQuery();
    detector = new ThemeDetector(mockStorage);
  });
  
  it('should detect theme from storage', () => {
    mockStorage.getItem.mockReturnValue('dark');
    
    const result = detector.detectFromStorage();
    
    expect(result).toBe('dark');
    expect(mockStorage.getItem).toHaveBeenCalledWith('preferred-theme');
  });
  
  it('should detect system theme preference', () => {
    mockMediaQuery.matches = true;
    Object.defineProperty(window, 'matchMedia', {
      value: jest.fn().mockReturnValue(mockMediaQuery)
    });
    
    const result = detector.detectFromSystem();
    
    expect(result).toBe('dark');
  });
  
  it('should watch for system theme changes', () => {
    const callback = jest.fn();
    
    detector.watchSystemTheme(callback);
    
    // Simulate system theme change
    mockMediaQuery.addEventListener.mock.calls[0][1]({ matches: false });
    
    expect(callback).toHaveBeenCalledWith('light');
  });
});

// Theme Provider Tests
describe('ThemeProvider', () => {
  let provider: ThemeProvider;
  let mockStore: jest.Mocked<ThemeStore>;
  
  beforeEach(() => {
    mockStore = createMockThemeStore();
    provider = new ThemeProvider(mockStore);
  });
  
  it('should apply theme configuration', () => {
    const themeConfig = createMockThemeConfig('dark');
    mockStore.loadTheme.mockReturnValue(themeConfig);
    
    provider.changeTheme('dark');
    
    expect(mockStore.loadTheme).toHaveBeenCalledWith('dark');
    expect(mockStore.applyTheme).toHaveBeenCalledWith(themeConfig);
  });
  
  it('should validate theme compatibility', () => {
    const invalidTheme = createMockThemeConfig('invalid', { missingColors: true });
    mockStore.loadTheme.mockReturnValue(invalidTheme);
    
    expect(() => provider.changeTheme('invalid')).toThrow('Invalid theme configuration');
  });
});
```

#### Integration Testing for Theme Features
```typescript
// Theme Switching Integration Tests
describe('Theme Switching Integration', () => {
  let app: INestApplication;
  let themeService: ThemeService;
  
  beforeEach(async () => {
    app = await createTestApp();
    themeService = app.get(ThemeService);
  });
  
  it('should switch theme and update CSS variables', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/user/theme')
      .send({ theme: 'dark' })
      .expect(200);
    
    expect(response.body.success).toBe(true);
    expect(response.body.appliedTheme).toBe('dark');
    
    // Verify theme is persisted
    const userPrefs = await themeService.getUserThemePreference('user-123');
    expect(userPrefs.selectedTheme).toBe('dark');
  });
  
  it('should serve theme-specific assets', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/theme/dark/variables.css')
      .expect(200);
    
    expect(response.headers['content-type']).toContain('text/css');
    expect(response.text).toContain('--color-primary: #3b82f6');
  });
});
```

#### End-to-End Testing for i18n and Themes
```typescript
// E2E Tests for Combined i18n and Theme Features
describe('E2E: Internationalization and Theme Integration', () => {
  let browser: Browser;
  let page: Page;
  
  beforeEach(async () => {
    browser = await puppeteer.launch();
    page = await browser.newPage();
  });
  
  afterEach(async () => {
    await browser.close();
  });
  
  it('should maintain language and theme preferences across sessions', async () => {
    // Navigate to application
    await page.goto('http://localhost:3000');
    
    // Change language to Spanish
    await page.click('[data-testid="language-switcher"]');
    await page.click('[data-testid="language-es"]');
    
    // Change theme to dark
    await page.click('[data-testid="theme-switcher"]');
    await page.click('[data-testid="theme-dark"]');
    
    // Verify changes are applied
    const welcomeText = await page.textContent('[data-testid="welcome-message"]');
    expect(welcomeText).toBe('Bienvenido');
    
    const bodyClass = await page.getAttribute('body', 'class');
    expect(bodyClass).toContain('theme-dark');
    
    // Reload page and verify preferences persist
    await page.reload();
    
    const persistedWelcome = await page.textContent('[data-testid="welcome-message"]');
    expect(persistedWelcome).toBe('Bienvenido');
    
    const persistedTheme = await page.getAttribute('body', 'class');
    expect(persistedTheme).toContain('theme-dark');
  });
  
  it('should handle RTL languages correctly', async () => {
    await page.goto('http://localhost:3000');
    
    // Switch to Arabic (RTL language)
    await page.click('[data-testid="language-switcher"]');
    await page.click('[data-testid="language-ar"]');
    
    // Verify RTL direction is applied
    const htmlDir = await page.getAttribute('html', 'dir');
    expect(htmlDir).toBe('rtl');
    
    // Verify text alignment
    const textAlign = await page.evaluate(() => {
      const element = document.querySelector('[data-testid="main-content"]');
      return window.getComputedStyle(element).textAlign;
    });
    expect(textAlign).toBe('right');
  });
});
```

## Deployment and Containerization

### Docker Configuration Strategy

Each service and application in the monorepo has its own Docker configuration optimized for its specific needs while sharing common patterns.

**Multi-Stage Build Pattern:**
```dockerfile
# Example Dockerfile for NestJS services
FROM node:18-alpine AS base
WORKDIR /app
COPY package*.json ./
COPY pnpm-lock.yaml ./

FROM base AS dependencies
RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

FROM dependencies AS build
COPY . .
RUN pnpm build

FROM node:18-alpine AS production
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package*.json ./
EXPOSE 3000
CMD ["node", "dist/main"]
```

### Independent Deployment Architecture

```mermaid
graph TD
    subgraph "CI/CD Pipeline"
        SOURCE[Source Code Changes]
        BUILD[Build & Test]
        PACKAGE[Package Services]
        DEPLOY[Deploy Services]
    end
    
    subgraph "Deployment Targets"
        BFF_DEPLOY[BFF Service Deployment]
        ADMIN_DEPLOY[Admin Service Deployment]
        STOREFRONT_DEPLOY[Storefront Deployment]
        ADMIN_FRONTEND_DEPLOY[Admin Frontend Deployment]
    end
    
    subgraph "Infrastructure"
        K8S[Kubernetes Cluster]
        REGISTRY[Container Registry]
        LB[Load Balancer]
    end
    
    SOURCE --> BUILD
    BUILD --> PACKAGE
    PACKAGE --> DEPLOY
    
    DEPLOY --> BFF_DEPLOY
    DEPLOY --> ADMIN_DEPLOY
    DEPLOY --> STOREFRONT_DEPLOY
    DEPLOY --> ADMIN_FRONTEND_DEPLOY
    
    BFF_DEPLOY --> K8S
    ADMIN_DEPLOY --> K8S
    STOREFRONT_DEPLOY --> K8S
    ADMIN_FRONTEND_DEPLOY --> K8S
    
    PACKAGE --> REGISTRY
    K8S --> LB
```

### Environment Configuration Management

**Configuration Strategy:**
- **Environment Variables**: Service-specific configuration
- **Shared Configuration**: Common settings across services
- **Secret Management**: Secure handling of API keys and credentials
- **Feature Flags**: Runtime configuration for gradual rollouts

```typescript
// Shared configuration interface
interface ServiceConfiguration {
  environment: 'development' | 'staging' | 'production';
  port: number;
  cors: {
    origin: string[];
    credentials: boolean;
  };
  commercetools: {
    projectKey: string;
    clientId: string;
    clientSecret: string;
    apiUrl: string;
    authUrl: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  logging: {
    level: string;
    format: 'json' | 'text';
  };
  tracing: {
    enabled: boolean;
    endpoint: string;
  };
}
```

### Kubernetes Deployment Configuration

The deployment strategy uses **Helm charts with Kustomize overlays and Flux CD** for GitOps-based continuous deployment, avoiding native Kubernetes deployment files.

#### Helm Chart Structure

**Base Helm Chart Template (`charts/composable-services/`):**
```
charts/composable-services/
├── Chart.yaml
├── values.yaml
├── values-dev.yaml
├── values-staging.yaml
├── values-prod.yaml
└── templates/
    ├── deployment.yaml
    ├── service.yaml
    ├── configmap.yaml
    ├── secret.yaml
    ├── hpa.yaml
    └── ingress.yaml
```

**Chart.yaml:**
```yaml
apiVersion: v2
name: composable-services
description: A Helm chart for composable e-commerce services
type: application
version: 0.1.0
appVersion: "1.0.0"
dependencies:
  - name: redis
    version: "17.3.7"
    repository: "https://charts.bitnami.com/bitnami"
    condition: redis.enabled
```

**Base values.yaml:**
```yaml
# Global configuration
global:
  imageRegistry: "registry.example.com"
  imagePullSecrets: []
  storageClass: ""

# BFF Service configuration
bffService:
  enabled: true
  name: bff-service
  image:
    repository: composable-services/bff-service
    tag: "latest"
    pullPolicy: IfNotPresent
  replicaCount: 3
  resources:
    requests:
      memory: "256Mi"
      cpu: "250m"
    limits:
      memory: "512Mi"
      cpu: "500m"
  service:
    type: ClusterIP
    port: 80
    targetPort: 3000
  env:
    NODE_ENV: "production"
  autoscaling:
    enabled: true
    minReplicas: 2
    maxReplicas: 10
    targetCPUUtilizationPercentage: 70

# Admin Service configuration
adminService:
  enabled: true
  name: admin-service
  image:
    repository: composable-services/admin-service
    tag: "latest"
    pullPolicy: IfNotPresent
  replicaCount: 2
  resources:
    requests:
      memory: "256Mi"
      cpu: "250m"
    limits:
      memory: "512Mi"
      cpu: "500m"
  service:
    type: ClusterIP
    port: 80
    targetPort: 3001
  env:
    NODE_ENV: "production"
  autoscaling:
    enabled: true
    minReplicas: 1
    maxReplicas: 5
    targetCPUUtilizationPercentage: 70

# Storefront configuration
storefront:
  enabled: true
  name: storefront
  image:
    repository: composable-services/storefront
    tag: "latest"
    pullPolicy: IfNotPresent
  replicaCount: 3
  resources:
    requests:
      memory: "128Mi"
      cpu: "100m"
    limits:
      memory: "256Mi"
      cpu: "200m"
  service:
    type: ClusterIP
    port: 80
    targetPort: 3000

# Admin Frontend configuration
adminFrontend:
  enabled: true
  name: admin-frontend
  image:
    repository: composable-services/admin-frontend
    tag: "latest"
    pullPolicy: IfNotPresent
  replicaCount: 2
  resources:
    requests:
      memory: "128Mi"
      cpu: "100m"
    limits:
      memory: "256Mi"
      cpu: "200m"
  service:
    type: ClusterIP
    port: 80
    targetPort: 3000

# Redis configuration
redis:
  enabled: true
  auth:
    enabled: false
  master:
    persistence:
      enabled: true
      size: 8Gi

# Ingress configuration
ingress:
  enabled: true
  className: "nginx"
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
  hosts:
    - host: api.commerce.example.com
      paths:
        - path: /bff
          pathType: Prefix
          service: bff-service
        - path: /admin
          pathType: Prefix
          service: admin-service
    - host: commerce.example.com
      paths:
        - path: /
          pathType: Prefix
          service: storefront
    - host: admin.commerce.example.com
      paths:
        - path: /
          pathType: Prefix
          service: admin-frontend
  tls:
    - secretName: commerce-tls
      hosts:
        - api.commerce.example.com
        - commerce.example.com
        - admin.commerce.example.com
```

**Deployment Template (`templates/deployment.yaml`):**
```yaml
{{- range $service := list "bffService" "adminService" "storefront" "adminFrontend" }}
{{- $config := index $.Values $service }}
{{- if $config.enabled }}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ $config.name }}
  labels:
    app: {{ $config.name }}
    chart: {{ include "composable-services.chart" $ }}
    release: {{ $.Release.Name }}
    heritage: {{ $.Release.Service }}
spec:
  replicas: {{ $config.replicaCount }}
  selector:
    matchLabels:
      app: {{ $config.name }}
      release: {{ $.Release.Name }}
  template:
    metadata:
      labels:
        app: {{ $config.name }}
        release: {{ $.Release.Name }}
    spec:
      containers:
      - name: {{ $config.name }}
        image: "{{ $.Values.global.imageRegistry }}/{{ $config.image.repository }}:{{ $config.image.tag }}"
        imagePullPolicy: {{ $config.image.pullPolicy }}
        ports:
        - containerPort: {{ $config.service.targetPort }}
        env:
        {{- range $key, $value := $config.env }}
        - name: {{ $key }}
          value: {{ $value | quote }}
        {{- end }}
        {{- if eq $service "bffService" "adminService" }}
        - name: COMMERCETOOLS_PROJECT_KEY
          valueFrom:
            secretKeyRef:
              name: commercetools-secrets
              key: project-key
        - name: COMMERCETOOLS_CLIENT_ID
          valueFrom:
            secretKeyRef:
              name: commercetools-secrets
              key: client-id
        - name: COMMERCETOOLS_CLIENT_SECRET
          valueFrom:
            secretKeyRef:
              name: commercetools-secrets
              key: client-secret
        - name: REDIS_HOST
          value: "{{ $.Release.Name }}-redis-master"
        {{- end }}
        {{- if eq $service "adminService" }}
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: auth-secrets
              key: jwt-secret
        {{- end }}
        resources:
          {{- toYaml $config.resources | nindent 10 }}
        {{- if eq $service "bffService" "adminService" }}
        livenessProbe:
          httpGet:
            path: /health
            port: {{ $config.service.targetPort }}
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health/ready
            port: {{ $config.service.targetPort }}
          initialDelaySeconds: 5
          periodSeconds: 5
        {{- end }}
{{- end }}
{{- end }}
```

#### Kustomize Overlays Structure

**Kustomize Directory Structure:**
```
k8s/
├── base/
│   ├── kustomization.yaml
│   └── namespace.yaml
├── overlays/
│   ├── development/
│   │   ├── kustomization.yaml
│   │   ├── values-dev.yaml
│   │   └── patches/
│   │       ├── replica-count.yaml
│   │       └── resource-limits.yaml
│   ├── staging/
│   │   ├── kustomization.yaml
│   │   ├── values-staging.yaml
│   │   └── patches/
│   │       ├── replica-count.yaml
│   │       └── ingress-staging.yaml
│   └── production/
│       ├── kustomization.yaml
│       ├── values-prod.yaml
│       └── patches/
│           ├── replica-count.yaml
│           ├── resource-limits.yaml
│           └── ingress-prod.yaml
```

**Base Kustomization (`k8s/base/kustomization.yaml`):**
```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - namespace.yaml

helmCharts:
  - name: composable-services
    repo: https://charts.example.com/composable-services
    version: 0.1.0
    releaseName: composable-services
    namespace: composable-services
    valuesFile: values.yaml
```

**Production Overlay (`k8s/overlays/production/kustomization.yaml`):**
```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: composable-services-prod

resources:
  - ../../base

helmCharts:
  - name: composable-services
    repo: https://charts.example.com/composable-services
    version: 0.1.0
    releaseName: composable-services-prod
    namespace: composable-services-prod
    valuesFile: values-prod.yaml

patches:
  - path: patches/replica-count.yaml
    target:
      kind: Deployment
      labelSelector: "app in (bff-service,admin-service,storefront,admin-frontend)"
  - path: patches/resource-limits.yaml
    target:
      kind: Deployment
      labelSelector: "app in (bff-service,admin-service)"

images:
  - name: composable-services/bff-service
    newTag: v1.2.3
  - name: composable-services/admin-service
    newTag: v1.2.3
  - name: composable-services/storefront
    newTag: v1.2.3
  - name: composable-services/admin-frontend
    newTag: v1.2.3
```

**Production Values (`k8s/overlays/production/values-prod.yaml`):**
```yaml
global:
  imageRegistry: "registry.example.com"

bffService:
  replicaCount: 5
  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"
  env:
    NODE_ENV: "production"
    LOG_LEVEL: "info"

adminService:
  replicaCount: 3
  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"

storefront:
  replicaCount: 5
  env:
    NEXT_PUBLIC_BFF_URL: "https://api.commerce.example.com/bff"
    NEXT_PUBLIC_ENVIRONMENT: "production"

adminFrontend:
  replicaCount: 3
  env:
    NEXT_PUBLIC_ADMIN_API_URL: "https://api.commerce.example.com/admin"
    NEXT_PUBLIC_AUTH_URL: "https://auth.commerce.example.com"

redis:
  master:
    persistence:
      size: 20Gi
    resources:
      requests:
        memory: "1Gi"
        cpu: "500m"
      limits:
        memory: "2Gi"
        cpu: "1000m"

ingress:
  enabled: true
  hosts:
    - host: api.commerce.example.com
      paths:
        - path: /bff
          pathType: Prefix
          service: bff-service
        - path: /admin
          pathType: Prefix
          service: admin-service
    - host: commerce.example.com
      paths:
        - path: /
          pathType: Prefix
          service: storefront
    - host: admin.commerce.example.com
      paths:
        - path: /
          pathType: Prefix
          service: admin-frontend
```

#### Flux CD GitOps Configuration

**Flux CD Repository Structure:**
```
flux-config/
├── clusters/
│   ├── development/
│   │   ├── flux-system/
│   │   └── composable-services/
│   │       ├── namespace.yaml
│   │       ├── source.yaml
│   │       └── release.yaml
│   ├── staging/
│   │   ├── flux-system/
│   │   └── composable-services/
│   │       ├── namespace.yaml
│   │       ├── source.yaml
│   │       └── release.yaml
│   └── production/
│       ├── flux-system/
│       └── composable-services/
│           ├── namespace.yaml
│           ├── source.yaml
│           └── release.yaml
└── apps/
    └── composable-services/
        ├── base/
        └── overlays/
```

**Flux HelmRelease Configuration (`clusters/production/composable-services/release.yaml`):**
```yaml
apiVersion: helm.toolkit.fluxcd.io/v2beta1
kind: HelmRelease
metadata:
  name: composable-services
  namespace: composable-services-prod
spec:
  interval: 5m
  chart:
    spec:
      chart: composable-services
      version: '>=0.1.0 <1.0.0'
      sourceRef:
        kind: HelmRepository
        name: composable-services-charts
        namespace: flux-system
      interval: 1m
  values:
    global:
      imageRegistry: "registry.example.com"
    bffService:
      replicaCount: 5
      image:
        tag: "v1.2.3"
      resources:
        requests:
          memory: "512Mi"
          cpu: "500m"
        limits:
          memory: "1Gi"
          cpu: "1000m"
    adminService:
      replicaCount: 3
      image:
        tag: "v1.2.3"
    storefront:
      replicaCount: 5
      image:
        tag: "v1.2.3"
      env:
        NEXT_PUBLIC_BFF_URL: "https://api.commerce.example.com/bff"
    adminFrontend:
      replicaCount: 3
      image:
        tag: "v1.2.3"
      env:
        NEXT_PUBLIC_ADMIN_API_URL: "https://api.commerce.example.com/admin"
  postRenderers:
    - kustomize:
        patches:
          - target:
              kind: Deployment
              labelSelector: "app in (bff-service,admin-service)"
            patch: |
              - op: add
                path: /spec/template/spec/containers/0/env/-
                value:
                  name: ENVIRONMENT
                  value: production
  dependsOn:
    - name: redis
      namespace: composable-services-prod
```

**Flux Kustomization Configuration (`clusters/production/composable-services/kustomization.yaml`):**
```yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1beta2
kind: Kustomization
metadata:
  name: composable-services
  namespace: flux-system
spec:
  interval: 10m
  path: "./k8s/overlays/production"
  prune: true
  sourceRef:
    kind: GitRepository
    name: composable-services-config
  validation: client
  healthChecks:
    - apiVersion: apps/v1
      kind: Deployment
      name: bff-service
      namespace: composable-services-prod
    - apiVersion: apps/v1
      kind: Deployment
      name: admin-service
      namespace: composable-services-prod
    - apiVersion: apps/v1
      kind: Deployment
      name: storefront
      namespace: composable-services-prod
    - apiVersion: apps/v1
      kind: Deployment
      name: admin-frontend
      namespace: composable-services-prod
  dependsOn:
    - name: composable-services-secrets
```

**GitRepository Source (`clusters/production/composable-services/source.yaml`):**
```yaml
apiVersion: source.toolkit.fluxcd.io/v1beta2
kind: GitRepository
metadata:
  name: composable-services-config
  namespace: flux-system
spec:
  interval: 1m
  ref:
    branch: main
  url: https://github.com/example/composable-services-config
---
apiVersion: source.toolkit.fluxcd.io/v1beta2
kind: HelmRepository
metadata:
  name: composable-services-charts
  namespace: flux-system
spec:
  interval: 1m
  url: https://charts.example.com/composable-services
```

#### Deployment Workflow

**GitOps Deployment Process:**
1. **Code Changes**: Developers push code changes to application repositories
2. **CI Pipeline**: Builds container images and pushes to registry with semantic versioning
3. **Config Update**: CI updates Helm values or Kustomize patches with new image tags
4. **Flux Sync**: Flux detects changes in config repository and applies to cluster
5. **Health Checks**: Flux monitors deployment health and rollback on failures
6. **Notifications**: Slack/email notifications on deployment status

**Automated Rollback Configuration:**
```yaml
apiVersion: helm.toolkit.fluxcd.io/v2beta1
kind: HelmRelease
metadata:
  name: composable-services
spec:
  # ... other configuration
  upgrade:
    remediation:
      retries: 3
      remediateLastFailure: true
  rollback:
    cleanupOnFail: true
    force: true
    recreate: true
  test:
    enable: true
    timeout: 5m
```

**Multi-Environment Promotion:**
```yaml
# Development auto-deploys from main branch
# Staging requires manual promotion via PR
# Production requires approval workflow

apiVersion: image.toolkit.fluxcd.io/v1beta1
kind: ImageUpdateAutomation
metadata:
  name: composable-services-dev
spec:
  interval: 1m
  sourceRef:
    kind: GitRepository
    name: composable-services-config
  git:
    checkout:
      ref:
        branch: main
    commit:
      author:
        email: fluxcdbot@example.com
        name: fluxcdbot
      messageTemplate: |
        Automated image update
        
        Automation name: {{ .AutomationObject }}
        
        Files:
        {{ range $filename, $_ := .Updated.Files -}}
        - {{ $filename }}
        {{ end -}}
        
        Objects:
        {{ range $resource, $_ := .Updated.Objects -}}
        - {{ $resource.Kind }} {{ $resource.Name }}
        {{ end -}}
        
        Images:
        {{ range .Updated.Images -}}
        - {{.}}
        {{ end -}}
    push:
      branch: main
  update:
    path: "./k8s/overlays/development"
    strategy: Setters
```

## Observability and Monitoring

### Distributed Tracing Implementation

The system implements comprehensive distributed tracing using OpenTelemetry to provide end-to-end visibility across all services and external integrations.

```typescript
// Tracing Configuration
interface TracingConfig {
  serviceName: string;
  serviceVersion: string;
  environment: string;
  jaegerEndpoint?: string;
  samplingRate: number;
  enableConsoleExporter: boolean;
}

// OpenTelemetry Setup
class TracingService {
  private tracer: Tracer;
  
  constructor(config: TracingConfig) {
    const provider = new NodeTracerProvider({
      resource: new Resource({
        [SemanticResourceAttributes.SERVICE_NAME]: config.serviceName,
        [SemanticResourceAttributes.SERVICE_VERSION]: config.serviceVersion,
        [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: config.environment,
      }),
    });
    
    // Configure exporters
    if (config.jaegerEndpoint) {
      provider.addSpanProcessor(
        new BatchSpanProcessor(
          new JaegerExporter({
            endpoint: config.jaegerEndpoint,
          })
        )
      );
    }
    
    if (config.enableConsoleExporter) {
      provider.addSpanProcessor(
        new BatchSpanProcessor(new ConsoleSpanExporter())
      );
    }
    
    provider.register();
    this.tracer = trace.getTracer(config.serviceName, config.serviceVersion);
  }
  
  // Create spans for business operations
  async traceOperation<T>(
    operationName: string,
    operation: (span: Span) => Promise<T>,
    attributes?: Record<string, string | number | boolean>
  ): Promise<T> {
    return this.tracer.startActiveSpan(operationName, async (span) => {
      try {
        if (attributes) {
          span.setAttributes(attributes);
        }
        
        const result = await operation(span);
        span.setStatus({ code: SpanStatusCode.OK });
        return result;
      } catch (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message,
        });
        throw error;
      } finally {
        span.end();
      }
    });
  }
}

// Usage in Services
@Injectable()
export class ProductService {
  constructor(
    private adapter: CommerceAdapter,
    private tracing: TracingService
  ) {}
  
  async createProduct(input: CreateProductInput): Promise<Product> {
    return this.tracing.traceOperation(
      'product.create',
      async (span) => {
        span.setAttributes({
          'product.name': input.name.en || 'unknown',
          'product.type': input.productType?.key || 'unknown',
          'operation.type': 'create'
        });
        
        const result = await this.adapter.createProduct(input);
        
        span.setAttributes({
          'product.id': result.id,
          'product.created': true
        });
        
        return result;
      },
      {
        'service.name': 'product-service',
        'operation.category': 'business-logic'
      }
    );
  }
}
```

### Structured Logging Implementation

```typescript
// Logging Configuration
interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error';
  format: 'json' | 'text';
  enableConsole: boolean;
  enableFile: boolean;
  filePath?: string;
  enableElasticsearch: boolean;
  elasticsearchConfig?: {
    node: string;
    index: string;
  };
}

// Structured Logger
class StructuredLogger {
  private logger: winston.Logger;
  
  constructor(config: LoggingConfig, serviceName: string) {
    const transports: winston.transport[] = [];
    
    if (config.enableConsole) {
      transports.push(new winston.transports.Console({
        format: config.format === 'json' 
          ? winston.format.json()
          : winston.format.simple()
      }));
    }
    
    if (config.enableFile && config.filePath) {
      transports.push(new winston.transports.File({
        filename: config.filePath,
        format: winston.format.json()
      }));
    }
    
    this.logger = winston.createLogger({
      level: config.level,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: {
        service: serviceName,
        environment: process.env.NODE_ENV || 'development'
      },
      transports
    });
  }
  
  // Business operation logging
  logBusinessOperation(
    operation: string,
    status: 'started' | 'completed' | 'failed',
    metadata: Record<string, any> = {},
    correlationId?: string
  ): void {
    this.logger.info('Business operation', {
      operation,
      status,
      correlationId,
      timestamp: new Date().toISOString(),
      ...metadata
    });
  }
  
  // Error logging with context
  logError(
    error: Error,
    context: string,
    metadata: Record<string, any> = {},
    correlationId?: string
  ): void {
    this.logger.error('Application error', {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      context,
      correlationId,
      timestamp: new Date().toISOString(),
      ...metadata
    });
  }
}
```

### Health Check Implementation

```typescript
// Health Check Service
@Injectable()
export class HealthService {
  constructor(
    private commerceAdapter: CommerceAdapter,
    private redis: Redis,
    private database?: Database
  ) {}
  
  @Get('/health')
  async getHealth(): Promise<HealthCheckResult> {
    const checks = await Promise.allSettled([
      this.checkCommerceConnection(),
      this.checkRedisConnection(),
      this.checkDatabaseConnection()
    ]);
    
    const results = checks.map((check, index) => ({
      name: ['commerce', 'redis', 'database'][index],
      status: check.status === 'fulfilled' ? 'healthy' : 'unhealthy',
      details: check.status === 'fulfilled' ? check.value : check.reason
    }));
    
    const overallStatus = results.every(r => r.status === 'healthy') 
      ? 'healthy' 
      : 'unhealthy';
    
    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      checks: results,
      version: process.env.APP_VERSION || 'unknown'
    };
  }
  
  private async checkCommerceConnection(): Promise<any> {
    try {
      await this.commerceAdapter.authenticate();
      return { message: 'Commerce platform connection healthy' };
    } catch (error) {
      throw { message: 'Commerce platform connection failed', error: error.message };
    }
  }
  
  private async checkRedisConnection(): Promise<any> {
    try {
      await this.redis.ping();
      return { message: 'Redis connection healthy' };
    } catch (error) {
      throw { message: 'Redis connection failed', error: error.message };
    }
  }
}

interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  checks: HealthCheckItem[];
  version: string;
}

interface HealthCheckItem {
  name: string;
  status: 'healthy' | 'unhealthy';
  details: any;
}
```


### Scaling and Load Balancing

**Horizontal Pod Autoscaler Configuration:**
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: bff-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: bff-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Development Environment Setup

**Docker Compose for Local Development:**
```yaml
version: '3.8'
services:
  bff-service:
    build:
      context: ./apps/bff-service
      dockerfile: Dockerfile.dev
    ports:
      - "3001:3000"
    environment:
      - NODE_ENV=development
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis
    volumes:
      - ./apps/bff-service:/app
      - /app/node_modules

  admin-service:
    build:
      context: ./apps/admin-service
      dockerfile: Dockerfile.dev
    ports:
      - "3002:3000"
    environment:
      - NODE_ENV=development
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis

  storefront:
    build:
      context: ./apps/storefront
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_BFF_URL=http://bff-service:3000/graphql
    depends_on:
      - bff-service

  admin-frontend:
    build:
      context: ./apps/admin-frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3003:3000"
    environment:
      - NEXT_PUBLIC_ADMIN_API_URL=http://admin-service:3000/graphql
    depends_on:
      - admin-service

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  redis_data:
```

This comprehensive design document provides the foundation for implementing the multi-service e-commerce monorepo with commercetools integration, covering all aspects from architecture and API design to security, testing strategies, and deployment. The design emphasizes modularity, scalability, and maintainability while providing clear implementation guidance for the development team.
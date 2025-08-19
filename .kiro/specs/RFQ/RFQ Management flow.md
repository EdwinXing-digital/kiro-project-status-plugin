 ```mermaid
flowchart TD
    Start([Customer Submits RFQ]) --> A([Submitted])
    A -- "Customer Cancels" --> B([Cancelled])
    A -- "Auto-Expire" --> C([Expired])
    A -- "Seller Declines" --> D([Declined])
    A -- "Seller update RFQ & Creates Quote" --> E([Accepted])
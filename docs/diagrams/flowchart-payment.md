# Flowchart — Payment Recording

```mermaid
flowchart TD
    A([Start]) --> B["Landlord opens an invoice"]
    B --> C{"Invoice belongs to<br/>this landlord?"}
    C -- No --> N404["404 Not found"]
    C -- Yes --> D["Show invoice, payments and balance"]
    D --> E{"Balance > 0?"}
    E -- No --> P["Invoice is fully paid:<br/>no payment form"]
    E -- Yes --> F["Landlord enters amount, method,<br/>date paid and reference"]
    F --> G{"Amount > 0 and<br/>amount <= balance?"}
    G -- No --> X["Show error on the invoice page"]
    X --> F
    G -- Yes --> H{"Valid method and<br/>date not in the future?"}
    H -- No --> X
    H -- Yes --> I["Generate receipt number RCT-YYYY-NNNN"]
    I --> J["INSERT payment"]
    J --> K["Recalculate invoice status<br/>paid / partial / overdue / unpaid"]
    K --> L["Redirect to printable receipt"]
    L --> M{"Print?"}
    M -- Yes --> Q["Browser print<br/>(print CSS hides navigation)"]
    M -- No --> Z
    Q --> Z([End])
    P --> Z
    N404 --> Z
```

The invoice status rule (one helper, `invoiceStatus()` in `src/db.js`):

```mermaid
flowchart TD
    S([Invoice]) --> A{"Total paid >= amount?"}
    A -- Yes --> PAID["paid"]
    A -- No --> B{"Due date has passed?"}
    B -- Yes --> OVER["overdue"]
    B -- No --> C{"Total paid > 0?"}
    C -- Yes --> PART["partial"]
    C -- No --> UNP["unpaid"]
```

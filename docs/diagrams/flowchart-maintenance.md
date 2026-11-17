# Flowchart — Maintenance Request

```mermaid
flowchart TD
    A([Start]) --> B["Tenant opens Maintenance page"]
    B --> C{"Tenant has an<br/>active lease?"}
    C -- No --> D["Show message:<br/>active lease required"]
    D --> Z([End])
    C -- Yes --> E["Tenant enters title, description<br/>and priority"]
    E --> F{"Input valid?"}
    F -- No --> G["Show validation errors"]
    G --> E
    F -- Yes --> H["INSERT request for the tenant's<br/>CURRENT unit (status = open)"]
    H --> I["Request appears on the landlord's<br/>dashboard and Maintenance page"]
    I --> J["Landlord updates status<br/>open / in_progress / resolved / closed<br/>and adds a note"]
    J --> K{"Request belongs to one<br/>of the landlord's units?"}
    K -- No --> N["404 Not found"]
    K -- Yes --> L["UPDATE status, landlord_note, updated_at"]
    L --> M["Tenant sees new status and note"]
    M --> Z
    N --> Z
```

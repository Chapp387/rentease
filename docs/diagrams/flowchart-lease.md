# Flowchart — Lease Creation

```mermaid
flowchart TD
    A([Start]) --> B["Landlord opens New lease form"]
    B --> C["Form lists landlord's VACANT units<br/>and all tenant accounts"]
    C --> D["Landlord selects unit, tenant, dates,<br/>rent, deposit and frequency"]
    D --> E{"Unit belongs to landlord<br/>and is vacant?"}
    E -- No --> X["Show validation errors"]
    E -- Yes --> F{"Tenant exists and has<br/>no active lease?"}
    F -- No --> X
    F -- Yes --> G{"Dates valid and<br/>end date after start date?"}
    G -- No --> X
    G -- Yes --> H{"Rent blank?"}
    H -- Yes --> I["Use the unit's rent amount"]
    H -- No --> J{"Rent > 0 and deposit >= 0?"}
    I --> K
    J -- No --> X
    J -- Yes --> K["BEGIN TRANSACTION"]
    X --> D
    K --> L["INSERT lease (status = active)"]
    L --> M["UPDATE unit status = occupied"]
    M --> N["Create first invoice<br/>INV-YYYY-NNNN, due on start date"]
    N --> O["COMMIT"]
    O --> P["Show lease page with first invoice"]
    P --> Z([End])
```

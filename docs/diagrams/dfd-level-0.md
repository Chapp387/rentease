# Data Flow Diagram — Level 0 (Context Diagram)

The whole system is shown as a single process with the three external entities.

```mermaid
flowchart LR
    A["Admin"]
    L["Landlord"]
    T["Tenant"]
    S(("0<br/>RentEase<br/>Rental Management<br/>System"))

    A -- "login details, user account data" --> S
    S -- "system statistics, user lists, all records (read-only)" --> A

    L -- "login details, property & unit data, lease details, invoice data, payment details, maintenance updates" --> S
    S -- "dashboard figures, lease & invoice lists, receipts, maintenance requests" --> L

    T -- "login / registration details, maintenance requests" --> S
    S -- "lease details, invoices, balance owed, receipts, maintenance status & notes" --> T
```

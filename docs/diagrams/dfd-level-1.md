# Data Flow Diagram — Level 1

Level 1 breaks the system (process 0) into its main processes and data stores.
Data stores are the database tables (D1–D7).

```mermaid
flowchart LR
    A["Admin"]
    L["Landlord"]
    T["Tenant"]

    P1(("1.0<br/>Authenticate<br/>& manage accounts"))
    P2(("2.0<br/>Manage properties<br/>& units"))
    P3(("3.0<br/>Manage leases"))
    P4(("4.0<br/>Billing:<br/>invoices & payments"))
    P5(("5.0<br/>Maintenance<br/>requests"))
    P6(("6.0<br/>Reports &<br/>dashboards"))

    D1[("D1 users")]
    D2[("D2 properties")]
    D3[("D3 units")]
    D4[("D4 leases")]
    D5[("D5 invoices")]
    D6[("D6 payments")]
    D7[("D7 maintenance_requests")]

    A -- "credentials, user data" --> P1
    L -- "credentials, tenant accounts" --> P1
    T -- "credentials, registration" --> P1
    P1 <-- "user records" --> D1

    L -- "property & unit details" --> P2
    P2 <--> D2
    P2 <--> D3

    L -- "lease details / end lease" --> P3
    D1 -- "tenant list" --> P3
    P3 <--> D4
    P3 -- "unit status occupied/vacant" --> D3
    P3 -- "first invoice" --> P4

    L -- "invoice & payment details" --> P4
    P4 <--> D5
    P4 <--> D6
    P4 -- "receipt" --> L
    P4 -- "invoices, receipts" --> T

    T -- "new request" --> P5
    L -- "status & note" --> P5
    P5 <--> D7
    D4 -- "tenant's current unit" --> P5
    P5 -- "status & notes" --> T

    D1 & D2 & D3 & D4 & D5 & D6 & D7 --> P6
    P6 -- "system statistics" --> A
    P6 -- "landlord dashboard" --> L
    P6 -- "tenant dashboard" --> T
```

| Process | Description | Source file |
|---|---|---|
| 1.0 | Login, logout, registration, profile, admin user management | `src/routes/auth.js`, `src/routes/admin.js` |
| 2.0 | Property and unit CRUD with ownership checks | `src/routes/landlord.js` |
| 3.0 | Create lease (unit → occupied, first invoice), end lease (unit → vacant) | `src/routes/landlord.js` |
| 4.0 | Generate invoices, record payments, derive invoice status, receipts | `src/routes/landlord.js`, `src/db.js` |
| 5.0 | Tenant submits requests, landlord updates status/note | `src/routes/tenant.js`, `src/routes/landlord.js` |
| 6.0 | Dashboard statistics for each role | `src/routes/*.js`, `src/queries.js` |

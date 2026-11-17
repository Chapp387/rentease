# Entity Relationship Diagram (ERD)

RentEase stores its data in seven SQLite tables (plus a `sessions` table used only for logins).
All foreign keys are enforced (`PRAGMA foreign_keys = ON`) and most use `ON DELETE CASCADE`.

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : "owns (landlord)"
    PROPERTIES ||--|{ UNITS : "contains"
    UNITS ||--o{ LEASES : "is let through"
    USERS ||--o{ LEASES : "rents (tenant)"
    LEASES ||--o{ INVOICES : "is billed by"
    INVOICES ||--o{ PAYMENTS : "is settled by"
    USERS ||--o{ PAYMENTS : "records"
    UNITS ||--o{ MAINTENANCE_REQUESTS : "has"
    USERS ||--o{ MAINTENANCE_REQUESTS : "submits (tenant)"

    USERS {
        int id PK
        text name
        text email UK
        text phone
        text password_hash
        text role "admin | landlord | tenant"
        text created_at
    }
    PROPERTIES {
        int id PK
        int landlord_id FK "users.id, cascade"
        text name
        text address
        text city
        text type "apartment | house | duplex | hostel | commercial"
        text description
        text created_at
    }
    UNITS {
        int id PK
        int property_id FK "properties.id, cascade"
        text unit_number "unique per property"
        int bedrooms
        int bathrooms
        real rent_amount
        text status "vacant | occupied | maintenance"
    }
    LEASES {
        int id PK
        int unit_id FK "units.id, cascade"
        int tenant_id FK "users.id, cascade"
        text start_date
        text end_date
        real rent_amount
        real deposit
        text rent_frequency "monthly | yearly"
        text status "active | ended"
        text created_at
    }
    INVOICES {
        int id PK
        int lease_id FK "leases.id, cascade"
        text invoice_number UK "INV-2026-0001"
        real amount
        text due_date
        text period_label "2026 Annual Rent"
        text status "unpaid | partial | paid | overdue"
        text created_at
    }
    PAYMENTS {
        int id PK
        int invoice_id FK "invoices.id, cascade"
        real amount
        text method "cash | transfer | pos | cheque"
        text reference
        text paid_on
        int recorded_by FK "users.id, set null"
        text receipt_number UK "RCT-2026-0001"
        text created_at
    }
    MAINTENANCE_REQUESTS {
        int id PK
        int unit_id FK "units.id, cascade"
        int tenant_id FK "users.id, cascade"
        text title
        text description
        text priority "low | medium | high | urgent"
        text status "open | in_progress | resolved | closed"
        text landlord_note
        text created_at
        text updated_at
    }
```

## Relationship summary

| Relationship | Cardinality | Meaning |
|---|---|---|
| users → properties | 1 : N | A landlord owns many properties |
| properties → units | 1 : N | A property is divided into units (flats, rooms, shops) |
| units → leases | 1 : N | A unit has many leases over time, but at most one **active** lease |
| users → leases | 1 : N | A tenant can have many leases over time (one active at a time) |
| leases → invoices | 1 : N | Each lease is billed by one or more invoices |
| invoices → payments | 1 : N | An invoice can be paid in instalments |
| users → payments | 1 : N | The landlord who recorded the payment (`recorded_by`) |
| units → maintenance_requests | 1 : N | Problems reported for a unit |
| users → maintenance_requests | 1 : N | The tenant who reported the problem |

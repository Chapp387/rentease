# Use Case Diagram

Mermaid has no dedicated UML use-case diagram, so the actors are drawn on the left/right and
the use cases (rounded boxes) are grouped inside the RentEase system boundary.

```mermaid
flowchart LR
    Admin(["👤 Admin"])
    Landlord(["👤 Landlord"])
    Tenant(["👤 Tenant"])

    subgraph RentEase["RentEase System"]
        direction TB
        UC1(["Log in / Log out"])
        UC2(["Register account"])
        UC3(["Manage own profile & password"])

        UC10(["View system dashboard"])
        UC11(["Manage users (create, edit, delete)"])
        UC12(["View all properties, leases, invoices, payments, maintenance"])

        UC20(["View landlord dashboard"])
        UC21(["Manage properties"])
        UC22(["Manage units & unit status"])
        UC23(["Create tenant account"])
        UC24(["Create lease"])
        UC25(["End lease"])
        UC26(["Generate invoice"])
        UC27(["Record payment"])
        UC28(["Print receipt"])
        UC29(["Update maintenance request"])

        UC30(["View tenant dashboard & lease"])
        UC31(["View invoices & payment history"])
        UC32(["Submit maintenance request"])
        UC33(["Track maintenance status"])
    end

    Admin --- UC1
    Admin --- UC3
    Admin --- UC10
    Admin --- UC11
    Admin --- UC12
    Admin --- UC28

    Landlord --- UC1
    Landlord --- UC2
    Landlord --- UC3
    Landlord --- UC20
    Landlord --- UC21
    Landlord --- UC22
    Landlord --- UC23
    Landlord --- UC24
    Landlord --- UC25
    Landlord --- UC26
    Landlord --- UC27
    Landlord --- UC28
    Landlord --- UC29

    UC1 --- Tenant
    UC2 --- Tenant
    UC3 --- Tenant
    UC30 --- Tenant
    UC31 --- Tenant
    UC28 --- Tenant
    UC32 --- Tenant
    UC33 --- Tenant

    UC24 -. "«include» auto-generate first invoice" .-> UC26
    UC27 -. "«include» generate receipt number" .-> UC28
```

## Actors

| Actor | Description |
|---|---|
| **Admin** | System administrator. Manages user accounts and has a read-only view of all records. Cannot self-register (seeded or created by another admin). |
| **Landlord** | Property owner or manager. Manages their own properties, units, leases, invoices, payments and maintenance requests. |
| **Tenant** | Person renting a unit. Views their lease, invoices and receipts and reports maintenance problems. |

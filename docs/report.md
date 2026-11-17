# DESIGN AND IMPLEMENTATION OF A WEB-BASED PROPERTY RENTAL MANAGEMENT SYSTEM (RENTEASE)

**BY**

**[STUDENT FULL NAME]**
**[MATRIC NUMBER]**

A PROJECT SUBMITTED TO THE DEPARTMENT OF **[DEPARTMENT NAME]**,
**[FACULTY / SCHOOL NAME]**, **[INSTITUTION NAME]**,
IN PARTIAL FULFILMENT OF THE REQUIREMENTS FOR THE AWARD OF THE DEGREE OF
**[BACHELOR OF SCIENCE (B.Sc.) IN COMPUTER SCIENCE]**

**[MONTH, YEAR]**

---

## CERTIFICATION

This is to certify that this project, titled *"Design and Implementation of a Web-Based Property Rental
Management System (RentEase)"*, was carried out by **[STUDENT FULL NAME]** with matriculation number
**[MATRIC NUMBER]** in the Department of **[DEPARTMENT NAME]**, **[INSTITUTION NAME]**, under my
supervision.

| | |
|---|---|
| ______________________________ | ______________________________ |
| **[SUPERVISOR'S NAME]** | Date |
| Project Supervisor | |
| | |
| ______________________________ | ______________________________ |
| **[HEAD OF DEPARTMENT'S NAME]** | Date |
| Head of Department | |
| | |
| ______________________________ | ______________________________ |
| **[EXTERNAL EXAMINER'S NAME]** | Date |
| External Examiner | |

---

## DEDICATION

This project is dedicated to **[DEDICATION — e.g. Almighty God and my parents]**.

---

## ACKNOWLEDGEMENTS

I am grateful to my supervisor, **[SUPERVISOR'S NAME]**, for guidance and constructive criticism
throughout this project. I also thank the Head of Department, **[HEAD OF DEPARTMENT'S NAME]**, and all
lecturers of the Department of **[DEPARTMENT NAME]** for the knowledge they shared with me during my
studies. My sincere appreciation goes to **[FAMILY / FRIENDS / SPONSORS]** for their support.

---

## ABSTRACT

Many landlords and property managers in Nigeria still manage rental properties with notebooks,
receipt booklets, spreadsheets and phone calls. This makes it difficult to know which units are vacant,
which tenants owe rent, when leases will expire and which repairs are outstanding, and it leads to
lost receipts, disputes and delayed maintenance. This project designed and implemented **RentEase**, a
web-based Property Rental Management System that supports three user roles: Administrator, Landlord and
Tenant. Landlords can register properties and units, create tenant accounts and leases, generate rent
invoices, record payments and print receipts, and respond to maintenance requests. Tenants can view
their current lease, balance owed, invoices and receipts, and submit maintenance requests. The
administrator manages user accounts and monitors system-wide statistics such as occupancy rate, total
invoiced, total collected and outstanding arrears. The system was developed using the Waterfall model
with Node.js and the Express framework, server-rendered EJS templates, and an SQLite database accessed
through the better-sqlite3 library. Security measures include bcrypt password hashing, session
regeneration on login, httpOnly and sameSite cookies, parameterised SQL queries, role and ownership
checks on every route, HTML escaping of user input and server-side input validation. The application is
packaged as a Docker container and deployed on a Dokploy server behind the Traefik reverse proxy.
Functional testing of 40 test cases covering authentication, access control and all create, edit,
delete, lease, invoice, payment, receipt and maintenance workflows passed successfully. The system
reduces manual record keeping, gives landlords an accurate real-time view of their rental business and
gives tenants transparent access to their records.

**Keywords:** property management, rental management, web application, Node.js, SQLite, invoicing.

---

## TABLE OF CONTENTS

- Title Page
- Certification
- Dedication
- Acknowledgements
- Abstract
- [Chapter One: Introduction](#chapter-one-introduction)
  - 1.1 Background of the Study
  - 1.2 Statement of the Problem
  - 1.3 Aim and Objectives of the Study
  - 1.4 Significance of the Study
  - 1.5 Scope and Limitations of the Study
  - 1.6 Definition of Terms
- [Chapter Two: Literature Review](#chapter-two-literature-review)
- [Chapter Three: System Analysis and Design](#chapter-three-system-analysis-and-design)
- [Chapter Four: System Implementation and Testing](#chapter-four-system-implementation-and-testing)
- [Chapter Five: Summary, Conclusion and Recommendations](#chapter-five-summary-conclusion-and-recommendations)
- [References](#references)
- [Appendix A: Source Code Structure](#appendix-a-source-code-structure)
- [Appendix B: Installation Guide](#appendix-b-installation-guide)

### List of Figures

| Figure | Title | File |
|---|---|---|
| 3.1 | Use Case Diagram | [`diagrams/use-case.md`](diagrams/use-case.md) |
| 3.2 | Context Diagram (DFD Level 0) | [`diagrams/dfd-level-0.md`](diagrams/dfd-level-0.md) |
| 3.3 | Data Flow Diagram Level 1 | [`diagrams/dfd-level-1.md`](diagrams/dfd-level-1.md) |
| 3.4 | Entity Relationship Diagram | [`diagrams/erd.md`](diagrams/erd.md) |
| 3.5 | System Architecture | [`diagrams/architecture.md`](diagrams/architecture.md) |
| 3.6 | Flowchart: Login | [`diagrams/flowchart-login.md`](diagrams/flowchart-login.md) |
| 3.7 | Flowchart: Lease Creation | [`diagrams/flowchart-lease.md`](diagrams/flowchart-lease.md) |
| 3.8 | Flowchart: Payment Recording and Invoice Status | [`diagrams/flowchart-payment.md`](diagrams/flowchart-payment.md) |
| 3.9 | Flowchart: Maintenance Request | [`diagrams/flowchart-maintenance.md`](diagrams/flowchart-maintenance.md) |
| 4.1 – 4.23 | Screens of the system (desktop, phone and A4 print) | [`screenshots/`](screenshots/) — see Section 4.5 |

### List of Tables

| Table | Title |
|---|---|
| 3.1 | Functional requirements |
| 3.2 | Non-functional requirements |
| 3.3 – 3.9 | Database table descriptions |
| 4.1 | Tools and technologies |
| 4.2 | Security measures |
| 4.3 | Test cases and results |

---

# CHAPTER ONE: INTRODUCTION

## 1.1 Background of the Study

Housing is one of the most basic human needs, and in Nigerian cities such as Lagos, Abuja, Port Harcourt
and Ibadan a large proportion of residents live in rented accommodation. Rental properties range from
single rooms and self-contained flats to duplexes, student hostels around universities, and commercial
shops and offices. The landlords who own these properties, and the estate agents or caretakers who manage
them for owners, must keep track of many things: which units are vacant or occupied, who the tenants are,
when each tenancy starts and ends, how much rent is due and when, what has been paid, and which repairs
are pending.

Traditionally this information is recorded manually in notebooks, receipt booklets and, increasingly,
spreadsheets, while communication with tenants happens by phone calls, text messages and in-person visits.
In Nigeria rent is commonly paid yearly in advance, often in instalments, and tenants normally pay a
caution (security) deposit. Keeping accurate, retrievable records of these transactions is important both
for the landlord's business and for resolving disputes, which tenancy laws such as the Lagos State Tenancy
Law of 2011 seek to regulate.

Advances in web technologies make it possible to build simple, low-cost systems that run in any web
browser on a laptop or mobile phone. A web-based rental management system centralises property, tenant,
lease and payment information in one database, automates repetitive tasks such as generating invoices and
receipt numbers, and gives each stakeholder (owner, manager, tenant) access to the information relevant to
them. This project, **RentEase**, applies these ideas to the needs of small and medium-scale landlords.

## 1.2 Statement of the Problem

The manual approach to rental management currently used by many landlords has the following problems:

1. **Poor record keeping:** paper records and receipt booklets are easily lost, damaged or altered, and it
   is time-consuming to find the history of a tenant or unit.
2. **Difficulty tracking rent and arrears:** with yearly rent paid in instalments, landlords find it hard
   to know exactly how much each tenant has paid and how much is outstanding, and which payments are overdue.
3. **No real-time view of occupancy:** it is not easy to know at a glance how many units are vacant,
   occupied or under repair, or which leases will expire soon.
4. **Disputes over payments:** tenants who lose handwritten receipts, or receive inconsistent ones, may be
   asked to pay again; there is no reliable shared record both parties can check.
5. **Slow maintenance handling:** repair requests made by phone are forgotten or not followed up, and the
   tenant does not know the status of the request.
6. **Lack of transparency for tenants:** tenants cannot easily see their lease terms, invoices, balances and
   payment history.

## 1.3 Aim and Objectives of the Study

The **aim** of this study is to design and implement a secure, web-based Property Rental Management System
(RentEase) that automates the management of properties, units, tenants, leases, rent invoices, payments and
maintenance requests.

The specific **objectives** are to:

1. Analyse the existing manual method of managing rental properties and identify its weaknesses.
2. Design a relational database that stores users, properties, units, leases, invoices, payments and
   maintenance requests with proper relationships and integrity constraints.
3. Implement role-based access for three types of users — Administrator, Landlord and Tenant — so that each
   user sees only the data and functions relevant to them.
4. Automate lease-related tasks: marking units occupied/vacant, generating the first invoice when a lease is
   created, numbering invoices and receipts, and deriving invoice status (unpaid, partial, paid, overdue)
   from recorded payments.
5. Provide printable payment receipts and dashboards that summarise occupancy, rent collected and arrears.
6. Provide a channel for tenants to submit maintenance requests and for landlords to update their status.
7. Secure the application against common web vulnerabilities and deploy it in a Docker container.

## 1.4 Significance of the Study

- **Landlords and property managers** get an accurate, real-time picture of their rental business
  (occupancy, expected rent, amount collected, arrears and expiring leases) and spend less time on
  paperwork.
- **Tenants** get transparent access to their lease, invoices, balances and receipts, and a reliable way to
  report and track repairs.
- **Administrators** (for example an estate management firm) can manage all user accounts and monitor the
  overall system.
- **Students and researchers** can use the project as a reference for building role-based web applications
  with Node.js and SQLite, and as a basis for further work (online payments, notifications, etc.).

## 1.5 Scope and Limitations of the Study

**Scope.** The system covers:

- user registration (landlord and tenant), login, logout and profile management;
- administrator management of user accounts and read-only monitoring of all records;
- property and unit management by landlords;
- tenant account creation, lease creation and termination;
- invoice generation, payment recording (cash, bank transfer, POS, cheque), automatic invoice status and
  printable receipts;
- maintenance request submission and tracking;
- role-specific dashboards;
- deployment with Docker on a Dokploy server.

**Limitations.**

- Payments are **recorded** by the landlord after they are received; the system does not integrate an
  online payment gateway (e.g. Paystack or Flutterwave).
- No automatic e-mail or SMS notifications are sent (for example rent reminders).
- The system uses SQLite, which is ideal for a single server and a small-to-medium number of users but is
  not designed for very large, multi-server deployments.
- Invoices for later rent periods are generated by the landlord (with the next period suggested by the
  system); they are not created automatically on a schedule.
- File uploads (e.g. photos of a maintenance problem or scanned tenancy agreements) are not supported.
- The system was tested with demonstration data, not in a live production environment with real tenants.

## 1.6 Definition of Terms

| Term | Definition |
|---|---|
| **Landlord** | The owner (or manager) of a property who lets units to tenants. |
| **Tenant** | A person who rents a unit from a landlord under a lease. |
| **Property** | A building or estate owned by a landlord, e.g. a block of flats or a student hostel. |
| **Unit** | A rentable part of a property, e.g. a flat, a room or a shop. |
| **Lease** | An agreement that lets a unit to a tenant between a start date and an end date for an agreed rent. |
| **Caution deposit** | Money paid by the tenant at the start of a lease as security against damage or unpaid rent. |
| **Invoice** | A bill issued to a tenant for rent for a period, with a due date. |
| **Arrears** | Rent that is due but has not been paid (the unpaid balance of invoices). |
| **Receipt** | A document confirming that a payment was received. |
| **Occupancy rate** | The percentage of all units that are currently occupied. |
| **Maintenance request** | A report by a tenant of a problem in their unit that requires repair. |
| **Web application** | A program that runs on a server and is used through a web browser. |
| **Database** | An organised collection of related data stored electronically. |
| **SQL** | Structured Query Language, used to define and query relational databases. |
| **Session** | Server-side data that remembers a logged-in user between requests. |
| **Hashing** | A one-way transformation of a password so the original cannot be recovered. |
| **Docker** | A platform that packages an application and its dependencies into a portable container. |
| **Reverse proxy** | A server (here, Traefik) that receives requests from the internet and forwards them to the application. |

---

# CHAPTER TWO: LITERATURE REVIEW

## 2.1 Introduction

This chapter reviews the concepts behind property rental management, compares manual and computerised
approaches, examines some existing rental/property management systems, and identifies the gap that
RentEase fills.

## 2.2 Property Rental Management

Property (or rental) management is the operation, control and oversight of real estate on behalf of the
owner. Its core activities include marketing vacant units, screening and admitting tenants, preparing
tenancy agreements, collecting rent, keeping financial records, handling maintenance and repairs, and
managing the end of tenancies. In Nigeria these activities are often performed by the landlord personally,
by a caretaker, or by a registered estate surveyor and valuer acting as managing agent. The relationship
between landlord and tenant is regulated by state tenancy laws, such as the Lagos State Tenancy Law (2011),
which among other things addresses advance rent and the issuing of receipts for rent paid
**[to be verified against the law's current text]**.

## 2.3 Manual Rental Management

In the manual approach, information is recorded on paper (tenancy registers, receipt booklets, ledgers) or
in personal spreadsheets, and tenants communicate with landlords by phone or in person. Its advantages are
that it requires no technical skill and no equipment beyond paper. However, as the number of units grows the
following disadvantages become serious:

- records are scattered, can be lost or damaged, and are difficult to search;
- computing balances and arrears by hand is slow and error-prone, especially with instalment payments;
- there is no audit trail of who recorded a payment and when;
- duplicate or missing receipt numbers make receipts easy to dispute;
- information is available only to the person holding the records, not to the tenant;
- maintenance requests are easily forgotten.

## 2.4 Computerised Rental Management

A computerised (information-system) approach stores all records in a central database and provides
programs to capture, process and present the data. Connolly and Begg (2015) describe how a database
management system reduces data redundancy and inconsistency, enforces integrity constraints and allows data
to be shared by many users with controlled access. Applied to rental management, a computerised system can:

- keep a single, consistent record of each property, unit, tenant and lease;
- calculate balances, arrears and statuses automatically from recorded payments;
- generate unique, sequential invoice and receipt numbers;
- give each user role a different view of the data (role-based access control);
- produce dashboards and reports instantly;
- be accessed from anywhere through a web browser.

Web-based systems in particular need no installation on the user's device, and Sommerville (2016) notes that
web-based delivery simplifies the distribution of updates because the software runs on the server. The main
challenges of computerised systems are the cost of development and hosting, the need for basic computer
literacy, and the need to secure the system against attacks such as those listed in the OWASP Top 10
(OWASP Foundation, 2021).

## 2.5 Review of Related Existing Systems

Several commercial property management platforms exist. The descriptions below are general and should be
checked against each product's current website **[to be verified]**.

1. **Buildium** — a cloud-based property management package for residential property managers. It offers
   tenant and lease tracking, online rent collection, accounting, maintenance requests and owner/tenant
   portals. *Limitations for the target users:* subscription priced in US dollars, designed around monthly
   rent and the US/Canadian market, and more complex than a small Nigerian landlord needs.
2. **AppFolio Property Manager** — a comprehensive platform for medium and large property management
   companies with accounting, leasing, maintenance and reporting. *Limitations:* targeted at large
   portfolios with minimum unit requirements and high cost; not tailored to yearly advance rent or Naira.
3. **TenantCloud** — a cloud application for small landlords with tenant and landlord portals, rent tracking
   and maintenance requests. *Limitations:* foreign payment integrations, pricing in foreign currency, and
   features that depend on services not available in Nigeria.
4. **Spreadsheet templates (Microsoft Excel / Google Sheets)** — widely used by Nigerian landlords as a
   "computerised" alternative. *Limitations:* no access control, no tenant access, error-prone formulas,
   no automatic receipt numbering and no maintenance workflow.
5. **Local studies on rental/estate management systems** — several undergraduate and postgraduate projects
   in Nigerian institutions have proposed property or hostel management systems
   **[the student should cite 2–3 specific local studies here, e.g. (Author, Year), and verify them]**.
   Many of these focus on listing properties for rent (connecting landlords and prospective tenants) rather
   than on managing leases, billing and maintenance after a tenant has moved in.

## 2.6 Gap Identified and Contribution of this Project

From the review, the existing options are either (a) expensive foreign platforms designed for other markets,
(b) generic spreadsheets with no access control or workflow, or (c) listing-focused systems that do not cover
the day-to-day management of an occupied property. There is a need for a **simple, low-cost, open system**
tailored to Nigerian practice that:

- uses Naira and supports both **yearly** and **monthly** rent, with instalment payments;
- tracks units, leases, invoices, payments and arrears in one place, with invoice status derived
  automatically from payments;
- generates printable receipts with unique receipt numbers;
- gives tenants their own login to view their records and report problems;
- strictly separates each landlord's data from other landlords' data;
- can be self-hosted cheaply on a single server with Docker.

RentEase was designed to fill this gap.

---

# CHAPTER THREE: SYSTEM ANALYSIS AND DESIGN

## 3.1 Introduction

This chapter analyses the existing system, describes the proposed system and the methodology used, states
the functional and non-functional requirements, and presents the design of the system: use cases, data flow,
architecture, database and process flowcharts.

## 3.2 Analysis of the Existing System

Information about the existing system was gathered by observation and informal interviews with landlords,
caretakers and tenants **[student to describe the actual fact-finding carried out: who, where, when]**.
In the existing manual system:

1. The landlord (or caretaker) keeps a notebook listing each flat/room and its current tenant.
2. When a new tenant is admitted, a tenancy agreement is written or printed and signed; the details are
   copied into the notebook.
3. Rent is usually paid yearly in advance, often in two or more instalments, by cash, bank transfer or POS.
   A receipt is written from a receipt booklet.
4. To know who owes rent, the landlord goes through the notebook and receipt stubs and calculates balances by
   hand.
5. Repair requests are made by phone or in person; the landlord may write them down or simply remember them.
6. At the end of a tenancy the landlord marks the unit as vacant in the notebook.

**Weaknesses:** records can be lost or altered; calculating arrears is slow and error-prone; there is no
quick summary of occupancy or income; receipts can be disputed; tenants cannot see their records; repair
requests are not tracked; and there is no access control over who can see or change the records.

## 3.3 The Proposed System

The proposed system, RentEase, is a web application with a central database and three user roles:

- **Administrator** — manages all user accounts and monitors system-wide statistics and records.
- **Landlord** — manages their own properties, units, tenants, leases, invoices, payments, receipts and
  maintenance requests.
- **Tenant** — views their lease, balance, invoices and receipts, and submits maintenance requests.

Key automated rules of the proposed system:

1. A lease can only be created on a **vacant** unit; creating it marks the unit **occupied** and
   **automatically generates the first invoice** (due on the lease start date).
2. Ending a lease marks it **ended** and the unit **vacant**.
3. Invoice numbers (`INV-2026-0001`) and receipt numbers (`RCT-2026-0001`) are generated sequentially per
   year.
4. A payment cannot exceed the invoice balance.
5. **Invoice status is derived from payments** by one helper function: *paid* when the total paid is at least
   the amount, *overdue* when it is not fully paid and the due date has passed, *partial* when some money has
   been paid, otherwise *unpaid*.
6. A landlord can only see or change records that belong to their own properties; a tenant only sees their
   own records.

**Advantages of the proposed system:** central and secure storage; instant balances, arrears and dashboards;
consistent, printable receipts; tenant self-service; tracked maintenance requests; and access from any
device with a browser.

## 3.4 Methodology

The **Waterfall model** was adopted. It is a linear, sequential software development model in which each
phase is completed before the next begins (Sommerville, 2016; Pressman & Maxim, 2020). It was chosen because
the requirements of the system were clear and stable from the start, the project had a fixed timeline, and
each phase produces documentation that is required for an academic project. The phases were:

1. **Requirements analysis** — study of the existing manual system and definition of functional and
   non-functional requirements (Section 3.5).
2. **System design** — use case diagram, data flow diagrams, database design (ERD) and flowcharts, and the
   choice of architecture (Sections 3.6–3.9).
3. **Implementation** — coding of the database layer, middleware, routes and views (Chapter Four).
4. **Testing** — functional testing of every feature and security check (Section 4.7).
5. **Deployment** — packaging with Docker and deployment on a Dokploy server (Section 4.8).
6. **Maintenance** — correction of defects and future improvements (Chapter Five).

## 3.5 Requirements Specification

### 3.5.1 Functional Requirements

**Table 3.1: Functional requirements**

| ID | Requirement | Role |
|---|---|---|
| FR01 | The system shall allow users to log in with email and password and log out. | All |
| FR02 | The system shall allow a visitor to register as a Landlord or a Tenant (not Admin). | Visitor |
| FR03 | The system shall allow users to edit their name and phone and change their password (current password required). | All |
| FR04 | The system shall redirect each user to the dashboard for their role. | All |
| FR05 | The system shall display system statistics: users per role, properties, units, occupancy rate, active leases, total invoiced and collected, arrears and open maintenance requests. | Admin |
| FR06 | The system shall allow the admin to list (with role filter), create, edit and delete users; the admin cannot delete themselves; deleting a tenant with an active lease makes the unit vacant. | Admin |
| FR07 | The system shall give the admin read-only views of all properties, leases, invoices, payments and maintenance requests. | Admin |
| FR08 | The system shall allow a landlord to create, view, edit and delete their properties; deletion is blocked while a unit has an active lease. | Landlord |
| FR09 | The system shall allow a landlord to add, edit and delete units and set their status (vacant/maintenance); deletion is blocked with an active lease. | Landlord |
| FR10 | The system shall allow a landlord to list their tenants and create tenant accounts. | Landlord |
| FR11 | The system shall allow a landlord to create a lease on a vacant unit (end date after start date; rent defaults to the unit's rent), mark the unit occupied and generate the first invoice. | Landlord |
| FR12 | The system shall allow a landlord to end a lease, marking the unit vacant. | Landlord |
| FR13 | The system shall allow a landlord to list invoices by status, generate invoices for active leases and view an invoice with its payments and balance. | Landlord |
| FR14 | The system shall allow a landlord to record a payment (not more than the balance), generate a receipt number and display a printable receipt. | Landlord |
| FR15 | The system shall allow a landlord to view maintenance requests for their units, update status and add a note. | Landlord |
| FR16 | The system shall display a landlord dashboard: properties, units, occupied/vacant, active leases, expected rent, collected this year, arrears, overdue invoices, leases expiring in 30 days, open maintenance requests. | Landlord |
| FR17 | The system shall display a tenant dashboard: active lease details, days remaining, landlord contact, balance owed and lease history. | Tenant |
| FR18 | The system shall allow a tenant to view their invoices, payment history and receipts. | Tenant |
| FR19 | The system shall allow a tenant with an active lease to submit a maintenance request for their current unit and view its status and the landlord's notes. | Tenant |
| FR20 | The system shall derive invoice status (unpaid/partial/paid/overdue) from payments and due date. | System |

### 3.5.2 Non-Functional Requirements

**Table 3.2: Non-functional requirements**

| ID | Category | Requirement |
|---|---|---|
| NFR01 | Security | Passwords shall be stored as bcrypt hashes; sessions shall use httpOnly, sameSite cookies; all SQL shall be parameterised; all output shall be HTML-escaped; every route shall check role and ownership. |
| NFR02 | Usability | The interface shall be simple and consistent, with a sidebar menu, stat cards, tables, coloured status badges, flash messages and clear validation errors. |
| NFR03 | Responsiveness | Pages shall be usable on mobile phones, tablets and desktops. |
| NFR04 | Performance | Pages shall load quickly (under one second on a normal connection for typical data sizes). |
| NFR05 | Reliability / Integrity | Related changes (e.g. create lease + occupy unit + first invoice) shall be performed in a single database transaction; foreign keys shall be enforced. |
| NFR06 | Portability | The system shall run on any machine with Node.js 22 or in a Docker container. |
| NFR07 | Maintainability | Code shall be modular, readable and commented; no build step. |
| NFR08 | Availability | Data shall persist across restarts and redeployments (Docker volume). |
| NFR09 | Accessibility | No client-side JavaScript shall be required to use the system (a small script only improves the phone menu, print buttons and demo log-in). Visible focus states, labels on every input, and status never shown by colour alone. |

## 3.6 Use Case Diagram

The use case diagram (**Figure 3.1**, [`diagrams/use-case.md`](diagrams/use-case.md)) shows the three
actors — Admin, Landlord and Tenant — and the use cases each can perform. All actors log in, log out and
manage their profile. The Admin manages users and views all records. The Landlord manages properties, units,
tenants, leases, invoices, payments and maintenance. The Tenant views their lease, invoices and receipts and
submits maintenance requests. *Create lease* includes *generate invoice*, and *record payment* includes
*generate receipt*.

## 3.7 Data Flow Diagrams

The **context diagram (DFD Level 0, Figure 3.2,** [`diagrams/dfd-level-0.md`](diagrams/dfd-level-0.md)**)**
shows RentEase as a single process exchanging data with the three external entities.

The **Level 1 DFD (Figure 3.3,** [`diagrams/dfd-level-1.md`](diagrams/dfd-level-1.md)**)** decomposes the
system into six processes — (1.0) authenticate and manage accounts, (2.0) manage properties and units,
(3.0) manage leases, (4.0) billing (invoices and payments), (5.0) maintenance requests and (6.0) reports and
dashboards — and seven data stores corresponding to the database tables.

## 3.8 System Architecture

RentEase follows a three-tier architecture (**Figure 3.5,** [`diagrams/architecture.md`](diagrams/architecture.md)):

1. **Presentation tier** — the user's web browser, which displays HTML pages generated by the server and
   styled with a small set of CSS files (no framework, no build step).
2. **Application tier** — a Node.js server using the Express framework. Middleware handles sessions,
   authentication, role checks and flash messages; route modules implement the business logic for each role;
   EJS templates generate the HTML.
3. **Data tier** — an SQLite database file accessed through better-sqlite3.

In production the application runs in a Docker container on a Dokploy server. Traefik, the reverse proxy used
by Dokploy, receives HTTPS requests for the domain and forwards them to the container on port 3000. The
database file is stored on a Docker volume so it persists between deployments.

## 3.9 Database Design

The database was designed using an Entity Relationship Diagram (**Figure 3.4,**
[`diagrams/erd.md`](diagrams/erd.md)) and normalised to the Third Normal Form (3NF): every table has a
single-column primary key, repeating groups were removed (e.g. units are a separate table from properties,
payments from invoices), and non-key attributes depend only on the key. Seven tables were created.
Foreign keys are enforced (`PRAGMA foreign_keys = ON`) and `CHECK` constraints restrict status and type
columns to valid values. Dates are stored as ISO text (`YYYY-MM-DD`) and money as real numbers in Naira.

**Table 3.3: `users`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key, auto-increment | Unique user id |
| name | TEXT | NOT NULL | Full name |
| email | TEXT | NOT NULL, UNIQUE | Login email |
| phone | TEXT | | Phone number |
| password_hash | TEXT | NOT NULL | bcrypt hash of the password |
| role | TEXT | CHECK (admin, landlord, tenant) | User role |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Date registered |

**Table 3.4: `properties`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique property id |
| landlord_id | INTEGER | FK → users(id) ON DELETE CASCADE | Owner of the property |
| name | TEXT | NOT NULL | Property name |
| address | TEXT | NOT NULL | Street address |
| city | TEXT | NOT NULL | City |
| type | TEXT | CHECK (apartment, house, duplex, hostel, commercial) | Property type |
| description | TEXT | | Optional description |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Date added |

**Table 3.5: `units`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique unit id |
| property_id | INTEGER | FK → properties(id) ON DELETE CASCADE | Property the unit belongs to |
| unit_number | TEXT | NOT NULL; UNIQUE (property_id, unit_number) | Flat/room number |
| bedrooms | INTEGER | NOT NULL | Number of bedrooms |
| bathrooms | INTEGER | NOT NULL | Number of bathrooms |
| rent_amount | REAL | NOT NULL | Default rent for the unit |
| status | TEXT | CHECK (vacant, occupied, maintenance) | Current status |

**Table 3.6: `leases`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique lease id |
| unit_id | INTEGER | FK → units(id) ON DELETE CASCADE | Unit being let |
| tenant_id | INTEGER | FK → users(id) ON DELETE CASCADE | Tenant |
| start_date | TEXT | NOT NULL | Start of tenancy |
| end_date | TEXT | NOT NULL | End of tenancy (after start) |
| rent_amount | REAL | NOT NULL | Agreed rent per period |
| deposit | REAL | NOT NULL, default 0 | Caution deposit |
| rent_frequency | TEXT | CHECK (monthly, yearly) | Rent period |
| status | TEXT | CHECK (active, ended) | Lease status |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Date created |

**Table 3.7: `invoices`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique invoice id |
| lease_id | INTEGER | FK → leases(id) ON DELETE CASCADE | Lease being billed |
| invoice_number | TEXT | UNIQUE | e.g. INV-2026-0001 |
| amount | REAL | NOT NULL | Amount due |
| due_date | TEXT | NOT NULL | Due date |
| period_label | TEXT | NOT NULL | e.g. "2026 Annual Rent" |
| status | TEXT | CHECK (unpaid, partial, paid, overdue) | Derived from payments |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Date issued |

**Table 3.8: `payments`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique payment id |
| invoice_id | INTEGER | FK → invoices(id) ON DELETE CASCADE | Invoice being paid |
| amount | REAL | NOT NULL | Amount paid |
| method | TEXT | CHECK (cash, transfer, pos, cheque) | Payment method |
| reference | TEXT | | Bank/POS reference |
| paid_on | TEXT | NOT NULL | Date paid |
| recorded_by | INTEGER | FK → users(id) ON DELETE SET NULL | Landlord who recorded it |
| receipt_number | TEXT | UNIQUE | e.g. RCT-2026-0001 |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Date recorded |

**Table 3.9: `maintenance_requests`**

| Field | Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary key | Unique request id |
| unit_id | INTEGER | FK → units(id) ON DELETE CASCADE | Unit with the problem |
| tenant_id | INTEGER | FK → users(id) ON DELETE CASCADE | Tenant who reported it |
| title | TEXT | NOT NULL | Short title |
| description | TEXT | NOT NULL | Details of the problem |
| priority | TEXT | CHECK (low, medium, high, urgent) | Priority |
| status | TEXT | CHECK (open, in_progress, resolved, closed) | Status |
| landlord_note | TEXT | | Landlord's response |
| created_at / updated_at | TEXT | DEFAULT CURRENT_TIMESTAMP | Timestamps |

An additional internal table, `sessions`, stores login sessions so that users stay logged in when the server
restarts. It is not part of the business data model.

## 3.10 Process Design (Flowcharts)

The main processes are described by flowcharts:

- **Figure 3.6 — Login** ([`diagrams/flowchart-login.md`](diagrams/flowchart-login.md)): the email is
  looked up, the password is compared with the bcrypt hash, the session id is regenerated and the user is
  redirected to their dashboard.
- **Figure 3.7 — Lease creation** ([`diagrams/flowchart-lease.md`](diagrams/flowchart-lease.md)): the unit
  must belong to the landlord and be vacant, the tenant must not already have an active lease, and the dates
  and amounts must be valid; then, in one transaction, the lease is inserted, the unit is marked occupied and
  the first invoice is generated.
- **Figure 3.8 — Payment recording** ([`diagrams/flowchart-payment.md`](diagrams/flowchart-payment.md)): the
  amount must be positive and not more than the balance; a receipt number is generated, the payment is saved,
  the invoice status is recalculated and the receipt is displayed. The same file shows the invoice status rule.
- **Figure 3.9 — Maintenance request** ([`diagrams/flowchart-maintenance.md`](diagrams/flowchart-maintenance.md)):
  a tenant with an active lease submits a request for their current unit; the landlord updates the status
  and note; the tenant sees the update.

## 3.11 Interface (Input/Output) Design

- **Input design:** all data is entered through HTML forms with labelled fields, dropdown lists for fixed
  values (property type, unit status, rent frequency, payment method, priority, maintenance status) and date
  pickers for dates. Browser-side `required`/`min`/`maxlength` attributes give instant hints, but all rules are
  enforced again on the server.
- **Output design:** dashboards use stat cards; lists use tables with coloured status badges
  (green — vacant/paid/resolved/active; blue — occupied/in progress; amber — maintenance/partial/open;
  red — overdue/urgent; grey — ended/closed); receipts use a print-friendly layout.

---

# CHAPTER FOUR: SYSTEM IMPLEMENTATION AND TESTING

## 4.1 Introduction

This chapter describes the tools used to build RentEase, the modules of the system, its screens, the
security measures implemented, the testing carried out and the deployment of the system.

## 4.2 System Requirements

**Hardware (server or development machine):** any 64-bit computer or VPS with at least 1 GB RAM and 1 GB free
disk space. **Client:** any device with a modern web browser (Chrome, Firefox, Edge, Safari) — desktop,
tablet or phone.

**Software:** Node.js 22 or newer and pnpm (development), or Docker (deployment); a Dokploy server for
production hosting.

## 4.3 Tools and Technologies

**Table 4.1: Tools and technologies**

| Tool / Technology | Purpose | Reason for choice |
|---|---|---|
| **JavaScript (Node.js 22)** | Server-side programming language and runtime | One language for the whole project; large ecosystem; efficient for web servers; long-term-support version. |
| **Express 5** | Web framework (routing, middleware) | Minimal, widely used and well documented, so the code is easy to read and explain. |
| **EJS** | Server-side HTML templates | Plain HTML with small embedded JavaScript; automatic HTML escaping with `<%= %>`; no build step. |
| **SQLite** | Relational database | Serverless, zero-configuration, a single file that is easy to back up; full SQL with foreign keys, CHECK constraints and transactions; sufficient for a small/medium rental business. |
| **better-sqlite3** | SQLite driver for Node.js | Simple synchronous API (no callbacks), fast, supports prepared (parameterised) statements and transactions. |
| **express-session** | Session management | Standard Express session library; supports secure cookie options. |
| **bcryptjs** | Password hashing | Industry-standard bcrypt algorithm with salt; pure JavaScript (no compilation). |
| **HTML5 & CSS3** | Page structure and styling | Hand-written CSS built from design tokens (CSS custom properties), split into six small files loaded in order by `public/style.css`; CSS Grid/Flexbox for the responsive layout and `@media print` for A4 invoices and receipts. No CSS framework. |
| **Schibsted Grotesk** (SIL OFL) | Typeface | A sturdy, readable grotesque with tabular figures for money and dates; self-hosted in `public/fonts`, so no external font service is needed. |
| **Lucide icons** (ISC licence) | Icons | Simple line icons copied as inline SVG into `src/icons.js`; no icon font or external request. |
| **pnpm** | Package manager | Fast, disk-efficient, strict dependency resolution with a lockfile for reproducible installs. |
| **Docker** | Containerisation | Same environment in development and production; easy deployment. |
| **Dokploy + Traefik** | Hosting platform and reverse proxy | Self-hosted platform that builds from Git, manages volumes and environment variables, and provides HTTPS domains through Traefik. |
| **Mermaid** | Diagrams | Diagrams written as text, version-controlled and rendered directly on GitHub. |
| **Visual Studio Code, Git** | Editor and version control | Free, widely used tools. |

## 4.4 Description of Modules

The source code is organised into small modules (see Appendix A):

1. **Application setup (`src/app.js`)** — creates the Express app; trusts the reverse proxy; configures EJS,
   static files, form parsing and sessions; registers view helpers `money()` (formats ₦ amounts), `date()`
   (formats dates as "17 Nov 2026") and `cap()` (capitalises labels such as "In progress"); mounts the route
   modules; and provides the 404 and 500 error pages.
2. **Database module (`src/db.js`)** — opens the SQLite file (path configurable with `DB_PATH`), enables
   foreign keys, creates the seven tables, and provides shared business helpers:
   `invoiceStatus()` and `refreshInvoiceStatuses()` (the single place where invoice status is decided),
   `createInvoice()` and `createPayment()` (with automatic `INV-YYYY-NNNN` / `RCT-YYYY-NNNN` numbering) and
   `periodLabel()`. When the users table is empty it seeds demonstration data in a transaction.
3. **Query module (`src/queries.js`)** — reusable read queries (properties, units, leases, invoices with paid
   amount and balance, payments, maintenance requests, money summary) with optional filters, shared by the
   three role modules.
4. **Middleware (`src/middleware.js`)** — `flash` (one-time messages), `loadUser` (loads the logged-in user),
   `requireAuth` and `requireRole(...roles)` (access control).
5. **Validation (`src/validation.js`)** — helpers to clean and validate input (emails, dates, numbers,
   allowed values) and a standard 404 response.
6. **Authentication module (`src/routes/auth.js`)** — login, logout, registration (landlord/tenant only),
   profile update and password change; `/` redirects to the correct dashboard.
7. **Admin module (`src/routes/admin.js`)** — system dashboard, user management and read-only lists of all
   properties, leases, invoices, payments, receipts and maintenance requests.
8. **Landlord module (`src/routes/landlord.js`)** — dashboard; property, unit, tenant, lease, invoice,
   payment and maintenance management. Every route that receives an id loads the record through an
   "owned" helper that returns it only if it belongs to the logged-in landlord; otherwise a 404 page is shown.
9. **Tenant module (`src/routes/tenant.js`)** — dashboard, invoices, payments, receipts and maintenance
   requests, always filtered by the tenant's own id.
10. **Session store (`src/session-store.js`)** — a small store that saves sessions in the SQLite database so
    logins survive server restarts and redeployments.
11. **Reset script (`src/reset.js`)** — `pnpm reset-db` deletes the database so it is re-created with fresh
    demonstration data.
12. **Views (`views/`)** — EJS templates: shared partials (header with role-based sidebar, footer, tables,
    filters, error list), and pages for authentication, admin, landlord and tenant, plus shared invoice,
    receipt, profile and error pages.

## 4.5 Description of Screens

The user interface follows the design rules in [`DESIGN.md`](DESIGN.md): an Iroko-green sidebar with grouped
navigation, a top bar with breadcrumbs and an account menu, stat tiles, data tables with coloured status badges,
and forms split into labelled sections with inline error messages. Every screen works on a phone: under 900 px
the sidebar becomes a slide-in menu and tables become stacked cards. All screenshots below were taken from the
running system with the demonstration data on 17 November 2026 (desktop width 1366 px, phone width 390 px).

**Figure 4.1 — Login page.** A split layout: a short statement of what RentEase does on the left, and the
login form with the six demo accounts on the right ("Use" fills in the form).

![Figure 4.1a: Login page (desktop)](screenshots/01-login-desktop.png)
![Figure 4.1b: Login page (phone)](screenshots/01-login-phone.png)

**Figure 4.2 — Registration page.** Visitors choose Tenant or Landlord (administrators cannot self-register),
then enter their name, email, optional phone number and password.

![Figure 4.2: Registration page](screenshots/02-register-desktop.png)

**Figure 4.3 — Administrator dashboard.** Two strips of stat tiles (users, properties, occupancy rate with a
progress bar, active leases; total invoiced, total collected, outstanding arrears, open maintenance), a bar chart
of rent collected per month for the last 12 months, the overdue invoices and open maintenance requests, and the
latest payments.

![Figure 4.3a: Administrator dashboard (desktop)](screenshots/03-admin-dashboard-desktop.png)
![Figure 4.3b: Administrator dashboard (phone)](screenshots/03-admin-dashboard-phone.png)

**Figure 4.4 — User management.** Filter tabs by role with a result count, and a table of users with Edit and
Delete actions. Delete asks for confirmation first and explains what else is deleted.

![Figure 4.4: Users](screenshots/04-admin-users-desktop.png)

**Figure 4.5 — User form.** Contact details and access (role, password) in separate sections with help text.

![Figure 4.5: Edit user](screenshots/05-admin-user-form-desktop.png)

**Figure 4.6 — Property (administrator, read-only).** Landlord contact details and the property's units.

![Figure 4.6: Property, read-only](screenshots/06-admin-property-desktop.png)

**Figure 4.7 — Landlord dashboard.** A greeting with a one-line summary of what needs attention, stat tiles
(occupancy, expected rent per year, collected this year, arrears), three action lists (overdue invoices, leases
expiring within 30 days, open maintenance requests) and the rent-collected chart (current month in Laterite).

![Figure 4.7a: Landlord dashboard (desktop)](screenshots/07-landlord-dashboard-desktop.png)
![Figure 4.7b: Landlord dashboard (phone)](screenshots/07-landlord-dashboard-phone.png)

**Figure 4.8 — Empty states.** A landlord with no tenants yet: each panel explains what will appear there.

![Figure 4.8: Landlord dashboard with no data](screenshots/08-landlord-dashboard-empty-desktop.png)

**Figure 4.9 — Properties.** Each property as a card with its address, type and occupancy bar.

![Figure 4.9: Properties](screenshots/09-landlord-properties-desktop.png)

**Figure 4.10 — Property page.** Unit count, occupancy and rent from let units, then the units table with
row actions: Create lease (vacant units), Mark under repair / Mark vacant, Edit and Delete (with confirmation).
On a phone each unit becomes a card.

![Figure 4.10a: Property page (desktop)](screenshots/10-landlord-property-desktop.png)
![Figure 4.10b: Property page (phone)](screenshots/10-landlord-property-phone.png)

**Figure 4.11 — Tenants.** Tenants on the landlord's leases with their current unit and status.

![Figure 4.11: Tenants](screenshots/11-landlord-tenants-desktop.png)

**Figure 4.12 — New lease form, and the same form after a failed submission.** Sections for unit and tenant,
term and rent. Errors are listed in a summary at the top (each linking to its field) and repeated under the
field itself.

![Figure 4.12a: New lease form](screenshots/12-landlord-lease-form-desktop.png)
![Figure 4.12b: New lease form with validation errors](screenshots/12-landlord-lease-form-errors-desktop.png)

**Figure 4.13 — Lease page.** Lease terms, tenant contact, the invoices on the lease, and the Generate invoice
and End lease actions.

![Figure 4.13: Lease page](screenshots/13-landlord-lease-desktop.png)

**Figure 4.14 — Invoices.** Status filter tabs, and a table with amount, paid, balance and status badges.

![Figure 4.14a: Invoices (desktop)](screenshots/14-landlord-invoices-desktop.png)
![Figure 4.14b: Invoices (phone, stacked cards)](screenshots/14-landlord-invoices-phone.png)

**Figure 4.15 — Invoice.** Shown as a printable document: letterhead, invoice number, issue and due dates,
billed-to and from, line item, totals with a "PART PAID / PAID / OVERDUE" stamp, and the payments received.
Landlords see the "Record a payment" form beside it. The A4 print output hides the application around it.

![Figure 4.15a: Invoice (desktop)](screenshots/15-invoice-desktop.png)
![Figure 4.15b: Invoice (phone)](screenshots/15-invoice-phone.png)
![Figure 4.15c: Invoice printed on A4](screenshots/15-invoice-print-a4.png)

**Figure 4.16 — Payment receipt.** Receipt number, payer and landlord, amount received, the invoice it was paid
against and the balance remaining at the time of that payment.

![Figure 4.16a: Receipt (desktop)](screenshots/16-receipt-desktop.png)
![Figure 4.16b: Receipt printed on A4](screenshots/16-receipt-print-a4.png)

**Figure 4.17 — Maintenance (landlord).** Requests with priority and status badges, location, tenant and dates,
and a form to update the status and leave a note for the tenant.

![Figure 4.17a: Maintenance (desktop)](screenshots/17-landlord-maintenance-desktop.png)
![Figure 4.17b: Maintenance (phone)](screenshots/17-landlord-maintenance-phone.png)

**Figure 4.18 — Tenant home.** Balance owed, days remaining and open repairs; the current lease with a progress
bar; the landlord's contact details; and the lease history.

![Figure 4.18a: Tenant home (desktop)](screenshots/18-tenant-dashboard-desktop.png)
![Figure 4.18b: Tenant home (phone)](screenshots/18-tenant-dashboard-phone.png)

**Figure 4.19 — Tenant invoices and receipts.**

![Figure 4.19a: Tenant invoices (desktop)](screenshots/19-tenant-invoices-desktop.png)
![Figure 4.19b: Tenant invoices (phone)](screenshots/19-tenant-invoices-phone.png)

**Figure 4.20 — Tenant maintenance.** "Report a problem" form for the tenant's current unit, and the tenant's
requests with the landlord's notes.

![Figure 4.20: Tenant maintenance](screenshots/20-tenant-maintenance-desktop.png)

**Figure 4.21 — Profile.** Personal details and password change, available to every role.

![Figure 4.21: Profile](screenshots/21-profile-desktop.png)

**Figure 4.22 — Phone navigation.** The sidebar slides in from the menu button in the top bar.

![Figure 4.22: Phone navigation menu](screenshots/22-mobile-menu-phone.png)

**Figure 4.23 — Error page.** Shown for pages and records that don't exist or belong to another account.

![Figure 4.23: Not found page](screenshots/23-not-found-desktop.png)

## 4.6 Security Measures

**Table 4.2: Security measures implemented**

| Threat | Measure implemented |
|---|---|
| Password theft from the database | Passwords are hashed with **bcrypt** (10 salt rounds); plain passwords are never stored. |
| Session fixation | The session id is **regenerated** (`req.session.regenerate`) on login and registration. |
| Session hijacking via XSS | The session cookie is **httpOnly**, so scripts cannot read it. |
| Cross-site request forgery (CSRF) | The session cookie is **sameSite=lax**, so it is not sent with POST requests from other sites; every state-changing action uses POST. |
| Interception over the network | In production the site is served over HTTPS by Traefik; the cookie is marked **secure** automatically for HTTPS requests (`secure: 'auto'` with `trust proxy`). |
| SQL injection | **Only parameterised SQL** with `?` placeholders is used; user input is never concatenated into SQL. |
| Cross-site scripting (XSS) | All user-supplied values are output with EJS `<%= %>`, which **HTML-escapes** them. |
| Unauthorised access / privilege escalation | `requireRole()` protects every admin, landlord and tenant route; admins cannot be self-registered; users cannot change their own role or delete themselves. |
| Insecure direct object references | **Ownership checks** on every landlord and tenant route: records belonging to another user return **404**, so their existence is not revealed. Units for maintenance requests are taken from the tenant's own lease, never from the form. |
| User enumeration | Login shows the same message for an unknown email and a wrong password. |
| Invalid or malicious input | **Server-side validation** of every form: required fields, email and date formats, numeric ranges, allowed values, and business rules (end date after start, payment not above balance, payment date not in the future, etc.). |
| Data integrity | Foreign keys and CHECK constraints in the database; multi-step operations run in **transactions**. |
| Container compromise | The Docker container runs as the unprivileged `node` user. |

## 4.7 System Testing

### 4.7.1 Testing approach

**Functional (black-box) testing** was carried out on the complete system with an automated HTTP test
script that logs in as each role and submits the same requests a browser would (form posts, page views),
using a fresh database seeded with the demonstration data. The script covers every create, edit, delete,
end-lease, invoice, payment, receipt and maintenance workflow, plus access-control and validation cases.
The same test suite was run twice: once against the application started locally with Node.js, and once
against the Docker container started with `docker compose up --build`. All
125 automated checks passed in both environments on **17 November 2026**. The pages were also inspected
visually on desktop (1366 px) and mobile (390 px) widths and in print preview. The main test cases are
summarised in Table 4.3.

### 4.7.2 Test cases

**Table 4.3: Test cases and results**

| ID | Description | Input | Expected result | Actual result | Pass/Fail |
|---|---|---|---|---|---|
| TC01 | Access protected page without login | GET `/admin` (not logged in) | Redirect to `/login` | Redirected to `/login` | Pass |
| TC02 | Login with wrong password | admin@rentease.test / wrong | "Invalid email or password", status 401 | Error shown, status 401 | Pass |
| TC03 | Login with valid admin credentials | admin@rentease.test / admin123 | Redirect to `/admin`, new session id, welcome message | Redirected, cookie changed, message shown | Pass |
| TC04 | Role restriction | Admin opens `/landlord`; tenant opens `/admin/users` | 403 Access denied | 403 returned | Pass |
| TC05 | Self-register as admin | Registration form with role=admin | Rejected with error | "Please choose Landlord or Tenant" | Pass |
| TC06 | Register tenant with valid data | Name, new email, tenant, matching passwords | Account created, redirect to tenant dashboard | Created and redirected | Pass |
| TC07 | Register with existing email | Email already used (different case) | "An account with this email already exists" | Error shown | Pass |
| TC08 | Change password with wrong current password | current=nope | Error "current password is incorrect" | Error shown | Pass |
| TC09 | Change password correctly, log in again | current=secret1, new=newpass1 | Password changed; login with new password works | Works | Pass |
| TC10 | XSS in user name | Name `<script>alert(1)</script>` | Displayed as text, not executed | Escaped as `&lt;script&gt;` | Pass |
| TC11 | Create property with empty fields | Blank name/address/city, invalid type | Validation errors | Errors shown, status 400 | Pass |
| TC12 | Create and edit property | "Test Towers", Abuja, apartment → edit to house | Property created and updated | Created and updated | Pass |
| TC13 | Another landlord opens/edits/deletes the property | Grace accesses Adebayo's property id | 404 Not found | 404 returned | Pass |
| TC14 | Add unit / duplicate unit number | T1, rent "1,200,000"; then T1 again | First accepted; duplicate rejected | As expected | Pass |
| TC15 | New unit with status occupied | status=occupied | Rejected ("create a lease") | Rejected | Pass |
| TC16 | Edit unit, set maintenance, delete unit | Edit T2 → T2b, set maintenance, delete | Each action succeeds | As expected | Pass |
| TC17 | Create tenant account | Bola Ade, bola@x.test | Account created; duplicate email rejected | As expected | Pass |
| TC18 | Lease with end date before start date | start 2026-11-17, end 2026-11-01 | "End date must be after the start date" | Error shown | Pass |
| TC19 | Create lease with blank rent | Vacant unit T1, Bola, rent blank | Lease created; rent = unit rent ₦1,200,000; unit occupied; first invoice "2026 Annual Rent" generated | As expected | Pass |
| TC20 | Lease on an occupied unit | Same unit again | "Leases can only be created on vacant units" | Error shown | Pass |
| TC21 | Another landlord leases my unit | Grace posts Adebayo's unit id | Rejected | "Please choose one of your units" | Pass |
| TC22 | Delete unit / property with active lease | Delete T1 and its property | Both blocked with message | Blocked | Pass |
| TC23 | Payment above balance | ₦2,000,000 on ₦1,200,000 invoice | Rejected | "Amount cannot be more than the balance" | Pass |
| TC24 | Invalid payment method and future date | method=bitcoin, date 2099-01-01 | Both rejected | Errors shown | Pass |
| TC25 | Partial payment | ₦200,000 transfer | Receipt RCT-YYYY-NNNN shown; balance ₦1,000,000; invoice "Partial" | As expected | Pass |
| TC26 | Pay remaining balance | ₦1,000,000 POS | Invoice "Paid"; payment form hidden; further payment rejected | As expected | Pass |
| TC27 | Another landlord views invoice/receipt or records payment | Grace uses Adebayo's ids | 404 Not found | 404 returned | Pass |
| TC28 | Generate invoice for next period | Open form from lease page | Next period suggested ("2027 Annual Rent", next due date) | As expected | Pass |
| TC29 | Generate invoice with past due date | Due 2026-01-01 | Invoice created with status "Overdue"; appears in overdue filter | As expected | Pass |
| TC30 | Update maintenance request | Status in_progress, note "Plumber coming Monday" | Saved; tenant sees the note | As expected | Pass |
| TC31 | End lease | Click "End lease" (twice) | Lease ended, unit vacant; second attempt "already ended" | As expected | Pass |
| TC32 | Delete property after lease ended | Delete property | Property, units, lease and invoices removed (cascade) | As expected | Pass |
| TC33 | Tenant dashboard and balance | Login as amina@rentease.test | Current lease, landlord contact, days remaining, balance ₦250,000 | As expected | Pass |
| TC34 | Tenant views another tenant's invoice/receipt | Tunde opens Amina's ids | 404 Not found | 404 returned | Pass |
| TC35 | Submit maintenance request (invalid, then valid) | Short title; then valid urgent request | Errors; then request saved for tenant's own unit and visible to that landlord only | As expected | Pass |
| TC36 | Tenant without active lease submits request | Login as chidi@rentease.test | Rejected: active lease required | Rejected | Pass |
| TC37 | Admin creates/edits users, role rules | Create admin; change own role; change role of user with leases | Create/edit succeed; own role and role with leases blocked | As expected | Pass |
| TC38 | Admin deletes self / deletes tenant with active lease | Delete own account; delete Amina | Self-delete blocked; Amina deleted and unit A2 vacant | As expected | Pass |
| TC39 | Admin deletes landlord | Delete Grace | Her properties removed (cascade); she can no longer log in | As expected | Pass |
| TC40 | Cookie security flags | Inspect Set-Cookie over HTTP and with `X-Forwarded-Proto: https` | HttpOnly and SameSite=Lax; Secure only over HTTPS | As expected | Pass |

### 4.7.3 Test results

All 40 test cases in Table 4.3 (and all 125 automated checks they are based on) passed. Two defects were
found and corrected during testing:

1. When the port was already in use the server printed "running" instead of reporting the error (Express 5
   passes start-up errors to the listen callback). The callback now reports the error and exits.
2. A receipt showed the invoice's *current* balance instead of the balance immediately after that payment,
   which made older receipts wrong after later instalments. The receipt now shows the balance as at that
   payment.

## 4.8 Deployment

The application is deployed as a Docker container:

- The `Dockerfile` uses the `node:22-slim` image, enables Corepack (which provides pnpm), copies
  `package.json` and `pnpm-lock.yaml` first and runs `pnpm install --frozen-lockfile --prod` (so dependency
  installation is cached), copies the source code, and starts `node src/app.js` on port 3000 as the
  unprivileged `node` user.
- `docker-compose.yml` defines one service mapping port 3000, a named volume at `/app/data` for the SQLite
  database, and the `SESSION_SECRET` and `PORT` environment variables.
- On **Dokploy**, an Application is created from the Git repository (branch `master`) with the Dockerfile
  build type, a volume mount at `/app/data`, the `SESSION_SECRET` environment variable and a domain on
  container port 3000. Traefik provides HTTPS. Because the app sets `trust proxy`, it recognises HTTPS requests
  forwarded by Traefik and marks the session cookie as secure.

Step-by-step instructions are in the project `README.md` and Appendix B.

---

# CHAPTER FIVE: SUMMARY, CONCLUSION AND RECOMMENDATIONS

## 5.1 Summary

This project set out to replace the manual, paper-based management of rental properties with a secure,
web-based system. The existing system was analysed and its weaknesses — lost records, difficult arrears
calculation, disputed receipts, untracked repairs and lack of tenant access — were identified. A literature
review showed that available solutions are either expensive foreign platforms, spreadsheets without access
control, or listing portals that do not manage occupied properties.

Following the Waterfall methodology, the requirements were specified and the system was designed using a use
case diagram, data flow diagrams, an entity relationship diagram, an architecture diagram and flowcharts. The
system, RentEase, was implemented with Node.js, Express, EJS and SQLite. It provides three roles:

- the **Administrator** manages users and monitors system-wide statistics and records;
- the **Landlord** manages properties, units, tenants, leases, invoices, payments, printable receipts and
  maintenance requests, with a dashboard of occupancy, income, arrears and expiring leases;
- the **Tenant** views their lease, balance, invoices and receipts and submits maintenance requests.

Business rules such as automatic first invoices, occupied/vacant unit status, sequential invoice and receipt
numbers and payment-derived invoice status are enforced by the system. Security was addressed through
password hashing, secure session handling, parameterised queries, output escaping, role and ownership checks
and input validation. The system was tested with 40 functional test cases (125 automated checks), all of
which passed, and was packaged with Docker for deployment on a Dokploy server.

## 5.2 Conclusion

The aim of the study — to design and implement a secure web-based property rental management system — was
achieved. All the stated objectives were met: the existing system was analysed; a normalised relational
database was designed and implemented; role-based access for three user types was provided; lease, invoice,
receipt and status tasks were automated; dashboards and printable receipts were produced; a maintenance
request channel was implemented; and the system was secured and deployed in a container. RentEase shows that a
simple, low-cost web application can significantly improve the accuracy, transparency and efficiency of rental
management for small and medium-scale landlords in Nigeria.

## 5.3 Recommendations

1. Landlords and estate managers with several rental units should adopt a computerised system such as RentEase
   in place of notebooks and receipt booklets, and give tenants access to their records.
2. Users should be trained briefly on the system, and passwords should be changed from any default or
   temporary values on first login.
3. The production deployment should always use a strong `SESSION_SECRET`, HTTPS, and regular backups of the
   database volume.

## 5.4 Suggestions for Further Work

1. Integration with Nigerian online payment gateways (e.g. Paystack, Flutterwave) so tenants can pay rent
   online and payments are recorded automatically.
2. E-mail and SMS notifications for invoices, overdue rent, expiring leases and maintenance updates.
3. Automatic, scheduled generation of invoices for each rent period.
4. Upload of documents and images (signed tenancy agreements, photos of maintenance problems).
5. Financial reports and exports (PDF/Excel) such as annual income statements per property.
6. A CSRF token on every form in addition to sameSite cookies, account lockout after repeated failed logins,
   and password reset by e-mail.
7. Support for property agents/caretakers managing properties on behalf of several owners, and an audit log
   of all changes.
8. Migration to a client–server database (e.g. PostgreSQL) if the system is to serve a large number of users.

---

# REFERENCES

> **Note to the student:** the references below are in APA (7th edition) format. Entries marked
> **[VERIFY]** must be checked (author, year, title, edition, publisher, URL) against the actual source
> before submission, and entries marked **[PLACEHOLDER]** must be replaced with real sources you have read.

AppFolio. (n.d.). *AppFolio property manager*. Retrieved [Month Day, Year], from https://www.appfolio.com **[VERIFY]**

Buildium. (n.d.). *Property management software*. Retrieved [Month Day, Year], from https://www.buildium.com **[VERIFY]**

Connolly, T., & Begg, C. (2015). *Database systems: A practical approach to design, implementation, and management* (6th ed.). Pearson. **[VERIFY]**

Docker Inc. (n.d.). *Docker documentation*. Retrieved [Month Day, Year], from https://docs.docker.com **[VERIFY]**

Elmasri, R., & Navathe, S. B. (2016). *Fundamentals of database systems* (7th ed.). Pearson. **[VERIFY]**

Express.js. (n.d.). *Express 5.x API reference*. OpenJS Foundation. Retrieved [Month Day, Year], from https://expressjs.com **[VERIFY]**

Lagos State Government. (2011). *Tenancy Law of Lagos State, 2011*. Lagos State House of Assembly. **[VERIFY]**

OWASP Foundation. (2021). *OWASP Top 10: 2021*. Retrieved [Month Day, Year], from https://owasp.org/Top10/ **[VERIFY]**

Pressman, R. S., & Maxim, B. R. (2020). *Software engineering: A practitioner's approach* (9th ed.). McGraw-Hill Education. **[VERIFY]**

Sommerville, I. (2016). *Software engineering* (10th ed.). Pearson. **[VERIFY]**

SQLite Consortium. (n.d.). *SQLite documentation*. Retrieved [Month Day, Year], from https://www.sqlite.org/docs.html **[VERIFY]**

TenantCloud. (n.d.). *Property management software for landlords*. Retrieved [Month Day, Year], from https://www.tenantcloud.com **[VERIFY]**

[Author, A. A.]. ([Year]). [Title of a Nigerian study on property, estate or hostel management systems]. *[Journal or Institution]*, *[volume]*([issue]), [pages]. **[PLACEHOLDER]**

[Author, B. B.]. ([Year]). [Title of a study on the rental housing market or landlord–tenant relations in Nigeria]. *[Journal]*, *[volume]*([issue]), [pages]. **[PLACEHOLDER]**

[Author, C. C.]. ([Year]). [Title of a study on web application security or role-based access control]. *[Journal]*. **[PLACEHOLDER]**

---

# APPENDIX A: SOURCE CODE STRUCTURE

```
rentease/
├── src/
│   ├── app.js             Express setup, sessions, view helpers, routes, error pages (entry point)
│   ├── db.js              Schema, invoice status helper, invoice/payment creation, seed data
│   ├── queries.js         Shared read queries (lists, details, money summary)
│   ├── middleware.js      flash, loadUser, requireAuth, requireRole
│   ├── validation.js      Input validation helpers and allowed values
│   ├── session-store.js   SQLite store for express-session
│   ├── icons.js           Lucide icons as inline SVG (ISC licence)
│   ├── reset.js           pnpm reset-db
│   └── routes/
│       ├── auth.js        /, /login, /register, /logout, /profile
│       ├── admin.js       /admin/...
│       ├── landlord.js    /landlord/...
│       └── tenant.js      /tenant/...
├── views/
│   ├── partials/          app shell (header/footer), page header, field, badge, stat, empty state,
│   │                      confirm-delete, toolbar, bar chart, icon, logo, tables, maintenance list
│   ├── auth/              login, register
│   ├── admin/             dashboard, users, user-form, properties, property, leases, invoices, maintenance
│   ├── landlord/          dashboard, properties, property(-form), unit-form, tenants, tenant-form,
│   │                      leases, lease(-form), invoices, invoice-form, payments, maintenance
│   ├── tenant/            dashboard, invoices, maintenance
│   └── invoice.ejs, receipt.ejs, profile.ejs, error.ejs
├── public/
│   ├── style.css          Stylesheet entry point (imports css/*.css in order)
│   ├── css/               tokens, base, layout, components, pages, print
│   ├── fonts/             self-hosted Schibsted Grotesk + Naira sign (OFL)
│   ├── js/app.js          optional enhancements (phone menu, print, demo fill)
│   └── favicon.svg
├── docs/                  This report, DESIGN.md, the Mermaid diagrams and screenshots
├── Dockerfile, docker-compose.yml, .dockerignore, .gitignore
└── package.json, pnpm-lock.yaml
```

The full source code is in the project repository. Each file starts with a comment explaining its purpose.

# APPENDIX B: INSTALLATION GUIDE

**Local installation**

```bash
pnpm install         # install dependencies
pnpm start           # http://localhost:3000 (first start creates and seeds data/rentease.db)
pnpm dev             # development mode (restarts on file changes)
pnpm reset-db        # delete the database to start again with demo data (stop the app first)
```

**Docker**

```bash
docker compose up --build    # start (Ctrl+C to stop)
docker compose down          # remove the container (data remains in the volume)
```

**Demo accounts**

| Role | Email | Password |
|---|---|---|
| Admin | admin@rentease.test | admin123 |
| Landlord | landlord@rentease.test | landlord123 |
| Landlord | grace@rentease.test | landlord123 |
| Tenant | tenant@rentease.test | tenant123 |
| Tenant | amina@rentease.test | tenant123 |
| Tenant | chidi@rentease.test | tenant123 |

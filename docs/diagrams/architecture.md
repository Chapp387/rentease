# System Architecture

RentEase is a classic three-tier, server-rendered web application. There is no frontend
framework and no build step: the browser only receives HTML and one CSS file, and every
action is a normal HTML form `POST`.

```mermaid
flowchart TB
    subgraph Client["Presentation tier — Browser"]
        B["HTML pages + style.css<br/>(forms, tables, print CSS)"]
    end

    subgraph Server["Dokploy server (Docker)"]
        TR["Traefik reverse proxy<br/>HTTPS / domain routing"]
        subgraph Container["Docker container: node:22-slim"]
            subgraph App["Application tier — Node.js + Express 5 (src/app.js)"]
                MW["Middleware<br/>static files · body parser · express-session<br/>flash · loadUser · requireRole"]
                R1["routes/auth.js<br/>login, register, profile"]
                R2["routes/admin.js"]
                R3["routes/landlord.js<br/>ownership checks"]
                R4["routes/tenant.js"]
                Q["queries.js + db.js helpers<br/>invoiceStatus(), createInvoice(), createPayment()"]
                V["EJS views<br/>(auto-escaped output)"]
            end
            subgraph Data["Data tier"]
                DB[("SQLite file<br/>/app/data/rentease.db<br/>better-sqlite3")]
            end
        end
        VOL[("Docker named volume<br/>mounted at /app/data")]
    end

    B -- "HTTPS request (GET / POST form)" --> TR
    TR -- "HTTP :3000 + X-Forwarded-Proto" --> MW
    MW --> R1 & R2 & R3 & R4
    R1 & R2 & R3 & R4 --> Q
    Q -- "parameterised SQL" --> DB
    R1 & R2 & R3 & R4 --> V
    V -- "rendered HTML" --> TR
    TR -- "HTTPS response" --> B
    DB -. "persisted on" .- VOL
```

## Request lifecycle

1. The browser sends a request (for example `POST /landlord/invoices/5/payments`).
2. Traefik terminates HTTPS and forwards the request to the container on port 3000.
3. Express middleware parses the form, loads the session (stored in SQLite) and the current user,
   and refreshes invoice statuses so "overdue" is always current.
4. `requireRole('landlord')` blocks other roles; the route then loads the invoice and checks that it
   belongs to the logged-in landlord (otherwise `404`).
5. The input is validated, the payment is inserted with a parameterised query, a receipt number is
   generated and the invoice status is recalculated.
6. The user is redirected to the receipt page, which EJS renders with all values HTML-escaped.

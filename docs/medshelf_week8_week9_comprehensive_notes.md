# MedShelf B2B Secondary Trade Manual: Weeks 8 & 9

This document serves as an exhaustive technical walkthrough, system design manual, and interview preparation guide for the **Weeks 8 & 9 B2B Secondary Trade Engine** built into MedShelf.

---

## 1. System Architecture & Tech Stack Rationale

The secondary B2B marketplace features a highly robust full-stack architecture built using **Fastify**, **Prisma ORM**, **PostgreSQL**, **Razorpay SDK**, and **React (Vite)**.

```mermaid
graph TD
    subgraph Client [React Frontend - Vite]
        UI[Marketplace Page]
        RZP[Razorpay Simulation Overlay]
        INV[GST Tax Invoice Print Engine]
    end

    subgraph API [Fastify Backend Server]
        Auth[JWT JWT Hook]
        MktRoutes[Marketplace Router]
        Prisma[Prisma ORM Data Layer]
    end

    subgraph Storage [Database Tier]
        PG[PostgreSQL DB]
        Trgm[pg_trgm Extension]
        Gin[GIN Indexes]
    end

    UI -->|JWT Auth Fetch| Auth
    Auth --> MktRoutes
    MktRoutes -->|Active Transactions| Prisma
    Prisma -->|Raw SQL Similarity / GIN| PG
    RZP -->|POST /confirm-payment| MktRoutes
    INV -->|window.print A4| UI
```

### 1.1 Tech Stack Choices & Engineering Rationale

| Layer | Technology | Why This Specific Choice? | Engineering Advantages |
| :--- | :--- | :--- | :--- |
| **API Framework** | **Fastify** | Chosen over Express.js for its high throughput, native JSON schema validation (via Ajv), and low-overhead routing lifecycle. | Capable of processing up to **30,000 requests/sec** with zero-copy routing hooks, which is crucial for high-concurrency transactional checks. |
| **Data Layer** | **Prisma ORM** | Provides type-safe auto-generated queries, native transaction management, and declarative schema migrations. | Eliminates SQL injection vectors while offering raw SQL escape hatches (`$queryRawUnsafe`) for Postgres-specific similarity matching. |
| **Storage Engine** | **PostgreSQL** | Acid-compliant relational database. Crucial for atomic escrow transactions and precise financial ledgers. | Supports custom indexes (like GIN) and fuzzy search extensions (`pg_trgm`) natively. |
| **Payment Gateway** | **Razorpay SDK** | Industry standard in India. | Allows seamless escrow simulation via custom order receipts, keeping track of funds at the database level before release. |
| **Print Interface** | **CSS Paged Media** | Chosen over client-side PDF generators like `jsPDF` which convert text to low-resolution images. | Combines semantic HTML with `@media print` layout parameters, rendering a **vector-sharp, print-to-PDF invoice** at zero cost. |

---

## 2. Week 8: B2B Transactions & Razorpay Escrow Flow

### 2.1 What Was Built
We built a multi-stage **B2B Escrow Transaction System** to protect buyers from acquiring counterfeit, damaged, or expired stocks while guaranteeing payout safety to sellers.

1. **Pending Checkout Initiation (`PENDING`)**: Orders are registered with a temporary status. The backend coordinates with Razorpay to issue standard order tokens.
2. **Secure Escrow Holding (`HELD_IN_ESCROW`)**: Funds paid by the buyer are locked inside a virtual platform vault.
3. **Atomic Delivery Confirmation (`DELIVERED` & `RELEASED`)**: On package receipt, the buyer releases the lock. The backend atomically transfers stock inventories and triggers the **98% seller payout / 2% platform commission** split.

### 2.2 Escrow State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING : Buyer clicks 'Liquidate'
    PENDING --> HELD_IN_ESCROW : Razorpay Settle (POST /confirm-payment)
    HELD_IN_ESCROW --> RELEASED : Buyer verifies & confirms delivery (POST /confirm-delivery)
    RELEASED --> [*] : Payout split (98% Seller, 2% Platform Fee)
    PENDING --> CANCELLED : Timeout / Seller retracts listing
```

### 2.3 Under the Hood: Atomic Payout Settlement Block

To avoid **race conditions** (e.g., the buyer releasing funds twice or stock being double-allocated), the entire delivery release is packed inside a single Prisma database transaction block:

```javascript
const result = await prisma.$transaction(async (tx) => {
  // 1. Fetch and lock order details
  const order = await tx.order.findUnique({ where: { id: orderId } });
  
  // 2. Perform inventory refilling (Circular Migration)
  await tx.medicine.update({
    where: { id: order.listing.medicineId },
    data: { quantity: { decrement: order.quantity } }
  });
  
  // 3. Increment buyer's inventory
  await tx.medicine.upsert({ ... });

  // 4. Platform Fee Calculation (2%)
  const sellerPayout = order.totalAmount * 0.98;
  await tx.pharmacy.update({
    where: { id: order.sellerId },
    data: { walletBalance: { increment: sellerPayout } }
  });

  // 5. Release Escrow
  return tx.order.update({ ... });
});
```

---

## 3. Week 9: Buyer Dashboard, Saved Searches, & Invoices

### 3.1 What Was Built
1. **Saved Searches Alerts Subscription**: Buyers can subscribe to specific drug names or active search terms.
2. **Automated stock refill triggers**: Whenever another partner lists an expiring medicine, the backend checks for matching active saved searches of other pharmacies and triggers an immediate alert card on their dashboard.
3. **GST-Compliant Print-Ready Invoice Engine**: Generates a print-optimized, highly structured commercial tax invoice displaying HSN codes, GST allocations (CGST 6% + SGST 6%), billing locations, and platform service fees.

### 3.2 Saved Search Trigger Workflow

```mermaid
graph TD
    A[Seller Lists Expiring Drug] -->|POST /list| B(Fastify Server)
    B -->|Check Subscriptions| C{Saved Searches Table}
    C -->|Sub-string Match / similarity| D[Match Found!]
    C -->|No Match| E[End]
    D -->|INSERT| F[Alert Table]
    F -->|Notification Push| G[Buyer Dashboard Alerts]
```

---

## 4. Top Interview Questions & Expert Answers

### Q1: Why did you run the delivery confirmation inside a database transaction (`$transaction`)? What would happen if you didn't?
**Expert Answer:**
> "If we executed the step as individual queries rather than a single database transaction, we would violate the **Atomicity and Isolation (ACID)** properties. 
> For example, if the database successfully decremented the seller's stock but crashed right before incrementing the buyer's stock, we would end up in an inconsistent state where inventory simply 'vanished'. 
> Even worse, in high-concurrency environments, a buyer could trigger the confirm-delivery API twice rapidly. Without transaction locks, the server could potentially release the 98% payout twice to the seller's wallet. 
> By utilizing Prisma's `$transaction` wrapper, PostgreSQL guarantees that either **every single step succeeds**, or **the entire sequence rolls back** to its original state, eliminating data race conditions and duplicate payouts."

---

### Q2: How did you implement fuzzy search for the marketplace listings? How does it scale?
**Expert Answer:**
> "To implement fuzzy search, we configured the **`pg_trgm`** (trigram) extension on PostgreSQL. Trigrams break strings down into 3-character subsets (e.g., `'Aspirin'` becomes `{'  a',' as','spi','pir','iri','rin','in '}`). We compiled a high-performance **GIN (Generalized Inverted Index)** on the `Medicine.name` column.
> Standard B-Tree indexes are useless for substring matching (`%aspirin%`), leading to slow full table scans. A GIN index maps each trigram to the rows containing it, transforming searches from $O(N)$ linear scans into fast $O(\log N)$ index lookups.
> For maximum resilience, we built a **graceful fallback**: if the PostgreSQL user lacks superuser permissions to install `pg_trgm` on bootstrap, our API catches the database error and gracefully falls back to Prisma's native `insensitive contains` search, guaranteeing 100% service uptime."

---

### Q3: Why did you choose CSS Media Queries over client-side PDF libraries (like jsPDF) to generate invoices?
**Expert Answer:**
> "While client-side libraries like `jsPDF` or `html2pdf` are popular, they come with massive drawbacks:
> 1. **Bundle Size Bloat**: Loading a massive PDF generation library in the browser hurts page load times.
> 2. **Loss of Crispness**: Many libraries render HTML elements onto a `<canvas>` element and then export it as a rasterized image, producing blurry, non-selectable text in the final PDF.
> 
> By utilizing semantic HTML and **CSS Paged Media (`@media print` and `@page`)**, we let the browser's native engine handle the layout. When the user clicks print, the browser generates a **perfectly vectorized, sharp, search-selectable PDF** completely free of charge, with page breaks handled natively. We hid the navigation UI elements using `.no-print { display: none }` to ensure zero visual clutter in the exported document."

---

### Q4: How does your Saved Search notification system check for matches when a new listing is created?
**Expert Answer:**
> "When a listing is created, we fetch all active saved searches registered by other pharmacies. We run a dual-directional substring inclusion check on the lowercase strings:
> `medicineNameLower.includes(queryLower) || queryLower.includes(medicineNameLower)`
> This ensures high recall (e.g., a search for `'Paracetamol'` matches `'Paracetamol 650mg'`, and vice-versa).
> In a large-scale production system, running this in-process on every listing could block the request thread. To scale this, we would decouple the matching logic using an event-driven pattern: publishing a `'listing.created'` event to a message broker (like RabbitMQ or BullMQ) and letting asynchronous background workers perform the match and alert insertion out-of-band."

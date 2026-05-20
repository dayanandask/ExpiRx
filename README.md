# 💊 MedShelf — B2B Medicine Expiry & Dead Stock Manager

[![GitHub License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React%2019-vibrantgreen.svg)](https://react.dev)
[![Fastify](https://img.shields.io/badge/Backend-Fastify%20v4-black.svg)](https://fastify.dev)
[![Prisma](https://img.shields.io/badge/ORM-Prisma-lightblue.svg)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%2015-blue.svg)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Cache%2FQueue-Redis%207-red.svg)](https://redis.io)

MedShelf is a production-grade, state-of-the-art **B2B Medicine Expiry & Dead Stock Management Platform**. It empowers pharmacists to track medicine expiries in real-time, automate notifications, scan medicine batch codes using integrated OCR, and list short-expiry or dead stock on a **proximity-matched marketplace**. This enables other pharmacies to buy crucial stock at discounted rates, reducing medical waste and recovering financial losses.
---

## 📋 Table of Contents
- [📌 Problem Statement](#-problem-statement)
- [📸 Application Preview](#-application-preview)
- [✨ Key Features](#-key-features)
- [🏗️ System Architecture](#️-system-architecture)
- [🗄️ Database Schema](#️-database-schema)
- [🔄 Core Workflow](#-core-workflow)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Installation & Setup](#-installation--setup)
- [🔐 Credentials for Seeding Demo](#-credentials-for-seeding-demo)
- [📄 License](#-license)

---

## 📌 Problem Statement

In the modern pharmaceutical supply chain, **unmonitored medicine expiry and stagnating dead stock** represent a severe operational drain, a financial burden, and an environmental hazard:

1. **💸 Financial Losses & Capital Lockup:** Retail pharmacies frequently find themselves with slow-moving inventory due to seasonal demand shifts. Approximately **3% to 5%** of active pharmaceutical stock expires on retail shelves globally, representing billions of dollars in dead capital that cannot be recovered.
2. **⚠️ Information Asymmetry & Local Scarcity:** While one pharmacy is forced to discard expiring medicine batches, a neighboring clinic or pharmacy just a few blocks away might be experiencing a critical shortage of the exact same molecules. Because no real-time, decentralized local network exists, this supply-demand mismatch remains unresolved.
3. **🌱 Environmental Contamination:** Discarding expired chemical compounds poses a massive eco-toxicological threat to local groundwater resources. Preventing waste through peer-to-peer redistribution is the single most effective way to address this hazard.
4. **🔒 Trust & Transaction Barriers:** Transacting regulated medical supplies between independent pharmacies is restricted by trust deficits, delivery coordination disputes, and payment default risks.

**MedShelf** bridges this gap by introducing a decentralized, automated B2B ecosystem. By utilizing OCR-driven batch scanning, automated background expiration monitoring, geographical proximity-matching (Haversine formula), and secure escrow-based payments, MedShelf converts upcoming write-offs into active liquid assets.

---

## 📸 Application Preview

### 📊 Dashboard Analytics
A glassmorphic, dark-mode dashboard showcasing key metrics, real-time warning indicators, and transactional summaries.
![Dashboard](assets/dashboard.png)

### 🛒 Proximity-Matched Marketplace
A B2B liquidation marketplace matching sellers and buyers based on geographic distance, showing markdown pricing and easy purchase flows.
![Marketplace](assets/marketplace.png)

---

## ✨ Key Features

- **📊 Dynamic Analytics Dashboard:** Displays total inventory value, impending alerts, and active listings using responsive Recharts line and bar graphs.
- **🔄 Proximity-Matched B2B Marketplace:** Algorithmic matching calculations calculate the physical distance (in km) between pharmacies to prioritize nearby local listings.
- **⚡ Automated Expiry Alerts (BullMQ + Redis):** Schedules a daily cron worker to scan medicine expiries, creating warnings for 30-day, 15-day, and critical 7-day windows.
- **🔍 OCR Medicine Box Scanner (Tesseract.js):** Upload drug labels or invoices to automatically parse drug name, batch numbers, and expiry dates directly into inventory.
- **💳 Escrow Payment Integration (Razorpay):** Safe transactional flow where payments are held in virtual escrow and released to the seller's wallet ledger upon confirmed delivery.
- **🔒 Role-Based Access Control (RBAC):** Restricts administrative functions (`ADMIN`) while providing a streamlined operations interface for pharmacists (`PHARMACIST`).

---

## 🏗️ System Architecture

MedShelf is built on a modular, decoupled architecture optimized for performance, scalability, and security.

```mermaid
graph TD
    %% Frontend Layer
    subgraph Frontend [React SPA client]
        A[Vite + React 19 Client] --> B[Framer Motion Animations]
        A --> C[Recharts Analytics]
        A --> D[Tesseract.js OCR / Barcode Scanner]
    end

    %% Routing / Load Balancer
    A -- HTTPS REST / JWT --> E[Fastify API Gateway]

    %% Backend Layer
    subgraph Backend [Fastify Backend Service]
        E --> F[Auth Module & JWT Middleware]
        E --> G[Inventory & OCR Processing]
        E --> H[Marketplace & Proximity Engine]
        E --> I[Payments & Razorpay Escrow]
        E --> J[RBAC Middleware]
    end

    %% Queue / Worker Layer
    subgraph AsyncJobs [Background Jobs & Workers]
        K[BullMQ Queue Manager] <--> L[Redis Event Broker]
        M[Expiry Check Cron Worker] <-- Daily Trigger --> K
    end
    H -- Trigger Alerts --> K

    %% Database / Storage Layer
    subgraph DatabaseLayer [Data Persistence]
        N[Prisma ORM Client] --> O[(PostgreSQL DB)]
    end
    F & G & H & I & M --> N
```

---

## 🗄️ Database Schema

We use PostgreSQL managed through **Prisma ORM**. The data models are optimized with index structures for fast proximity queries and text search patterns.

### ER Diagram

```mermaid
erDiagram
    USER ||--o| PHARMACY : "belongs to / owns"
    PHARMACY ||--o{ MEDICINE : "stocks"
    PHARMACY ||--o{ LISTING : "seller"
    PHARMACY ||--o{ ORDER : "buyer"
    PHARMACY ||--o{ ORDER : "seller"
    PHARMACY ||--o{ ALERT : "receives"
    PHARMACY ||--o{ SAVED_SEARCH : "creates"
    MEDICINE ||--o{ LISTING : "listed as"
    LISTING ||--o{ ORDER : "purchased via"

    USER {
        string id PK
        string email UK
        string password
        string name
        enum role
        string pharmacyId FK
    }

    PHARMACY {
        string id PK
        string name
        string gstin UK
        string licenseNumber
        string address
        string city
        string location "Lat,Lng string"
        float walletBalance
    }

    MEDICINE {
        string id PK
        string name
        string manufacturer
        string batchNumber
        datetime expiryDate
        int quantity
        string unit
        float price
        string pharmacyId FK
    }

    LISTING {
        string id PK
        string medicineId FK
        string sellerId FK
        float discountPrice
        int quantity
        enum status
    }

    ORDER {
        string id PK
        string listingId FK
        string buyerId FK
        string sellerId FK
        int quantity
        float totalAmount
        enum status
        string paymentId
        string razorpayOrderId
        string paymentStatus
    }

    ALERT {
        string id PK
        string pharmacyId FK
        string type
        string message
        boolean isRead
    }

    SAVED_SEARCH {
        string id PK
        string query
        string pharmacyId FK
    }
```

---

## 🔄 Core Workflow

This flowchart details how expiring medicine flows from a Seller Pharmacy's inventory to a Buyer Pharmacy's purchase confirmation.

```mermaid
sequenceDiagram
    autonumber
    actor Seller as Seller Pharmacy
    actor Buyer as Buyer Pharmacy
    participant API as Fastify API
    participant Worker as BullMQ Worker
    participant DB as PostgreSQL
    participant Razorpay as Razorpay Escrow

    %% Expiry Phase
    Note over Seller, DB: 1. Expiry Check & Listing Phase
    Worker->>DB: Scan medicine expiries (LTE 30 Days)
    DB-->>Worker: Return expiring batches
    Worker->>DB: Generate Expiry Alert (EXPIRY_WARNING)
    Seller->>API: Fetch Alerts
    API-->>Seller: Return active Expiry Alerts
    Seller->>API: Create Listing (Discount Price, Quantity)
    API->>DB: Store Listing (Status: ACTIVE)

    %% Marketplace Phase
    Note over Buyer, API: 2. Marketplace & Discovery Phase
    Buyer->>API: Browse Marketplace (Coordinates: Lat,Lng)
    API->>DB: Fetch Active Listings
    API->>API: Sort by Proximity (Haversine Distance Formula)
    API-->>Buyer: Render nearby discounted medicines

    %% Purchase Phase
    Note over Buyer, Razorpay: 3. Secure B2B Escrow Transaction
    Buyer->>API: Initiate Purchase (Razorpay Order Request)
    API->>Razorpay: Create Order ID
    Razorpay-->>API: Return Order ID
    API-->>Buyer: Trigger Razorpay Checkout Modal
    Buyer->>Razorpay: Submit Payment
    Razorpay-->>Buyer: Payment Status: SUCCESS
    Buyer->>API: Verify Signature & Complete Order
    API->>DB: Update Order (Status: PAID, Payment: HELD_IN_ESCROW)
    
    %% Shipment & Wallet Release
    Note over Seller, Buyer: 4. Logistics & Escrow Release
    Seller->>Buyer: Ship medicine batch
    Buyer->>API: Mark Order as DELIVERED
    API->>DB: Release Escrow -> Add to Seller's Wallet Balance
    API-->>Seller: Notify Wallet Credited
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Framer Motion | High-performance Single Page Application with premium UI elements. |
| **Data Visualization**| Recharts | Interactive SVG graphics for inventory value and sales trends. |
| **OCR Processing** | Tesseract.js, HTML5-QRCode | Optical character recognition to parse medical invoice labels. |
| **Backend** | Fastify | Extremely fast, low-overhead Node.js REST API server. |
| **Database ORM** | Prisma | Typesafe database query constructor. |
| **Database** | PostgreSQL | Robust relational database. |
| **Cache & Queue** | Redis, BullMQ | Asynchronous task handling, cron alerts scheduling. |
| **Payment Gateway** | Razorpay SDK | B2B escrow wallet system integration. |

---

## 🚀 Installation & Setup

### Prerequisites
Make sure you have [Node.js (v18+)](https://nodejs.org/), [Docker Desktop](https://www.docker.com/), and [Git](https://git-scm.com/) installed on your machine.

### 1. Clone the Repository
```bash
git clone https://github.com/dayanandask/MedShelf.git
cd MedShelf
```

### 2. Launch Infrastructure Services
Spins up PostgreSQL and Redis in the background:
```bash
docker-compose up -d
```

### 3. Backend Setup
Navigate into the `api` directory, configure variables, apply schema migrations, and run the seeder:
```bash
cd api
npm install

# Setup Env (Edit .env with your specific port / secrets if necessary)
cp .env.example .env

# Sync database schema and generate Prisma Client
npx prisma db push

# Seed sample data (Pharmacies, medicines, active listings)
node prisma/seed-marketplace.js

# Start backend dev server
npm run dev
```

The Fastify server will be listening at `http://localhost:3000`.

### 4. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install

# Start Vite dev server
npm run dev
```

The frontend client will open at `http://localhost:5173`.

---

## 🔐 Credentials for Seeding Demo
You can log in to the system directly using these seeded credentials to test the multi-pharmacy listing features:

1. **Apollo Pharmacy** (Seller/Buyer)
   - Email: `apollo@medshelf.com`
   - Password: `password123`
2. **MedPlus Pharmacy** (Seller/Buyer)
   - Email: `medplus@medshelf.com`
   - Password: `password123`

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

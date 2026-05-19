# MedShelf Authentication & Authorization (RBAC) Technical Manual

This guide outlines the system design, cryptographic implementation, technology stack choices, database schema models, and request lifecycles governing authentication and authorization within MedShelf.

---

## 1. System Architecture Diagram

Below is the request-response lifecycle illustrating how authentication and role-based access control (RBAC) are enforced at the API gateway layer:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Frontend Client
    participant Server as Fastify API Server
    participant Middleware as Auth/RBAC Hook
    participant DB as PostgreSQL (Prisma)

    Client->>Server: HTTP Request with Header (Authorization: Bearer <token>)
    Server->>Middleware: Execute onRequest Hooks / Handler Hook
    alt JWT verification fails
        Middleware-->>Client: 401 Unauthorized Response (Token Expired/Invalid)
    else JWT validation passes (decodes token payload)
        Note over Middleware: request.user = { id, role, pharmacyId }
        alt Route requires specific roles (e.g., ADMIN)
            alt Role does not match allowedRoles
                Middleware-->>Client: 403 Forbidden Response (Insufficient Permissions)
            end
        end
        Middleware->>Server: Continue request to Route Handler
        Server->>DB: Perform transactional query filtered by pharmacyId
        DB-->>Server: Return data
        Server-->>Client: 200 OK (Protected Data Response)
    end
```

---

## 2. Technology Stack & Design Decisions

| Layer / Aspect | Technology Used | Why This Choice? | Key Advantage |
| :--- | :--- | :--- | :--- |
| **Token Handling** | **`@fastify/jwt`** | Fastify's native JWT implementation. It is built directly on fast JSON parsing systems. | Provides synchronous or asynchronous signing and validation of token payloads (`jwtVerify`). |
| **Password Hashing** | **`bcrypt`** | Industry-standard slow hashing algorithm using adaptive salting. | Effectively shields credentials stored in database files against brute-force/rainbow table attacks. |
| **Input Validation** | **`zod`** | Type-safe declarative schema parser. | Validates structured signup JSON bodies before hitting the database, rejecting malformed requests at runtime. |
| **Database ORM** | **`Prisma`** | Type-safe ORM utilizing transactions. | Guarantees that when a new pharmacist registers, the `Pharmacy` profile and the `User` account are created atomically. |

---

## 3. Database Schema Design (Prisma)

Authentication is bound to a **one-to-one or one-to-many relationship** between users and pharmacy entities. This ensures that every authenticated user is linked to a specific physical pharmacy.

```prisma
model User {
  id         String   @id @default(cuid())
  email      String   @unique
  password   String   // Hashed via bcrypt
  name       String
  role       Role     @default(PHARMACIST) // ADMIN, PHARMACIST, BUYER, etc.
  pharmacyId String?
  pharmacy   Pharmacy? @relation(fields: [pharmacyId], references: [id])
  createdAt  DateTime @default(now())
}

enum Role {
  ADMIN
  PHARMACIST
}

model Pharmacy {
  id            String   @id @default(cuid())
  name          String
  gstin         String   @unique
  licenseNumber String
  address       String
  city          String
  owner         User[]   // One-to-many relationship
}
```

---

## 4. Key Workflows & Code Implementation

### 4.1 Account Creation & Sign Up Workflow
When a new user signs up:
1. The backend parses input variables with a **Zod Schema** (`signupSchema`).
2. Generates a salt and hashes the password via `bcrypt.hash(data.password, 10)`.
3. Initiates a database **ACID transaction (`prisma.$transaction`)** to atomically:
   - Create a `Pharmacy` store profile.
   - Create a `User` account linked to that `Pharmacy`'s generated ID.
4. Generates and returns a signed JWT containing token payloads: `id`, `role`, and `pharmacyId`.

### 4.2 Cryptographic Session Token Verification
Every request to a protected endpoint must include the HTTP header:
`Authorization: Bearer <JSON_WEB_TOKEN>`

When a client queries a route, the Fastify middleware hooks catch it:
```javascript
// Add Auth Hook to inventory routes
fastify.addHook('onRequest', async (request, reply) => {
  try {
    await request.jwtVerify(); // Verifies signature and decodes payload into request.user
  } catch (err) {
    reply.status(401).send({ message: 'Unauthorized' });
  }
});
```

### 4.3 Fine-Grained Authorization (RBAC Middleware)
We implemented a customizable Role-Based Access Control (RBAC) helper function (`rbac.js`):
```javascript
export const authorize = (allowedRoles = []) => {
  return async (request, reply) => {
    try {
      // 1. Ensure user is authenticated first
      await request.jwtVerify();
      
      // 2. Inspect the user's role encoded in the token payload
      const { role } = request.user;

      // 3. Reject access if role is not allowed
      if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
        return reply.status(403).send({
          message: 'Access denied. Insufficient permissions.'
        });
      }
    } catch (err) {
      return reply.status(401).send({ message: 'Unauthorized' });
    }
  };
};
```
**Example protected route usage:**
```javascript
fastify.get('/api/admin/test', { preHandler: [authorize(['ADMIN'])] }, async (request, reply) => {
  return { message: 'Welcome, Admin! This is a protected route.' };
});
```

---

## 5. Potential System Design Interview Questions on this Area

### Q1: Why did you run User and Pharmacy creation inside a database transaction during signup?
**Answer:**
> "Creating a user profile and creating their corresponding pharmacy must be atomic operations. If we ran them as independent queries without a transaction, a database failure midway could result in a 'dangling user' who is not linked to any pharmacy business, or a pharmacy profile created without an owner account. 
> By enclosing both commands in a Prisma transaction (`$transaction`), PostgreSQL guarantees that either both entries are successfully written or both are discarded on error, ensuring strict data integrity."

### Q2: What are the security vulnerabilities of saving JWT tokens in `localStorage`? How would you mitigate them?
**Answer:**
> "Saving JWT tokens in `localStorage` exposes them to Cross-Site Scripting (XSS) attacks. If an attacker successfully injects a malicious script, they can query `localStorage.getItem('token')` and steal the user's credentials.
> To mitigate this risk in production, we should store JWTs inside an **HttpOnly, Secure, and SameSite=Strict cookie**. This makes the token completely inaccessible to client-side scripts while ensuring it is sent automatically by the browser with every HTTP request."

### Q3: How did you implement security for your platform? How is it maintained and how does it work?
**Answer:**
> "We implemented a multi-layered security defense-in-depth model across the frontend, API, and database layers:
> 
> 1. **Data Transport Security (TLS)**: All communication between the React client and the Fastify backend is intended to run over HTTPS (TLS 1.3), preventing packet-sniffing and man-in-the-middle (MITM) attacks.
> 2. **Authentication & Authorization Verification**: Standard JWT validation is done on the backend via `@fastify/jwt`. Every API route verifying inventory, marketplace transactions, or escrow checkouts is protected by custom middleware (`jwtVerify`). Access controls are managed at a granular, role-based level (`RBAC`) where endpoints reject unauthorized requests with a `403 Forbidden` if role privileges (e.g. `PHARMACIST` or `ADMIN`) do not match.
> 3. **Input Validation & Sanitization**: To guard against SQL Injection and Cross-Site Scripting (XSS) payload delivery, all incoming request bodies are verified using type-safe **Zod schemas** before database operations occur. 
> 4. **Database Query Parametrization**: Prisma ORM executes parameterized queries under the hood, completely neutralizing SQL injection vectors since user inputs are parsed as data variables, not executable query strings.
> 5. **CORS Configuration**: The Fastify server implements a strict Cross-Origin Resource Sharing (CORS) policy, limiting API request origins solely to the verified frontend origin.
> 
> This is maintained by keeping all credentials, secrets, and private keys strictly inside local `.env` files (never checked into version control), using cryptographically strong keys generated via Node's `crypto` module, and structuring clear separation of concerns between code modules."

# Backend Ledger API

A Node.js and Express API for user authentication, account management, and account-to-account transfers. MongoDB stores users, accounts, transactions, and immutable debit/credit ledger entries. JWTs authenticate protected endpoints.

> **Production status:** This project is a backend starter, not a production-ready banking system. Review the implementation caveats below before exposing it to real users or financial data.

## Features

- User registration and login with bcrypt-hashed passwords.
- JWT authentication, issued in a cookie and returned in the JSON response.
- Logout that clears the cookie and records the token in a blacklist with a three-day TTL.
- Protected account creation, account listing, and account balance lookup.
- Transfers represented by a transaction and paired debit/credit ledger entries.
- Idempotency keys for recognizing repeated transaction requests.
- A system-user-only endpoint for creating initial funds.
- Registration and successful-transaction email notifications through Gmail OAuth2.
- MongoDB-backed models with timestamps; ledger entries reject update and delete operations through the model.

## Requirements

- Node.js and npm compatible with the versions in `package-lock.json`.
- MongoDB. The transfer endpoints use MongoDB transactions, so the MongoDB deployment must support transactions (for local development, use a replica set rather than a standalone server).
- Gmail OAuth2 credentials if you want email notifications.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```dotenv
   MONGODB_URI=mongodb://127.0.0.1:27017/backend-ledger?replicaSet=rs0
   JWT_SECRET=replace-with-a-long-random-secret

   EMAIL_USER=your-address@gmail.com
   CLIENT_ID=your-google-oauth-client-id
   CLIENT_SECRET=your-google-oauth-client-secret
   REFRESH_TOKEN=your-google-oauth-refresh-token
   ```

   The MongoDB URI above assumes a local replica set named `rs0`. Replace it with your own connection string and replica-set configuration as needed. Keep `.env` out of version control and use your deployment platform's secret manager in production.

3. Start the server:

   ```bash
   npm run dev
   ```

   Or start without nodemon:

   ```bash
   npm start
   ```

The server listens on port `3000`. MongoDB connection and email transport status are logged at startup.

## API

All request and response bodies use JSON unless otherwise noted. The server parses JSON, URL-encoded bodies, and cookies.

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a user, issue a JWT, and send a welcome email. |
| `POST` | `/api/auth/login` | Validate credentials and issue a JWT. |
| `POST` | `/api/auth/logout` | Clear the token cookie and blacklist the presented token. |

#### Register

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Alex Example",
  "email": "alex@example.com",
  "password": "a-long-password"
}
```

On success, the response contains the new user's public fields and a `token`. The password is hashed before storage and is not selected by default from the database.

#### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "alex@example.com",
  "password": "a-long-password"
}
```

The response contains the user's public fields and a JWT. The server also sets a `token` cookie. For protected requests, send either that cookie or this header:

```http
Authorization: Bearer <jwt>
```

If a client is not retaining cookies, copy the `token` from the login response and send it as a Bearer token on subsequent requests.

#### Logout

Send the current cookie or an `Authorization: Bearer <jwt>` header to `POST /api/auth/logout`. The token is stored in the blacklist; protected middleware rejects blacklisted tokens. Blacklist records have a three-day TTL and are removed asynchronously by MongoDB. The TTL cleans up old records; the middleware lookup is what rejects a blacklisted token.

### Accounts

All account endpoints require authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/accounts/` | Create an active account for the authenticated user. |
| `GET` | `/api/accounts/` | List accounts belonging to the authenticated user. |
| `GET` | `/api/accounts/balance/:id` | Return the balance for an account owned by the authenticated user. |

New accounts default to `ACTIVE` status and `INR` currency. A balance is calculated from the account's ledger entries as total credits minus total debits; it is not stored as a mutable account field.

### Transactions

#### Transfer between accounts

```http
POST /api/transactions/
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{
  "fromAccount": "<source-account-id>",
  "toAccount": "<destination-account-id>",
  "amount": 250,
  "idempotencyKey": "a-unique-request-key"
}
```

The handler checks that both accounts exist and are active, checks the source balance, and uses a MongoDB session to create a transaction with debit and credit ledger entries. Reusing an idempotency key returns a response based on the existing transaction's status instead of creating another transfer.

#### Add initial funds

```http
POST /api/transactions/system/inital-funds
Authorization: Bearer <system-user-jwt>
Content-Type: application/json
```

```json
{
  "toAccount": "<destination-account-id>",
  "amount": 1000,
  "idempotencyKey": "a-unique-funding-request-key"
}
```

This endpoint is restricted to a user whose `systemUser` flag is true. It transfers funds from an account associated with that system user. The route is spelled `inital-funds` in the current implementation.

### Health check

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/hi` | Returns `Hello World`. |

## Data model overview

- **User:** Email, name, password hash, and a `systemUser` flag. Password and system-user fields are excluded from normal query results.
- **Account:** Owner, status (`ACTIVE`, `CLOSED`, or `FROZEN`), and currency (defaults to `INR`).
- **Transaction:** Source and destination account IDs, amount, status (`PENDING`, `COMPLETED`, `FAILED`, or `REVERSED`), and a unique idempotency key.
- **Ledger entry:** Account, amount, transaction reference, and type (`DEBIT` or `CREDIT`). The model prevents updates and deletes through its configured Mongoose middleware.
- **Blacklisted token:** JWT saved at logout, with a TTL index based on its creation time.

## Errors and status codes

Responses use endpoint-specific JSON shapes; there is not yet a shared error-response format. Common statuses include:

- `201 Created` for successful registration, account creation, and transaction creation.
- `200 OK` for successful login, logout, account listing, and balance lookup.
- `400 Bad Request` for invalid or incomplete transaction input.
- `401 Unauthorized` for missing, invalid, expired, or blacklisted tokens and invalid login credentials.
- `403 Forbidden` for an account ownership check failure or a non-system user calling the system endpoint.
- `404 Not Found` when an account cannot be found.
- `422 Unprocessable Entity` when registering an email that already exists.
- `500 Internal Server Error` for selected account and transaction failures.

## Project structure

```text
.
├── server.js
└── src/
    ├── app.js
    ├── config/
    │   └── db.js
    ├── controllers/
    ├── middlewares/
    ├── models/
    ├── routes/
    └── services/
        └── email.service.js
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run `server.js` with nodemon. |
| `npm start` | Run `server.js` with Node.js. |
| `npm test` | Not configured yet; the current script exits with “no test specified.” |

## Implementation caveats before production

- Transfer requests check account existence and status but do not verify that the authenticated user owns the source account. Add authorization checks before exposing transfers.
- The transaction handlers call `findOneAndUpdate` on the created transaction document. Verify and correct this update path before relying on successful transfers.
- The auth controller imports `../models/blacklist.model`, but the tracked file is named `blackList.model.js`. This casing mismatch can prevent the application from loading on case-sensitive filesystems.
- The system-user endpoint has no setup or provisioning command in this repository. Provision the system user and its account through a trusted administrative process.
- The server port is hard-coded to `3000`; cookie security options, CORS policy, rate limiting, and a centralized error format are not configured.
- The `npm test` script is a placeholder. Add and run automated tests before deployment.

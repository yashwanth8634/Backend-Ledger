# Backend Ledger

Banks keep records of money going into and out of accounts. This app uses the same basic idea: it records each transfer as money leaving one account and entering another, then calculates the balance from those records.

**Ledger** means the list of money going into and out of an account. This app is a simple version of the way banks use account records to track balances.

Users can also sign in as a system user to add starting funds to an account. The app can send emails when a user signs up or completes a transfer.

## Getting started

1. Install the packages:

   ```bash
   npm install
   ```

2. Add a `.env` file to the project folder:

   ```dotenv
   MONGODB_URI=your-mongodb-connection-string
   JWT_SECRET=your-secret
   EMAIL_USER=your-email@gmail.com
   CLIENT_ID=your-google-client-id
   CLIENT_SECRET=your-google-client-secret
   REFRESH_TOKEN=your-google-refresh-token
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

The app runs on port `3000`.

## API

Send JSON for request bodies. Protected routes need the login cookie or an `Authorization` header:

```http
Authorization: Bearer <token>
```

### Sign up and sign in

| Method | Endpoint | What it does |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Creates a user and sends a welcome email. |
| `POST` | `/api/auth/login` | Checks the user's email and password and returns a token. |
| `POST` | `/api/auth/logout` | Clears the login cookie and adds the token to the blacklist. |

Register with:

```json
{
  "name": "Alex Example",
  "email": "alex@example.com",
  "password": "a-long-password"
}
```

Sign in with:

```json
{
  "email": "alex@example.com",
  "password": "a-long-password"
}
```

The password is saved as a hash. Login tokens expire after three days. When a user logs out, the token is saved in the blacklist. Protected routes check the blacklist, and MongoDB removes blacklist records after three days.

### Accounts

These routes need a logged-in user.

| Method | Endpoint | What it does |
| --- | --- | --- |
| `POST` | `/api/accounts/` | Creates an account for the logged-in user. |
| `GET` | `/api/accounts/` | Lists the logged-in user's accounts. |
| `GET` | `/api/accounts/balance/:id` | Shows an account's balance. |

New accounts use `ACTIVE` status and `INR` currency. The balance is the total credits minus the total debits in that account's records.

### Transfers

#### Transfer between accounts

`POST /api/transactions/` needs a logged-in user.

```json
{
  "fromAccount": "<source-account-id>",
  "toAccount": "<destination-account-id>",
  "amount": 250,
  "idempotencyKey": "a-unique-request-key"
}
```

The app checks that both accounts exist and are active, and that the source account has enough money. It saves the transfer and its two account records together. Send a unique `idempotencyKey` for each transfer request; reusing a key returns the result of the earlier request.

#### Add starting funds

`POST /api/transactions/system/inital-funds` is for a logged-in system user.

```json
{
  "toAccount": "<destination-account-id>",
  "amount": 1000,
  "idempotencyKey": "a-unique-funding-request-key"
}
```

The money comes from an account owned by the system user. The path is spelled `inital-funds` in the current app.

### Health check

| Method | Endpoint | Response |
| --- | --- | --- |
| `GET` | `/health` | `Server is UP!!` |

## Status codes

| Code | Used for |
| --- | --- |
| `200` | Login, logout, account list, balance lookup, and a repeated transfer request. Logout also returns `200` when no token is sent. |
| `201` | User registration, account creation, and a new transfer. |
| `400` | Missing or invalid transfer details, inactive or missing transfer accounts, or not enough money. |
| `401` | Missing, invalid, expired, or blacklisted token; invalid login details. |
| `403` | Trying to see someone else's account balance or using the starting-funds route as a regular user. |
| `404` | Account not found in the balance or starting-funds routes. |
| `422` | Email is already registered. |
| `500` | A server error while creating an account or processing a transfer. |

## Project files

```text
.
├── server.js
└── src/
    ├── app.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── account.controller.js
    │   ├── auth.controller.js
    │   └── transaction.controller.js
    ├── middlewares/
    │   └── auth.middleware.js
    ├── models/
    │   ├── account.model.js
    │   ├── blackList.model.js
    │   ├── ledger.model.js
    │   ├── transaction.model.js
    │   └── user.model.js
    ├── routes/
    │   ├── account.routes.js
    │   ├── auth.routes.js
    │   └── transcation.routes.js
    └── services/
        └── email.service.js
```

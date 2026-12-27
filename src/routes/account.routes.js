const express = require('express')
const router = express.Router()
const authMiddleware = require("../middlewares/auth.middleware")
const accountController = require("../controllers/account.controller")

/**
 * - Creates a new account
 * - POST /api/accounts/
 * - Requires authentication
 */

router.post('/', authMiddleware.authMiddleware, accountController.createAccountController)

/**
 * - GET /api/accounts/
 * - Display all accounts for a specific user
 * - Protected Route
 */
router.get('/', authMiddleware.authMiddleware, accountController.getUserAccountsController)

/**
 * - GET /api/accounts/:id/getbalance
 * - Get the balance of a specific account
 * - Protected Route
 */

router.get('/balance/:id', authMiddleware.authMiddleware, accountController.getAccountBalanceController)





module.exports = router;
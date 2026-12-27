const express = require('express')
const router = express.Router()
const authMiddleware = require("../middlewares/auth.middleware")
const transcationController = require('../controllers/transaction.controller')

/**
 * - Create Transaction
 * - POST /api/transactions/
 */
router.post('/', authMiddleware.authMiddleware, transcationController.createTranscation)

/**
 * - POST api/transactions/system/inital-funds
 * - Create Inital funds for system user
 */

router.post('/system/inital-funds', authMiddleware.authSystemUserMiddleware, transcationController.createInitialFunds)




module.exports = router;
const accountModel = require("../models/account.model");



/**
 * - POST /api/accounts/create
 */
async function createAccountController(req, res) {
    try {
        const user = req.user
        const account = await accountModel.create({
            user: user._id,
        })
        res.status(201).json(account)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal Server Error" })
    }
}
/**
 * - GET /api/accounts/
 */
async function getUserAccountsController(req, res) {
    try {
        const user = req.user
        const accounts = await accountModel.find({ user: user._id })
        res.status(200).json(accounts)
    } catch (error) {
        console.error(error)
    }
}

/**
 * - POST /api/accounts/:id/getbalance
 * - Get the balance of a specific account
 * - Protected Route
 */
async function getAccountBalanceController(req, res) {
    //first check whether that account is belongs to logged in user?
    const user = req.user
    const account = await accountModel.findById(req.params.id)
    if (!account) {
        return res.status(404).json({ message: "Account not found" })
    }
    if (account.user.toString() !== user._id.toString()) {
        return res.status(403).json({ message: "Access denied" })
    }
    try {
        const balance = await account.getBalance()
        res.status(200).json({ balance })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal Server Error" })
    }
}


module.exports = {
    createAccountController,
    getAccountBalanceController,
    getUserAccountsController
}
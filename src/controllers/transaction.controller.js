const transactionModel = require("../models/transaction.model");
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service");
const ledgerModel = require("../models/ledger.model");
const mongoose = require("mongoose")


async function createTranscation(req, res) {
    /**
     * 1.Validate Request(Incoming Data)
     */
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
    if(!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ error: "fromAccount, toAccount, amount, and idempotencyKey are required" });
    }

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
        user: req.user._id
    });

    if (!fromUserAccount) {
        return res.status(404).json({ error: "Source account not found" });
    }


    const toUserAccount = await accountModel.findById({
        _id: toAccount
    })


    if(!fromUserAccount) {
        return res.status(400).json({ error: "from Account not found" });
    }

    if(!toUserAccount) {
        return res.status(400).json({ error: "to Account not found" });
    }

    /**
     * 2. Validate Idemotency Key
     */

    const isTranctionAlreadyExists = await transactionModel.findOne({
        idempotencyKey
    })

    if (isTranctionAlreadyExists) {
        if (isTranctionAlreadyExists.status == "COMPLETED") { 
            return res.status(200).json({
                message: "Transaction already completed",
                transaction:isTranctionAlreadyExists
            })
        }
        else if (isTranctionAlreadyExists.status == "PENDING") {
            return res.status(200).json({
                message: "Transaction is still processing",
            })
        }
        else if (isTranctionAlreadyExists.status == "FAILED") {
            return res.status(400).json({
                message: "Transaction failed",
                transaction: isTranctionAlreadyExists
            })
        }
        else if (isTranctionAlreadyExists.status == "REVERSED") {
            return res.status(400).json({
                message: "Transaction was reversed,please retry"
            })
        }
    }

    /**
     * 3. Check Account Status
     */
    if (fromUserAccount.status !== "ACTIVE") {
        return res.status(400).json({ error: "from Account is not active" });
    }

    if (toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({ error: "to Account is not active" });
    }

    /**
     * 4. Derive Sender Balance from Ledger
     */

    const balance = await fromUserAccount.getBalance()

    if(balance < amount) {
        return res.status(400).json({
            message:`Insufficient balance. Available balance: ${balance},required: ${amount}`
        });
    }

    /**
     * 5. Create Transaction (PENDING)
     */
    let transaction;
    try {
    

        const session = await mongoose.startSession()
        session.startTransaction()

        transaction = await transactionModel.create({
            fromAccount: fromAccount,
            toAccount: toAccount,
            amount: amount,
            idempotencyKey,
            status: "PENDING"
        }, { session })
    
        /**
         * 6. Create Debit Ledger Entry
         */
        const debitLedgerEntry = await ledgerModel.create([{
            account: fromAccount,
            amount: amount,
            type: "DEBIT",
            transcation: transaction._id
        }], { session })

        /**
         * 7. Create Credit Ledger Entry
         */
        const creditLedgerEntry = await ledgerModel.create([{
            account: toAccount,
            amount: amount,
            type: "CREDIT",
            transcation: transaction._id
        }], { session })

        /**
         * 8. Mark Transaction Status Completed
         */
        transaction.status = 'COMPLETED'
        await transaction.findOneAndUpdate({
            _id: transaction._id
        }, {
            status: 'COMPLETED'
        }, { session })

        /**
         * 9. End the Transaction Session
         */
        await session.commitTransaction()
        session.endSession();
    }catch(error) {
        return res.status(500).json({
            message:"Transcation is Pending,Please retry after sometime"
        });
    }

    /**
     * 10. SendEmail Notification
     */
    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount);

    return res.status(201).json({
        message: "Transaction completed successfully",
        transaction:transaction
    });


}

async function createInitialFunds(req, res) { 
    const { toAccount, amount, idempotencyKey } = req.body;

    if(!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    const toUserAccount = await accountModel.findById({
        _id: toAccount
    })

    if(!toUserAccount) {
        return res.status(404).json({ message: "Receiver account not found" });
    }

    const fromUserAccount = await accountModel.findOne({
        user:req.user._id
    })

    if(!fromUserAccount) {
        return res.status(404).json({ message: "System account not found" });
    }

    let transaction;
    try {

        const session = await mongoose.startSession();
        session.startTransaction();

        transaction = await transactionModel.create({
            fromAccount: fromUserAccount._id,
            toAccount: toAccount,
            amount: amount,
            idempotencyKey,
            status: "PENDING"
        }, { session })

        const debitLedgerEntry = await ledgerModel.create([{
            account: fromUserAccount._id,
            amount: amount,
            type: "DEBIT",
            transcation: transaction._id
        }], { session })

        const creditLedgerEntry = await ledgerModel.create([{
            account: toAccount,
            amount: amount,
            type: "CREDIT",
            transcation: transaction._id
        }], { session })

        transaction.status = "COMPLETED"
        await transaction.findOneAndUpdate({
            _id: transaction._id
        }, {
            status: 'COMPLETED'
        }, { session })

        await session.commitTransaction()
        session.endSession();

        return res.status(201).json({
            message: "Transaction completed successfully",
            transaction: transaction
        })
    } catch (error) {
        return res.status(500).json({
            message: "An error occurred while processing the transaction"
        })
    }



}

module.exports = {
    createTranscation,
    createInitialFunds
}
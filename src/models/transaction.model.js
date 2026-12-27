const mongoose = require("mongoose")

const transactionSchema = new mongoose.Schema({
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, "From Account is required for creating a Transaction"],
        index:true
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, "To Account is required for creating a Transaction"],
        index:true
    },
    status: {
        type: String,
        enum: {
            values: ['PENDING', 'COMPLETED', 'FAILED', 'REVERSED'],
            message:"Status must be one of: PENDING, COMPLETED, FAILED, REVERSED"
        },
        default:"PENDING"
    },
    amount: {
        type: Number,
        required: [true, "Amount is required for creating a Transaction"],
        min:[0, "Amount must be a positive number"]
    },
    idempotencyKey: {
        type: String,
        required: [true, "Idempotency Key is required for creating a Transaction"],
        unique: true,
        index:true
    }
}, {
    timestamps:true
})

const transactionModel = mongoose.model("transaction", transactionSchema)
module.exports = transactionModel;
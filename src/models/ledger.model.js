const mongoose = require("mongoose")

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, "From Account is required for creating a Transaction"],
        index: true,
        immutable:true
    },
    amount: {
        type: Number,
        required: [true, "Amount is required for creating a Transaction"],
        min:[0, "Amount must be a positive number"]
    },
    transcation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'transaction',
        required: [true, "Transaction is required for creating a Ledger"],
        index: true,
        immutable:true
    },
    type: {
        type: String,
        enum: {
            values:['DEBIT', 'CREDIT']
        },
        required: true,
        immutable:true
    }
    
}, {
    timestamps:true
})

function prevenLedgerModification() {
    throw new Error("Ledger entries cannot be modified after creation.")
}

ledgerSchema.pre('findOneAndUpdate', prevenLedgerModification)
ledgerSchema.pre('findOneAndDelete', prevenLedgerModification)
ledgerSchema.pre('findOneAndReplace', prevenLedgerModification)
ledgerSchema.pre('updateOne', prevenLedgerModification)
ledgerSchema.pre('updateMany', prevenLedgerModification)
ledgerSchema.pre('deleteMany', prevenLedgerModification)
ledgerSchema.pre('deleteOne', prevenLedgerModification)
ledgerSchema.pre('remove', prevenLedgerModification)

const ledgerModel = mongoose.model("ledger", ledgerSchema)
module.exports = ledgerModel;
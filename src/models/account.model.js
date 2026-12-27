const mongoose = require('mongoose');
const ledgerModel = require('./ledger.model')

const accountSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: [true, "User is required for creating an Account"]
    },
    status: {
        type:String,
        enum: {
            values: ['ACTIVE', 'CLOSED', 'FROZEN'],
            message:"Status must be one of: ACTIVE, CLOSED, FROZEN",
           
        },
        default:"ACTIVE"
        
    },
    currency: {
        type: String,
        required: true,
        default:"INR"
    }
}, {
    timestamps:true
})

accountSchema.methods.getBalance = async function () {
    const balanceData = await ledgerModel.aggregate([
        { $match: { account: this._id } },
        {
            $group: {
                _id: null,
                totalDebit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "DEBIT"] },
                            "$amount",
                            0
                        ]
                    }
                },
                totalCredit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "CREDIT"] },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        }, {
            $project: {
                _id: 0,
                balance:{$subtract: ["$totalCredit", "$totalDebit"]}
            }           
        }
        
    ])
    if (balanceData.length === 0) { 
        return 0
    } else {
        return balanceData[0].balance;
    }
    
}

accountSchema.index({ user: 1 },{status: 1});

const accountModel = mongoose.model('account', accountSchema);
module.exports = accountModel;


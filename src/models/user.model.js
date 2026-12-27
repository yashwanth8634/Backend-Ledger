const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email is required for creating a User'],
        trim: true,
        lowercase: true,
        match: [
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            'Please provide a valid email address',
        ],
        unique:[true, 'A user with this email already exists']
    },
    name: {
        type: String,
        required: [true, 'Name is required for creating a User'],
    },
    password: {
        type: String,
        required: [true, 'Password is required for creating a User'],
        minlength: [6, 'Password must be at least 6 characters long'],
        maxlength: [30, 'Password must be at most 12 characters long'],
        select:false
    },
    systemUser: {
        type: Boolean,
        default: false,
        immutable: true,
        select:false
    }
}, {
    timestamps:true
})

userSchema.pre("save",async function() {
    if(this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 12);
    }
    return;
})

userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
}

const userModel = mongoose.model('User', userSchema);
module.exports = userModel
   
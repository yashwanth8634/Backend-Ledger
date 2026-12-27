const userModel = require('../models/user.model')
const jwt = require("jsonwebtoken")
const tokenBlackListedModel = require('../models/blackList.model');



async function authMiddleware(req,res,next) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]

    if(!token) {
        return res.status(401).json({ message: "Unauthorized Access" })
    }

    const isBlackListed = await tokenBlackListedModel.findOne({ token });

    if (isBlackListed) {
        return res.status(401).json({ message: "Token is blacklisted" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById({ _id: decoded.userid })

        req.user = user

        return next()
    } catch (error) {
        return res.status(401).json({ message: "Invalid Token" })
    }
}

async function authSystemUserMiddleware(req, res, next) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]

    if (!token) {
        return res.status(401).json({ message: "Unauthorized Access" })
    }
    const isBlackListed = await tokenBlackListedModel.findOne({ token });

    if (isBlackListed) {
        return res.status(401).json({ message: "Token is blacklisted" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById({ _id: decoded.userid }).select("+systemUser")

        if (!user || !user.systemUser) {
            return res.status(403).json({ message: "Forbidden Access" })
        }

        req.user = user

        return next()
    } catch (error) {
        return res.status(401).json({ message: "Invalid Token" })
    }

}

module.exports = {
    authMiddleware,
    authSystemUserMiddleware
};
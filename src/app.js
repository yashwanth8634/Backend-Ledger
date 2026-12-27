const express = require('express')
const cookieParser = require("cookie-parser")
const app = express();

/**
 * - Require Routes
 */
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transcationRouter = require("./routes/transcation.routes")

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser())

/**
 * - Use Routes
 */
app.use("/api/auth", authRouter);
app.use("/api/accounts", accountRouter);
app.use("/api/transactions", transcationRouter);

app.get('/hi',(req,res)=>{
    res.send('Hello World');
})

module.exports = app;
import express from "express"
import {userRouter} from "./userRouter.js"
import {accountRouter} from "./account.js"

export const mainRouter = express.Router();

mainRouter.use("/user",userRouter);
mainRouter.use("/account", accountRouter);

import express from "express"
export const userRouter = express.Router();
import zod from "zod"
import jwt from "jsonwebtoken"
import {JWT_SECRET} from "../config.js"
import {authMiddleware} from "../middleware.js"
import {User} from "../db.js"
import {Account} from "../db.js"

const signupSchema = zod.object({
    username: zod.string(),
    password: zod.string(),
    firstName: zod.string(),
    lastName: zod.string()
})


userRouter.post("/signup", async (req, res) => {
    const body = req.body;

    const { success } = signupSchema.safeParse(body);
    if (!success) {
        return res.status(400).json({
            message: "Invalid inputs"
        });
    }

    const user = await User.findOne({
        username: body.username
    });

    if (user) {
        return res.status(409).json({
            message: "Email already taken"
        });
    }

    const dbUser = await User.create({
        username: req.body.username,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
    });

    const token = jwt.sign(
        { userId: dbUser._id },
        JWT_SECRET
    );

    await Account.create({
        userId: dbUser._id,
        balance: 1 + Math.random() * 10000
    });

    res.json({
        message: "User created successfully",
        token
    });
});


const signinBody = zod.object({
    username: zod.string().email(),
	password: zod.string()
})

userRouter.post("/signin", async (req,res)=>{
    const {success} = signinBody.safeParse(req.body);

    if (!success) {
        return res.status(411).json({
            message: "Incorrect inputs"
        })
    }

    const user = await User.findOne({
        username: req.body.username,
        password: req.body.password
    })

    if (user) {
        const token = jwt.sign({
            userId : user._id
        },JWT_SECRET)

        res.json({
            token : token
        })
    }

    res.status(411).json({
        message: "Error while logging in"
    })

})

const updateBody = zod.object({
	password: zod.string().optional(),
    firstName: zod.string().optional(),
    lastName: zod.string().optional(),
})

userRouter.put("/", authMiddleware, async (req, res) => {
    const { success } = updateBody.safeParse(req.body)
    if (!success) {
        res.status(411).json({
            message: "Error while updating information"
        })
    }

	await User.updateOne({ _id: req.userId }, req.body);
	
    res.json({
        message: "Updated successfully"
    })
})

userRouter.get("/bulk", async (req, res) => {
    const filter = req.query.filter || "";

    const users = await User.find({
        $or: [{
            firstName: {
                "$regex": filter
            }
        }, {
            lastName: {
                "$regex": filter
            }
        }]
    })

    res.json({
        user: users.map(user => ({
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            _id: user._id
        }))
    })
})


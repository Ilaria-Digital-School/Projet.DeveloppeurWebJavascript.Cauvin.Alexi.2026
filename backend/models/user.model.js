import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    userName:{
        type: String,
        required: true,
        trim: true
    },
    email:{
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    pwd:{
        type: String,
        required: true,
        select: false
    },
    imgUrl: String,
    userRole:{
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },
    tokenVersion: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

const user = mongoose.model("User", userSchema);

export default user;
import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    targetType: {
        type: String,
        enum: ["Recette", "Comment"],
        required: true
    },

    targetId: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: "targetType",
        required: true
    },

    reason: {
        type: String,
        enum: [
            "spam",
            "offensive",
            "inappropriate",
            "misinformation",
            "dangerous",
            "other"
        ],
        required: true
    },

    details: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ""
    },

    status: {
        type: String,
        enum: ["pending", "resolved", "rejected"],
        default: "pending",
        required: true
    },

    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    reviewedAt: {
        type: Date,
        default: null
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

reportSchema.index(
    { userId: 1, targetType: 1, targetId: 1 },
    { unique: true }
);

reportSchema.index({ targetType: 1, targetId: 1 });

reportSchema.index({ status: 1, createdAt: -1 });

const report = mongoose.model("Report", reportSchema);

export default report;
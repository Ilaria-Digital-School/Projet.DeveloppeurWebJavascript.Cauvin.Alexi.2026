import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    recetteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Recette",
        required: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

favoriteSchema.index(
    { userId: 1, recetteId: 1 },
    { unique: true }
);

favoriteSchema.index({ recetteId: 1 });

const favorite = mongoose.model("Favorite", favoriteSchema);

export default favorite;

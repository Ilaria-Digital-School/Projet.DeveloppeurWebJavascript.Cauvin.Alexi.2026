import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema({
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
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: {
            validator: function(value) {
                return Number.isInteger(value);
            },
            message: "La note doit être un nombre entier !"
        }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Empêcher plusieurs notes du même utilisateur sur une recette
ratingSchema.index({ userId: 1, recetteId: 1 },{ unique: true });

// Optimiser les recherches de notes par recette
ratingSchema.index({ recetteId: 1 });

const rating = mongoose.model("rating", ratingSchema);

export default rating;

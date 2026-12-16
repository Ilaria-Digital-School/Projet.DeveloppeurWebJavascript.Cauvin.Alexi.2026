import mongoose from "mongoose";

const recetteSchema = new mongoose.Schema({
    
    userId:{
        type: mongoose.Schema.Types.ObjectId, 
        ref: "User", 
        required: true
    },
    nom_recette: {
        type: String,
        required: true,
    },
    imgUrl: String,
    time: {
        type: Number,
        required: true

    },
    Kcal:{
        type: Number,
        required: true
    },
    difficulty:{
        type: [String],
        required: true
    },
    people:{
        type: Number,
        required: true,
    },
    ingredients:{
        type: [String],
        required: true,
        validate: { 
            validator: function(value) {
                return value.length > 0;
            },
            message: "La recette doit contenir au moins un ingrédient !"
        }
    },
    instructions: {
        type: String,
        required: true,
    },
    tag:{
        type: [String],
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

// Index composé pour le tri chronologique
recetteSchema.index({
    createdAt: -1,
    _id: -1
});

// Index multikey avec collation française
recetteSchema.index(
    { tag: 1 },
    {
        collation: {
            locale: "fr",
            strength: 1
        }
    }
);

// Index pour la recherche des recettes par auteur
recetteSchema.index({
    userId: 1
});

const recette = mongoose.model("Recette", recetteSchema);

export default recette;
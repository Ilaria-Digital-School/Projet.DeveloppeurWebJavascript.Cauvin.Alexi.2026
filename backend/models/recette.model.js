import mongoose from "mongoose";

const recetteSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    nom_recette: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100
    },
    imgUrl: {
        type: String,
        trim: true,
        maxlength: 2048
    },
    time: {
        type: Number,
        required: true,
        min: 1,
        max: 1440,
        validate: Number.isInteger
    },
    Kcal: {
        type: Number,
        required: true,
        min: 0,
        max: 20000
    },
    difficulty: {
        type: [{
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        }],
        required: true,
        validate: {
            validator: function(value) {
                return value.length > 0;
            },
            message: "La difficulté est obligatoire !"
        }
    },
    people: {
        type: Number,
        required: true,
        min: 1,
        max: 100,
        validate: Number.isInteger
    },
    ingredients: {
        type: [{
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        }],
        required: true,
        validate: {
            validator: function(value) {
                return value.length > 0 && value.length <= 100;
            },
            message: "La recette doit contenir entre 1 et 100 ingrédients !"
        }
    },
    instructions: {
        type: String,
        required: true,
        trim: true,
        maxlength: 20000
    },
    tag: {
        type: [{
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        }],
        required: true,
        validate: {
            validator: function(value) {
                return value.length > 0 && value.length <= 10;
            },
            message: "La recette doit contenir entre 1 et 10 tags !"
        }
    },
    createdAt: {
        type: Date,
        default: Date.now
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
import express from "express";
import cors from "cors";
import helmet from "helmet";
import recetteRoutes from "./routes/recette.routes.js";
import userRoutes from "./routes/user.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import commentsRoutes from "./routes/comments.routes.js";
import ratingRoutes from "./routes/rating.routes.js";
import favorisRoutes from "./routes/favorite.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import reportRoutes from "./routes/report.routes.js";
import { recipeUploadDir } from "./utils/image.utils.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(helmet());

app.use(cors({
    origin: "http://localhost:4200",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({
    limit: "100kb"
}));

// Distribution des images des recettes
app.use(
    "/uploads/recettes",
    helmet.crossOriginResourcePolicy({
        policy: "cross-origin"
    }),
    express.static(recipeUploadDir, {
        index: false,
        dotfiles: "deny"
    })
);


// Test Serveur
app.get("/api/health", (req,res) =>{
    res.status(200).json({
        message: "Bienvenu sur l'API Dishub !"
    });
});

// Recettes
app.use("/api/recipes", recetteRoutes);

//Authentification
app.use("/api/auth", userRoutes);

// Profile
app.use("/api/users", profileRoutes);

// Commentaires
app.use('/api/recipes', commentsRoutes);

// Rating
app.use("/api/recipes", ratingRoutes);

// Favoris
app.use("/api/recipes", favorisRoutes);

// Signalement
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);

// Routes introuvable
app.use((req, res, next) => {
    const error = new Error("Route introuvable !");
    error.statusCode = 404;
    next(error);
});

// Erreurs
app.use(errorHandler);

export default app;
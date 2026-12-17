import express from "express";
import cors from "cors";
import recetteRoutes from "./routes/recette.routes.js";
import userRoutes from "./routes/user.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import commentsRoutes from "./routes/comments.routes.js";
import ratingRoutes from "./routes/rating.routes.js";
import favorisRoutes from "./routes/favorite.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import reportRoutes from "./routes/report.routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(cors({
    origin: "http://localhost:4200"
}));

app.use(express.json());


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

// Erreurs
app.use(errorHandler);

export default app;
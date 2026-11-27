import app from "./app.js";
import connectDB from "./config/db.js";
import dotenv from "dotenv"; 


dotenv.config();

connectDB();

// process.env => va chercher l'url de la base de donnée 

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Serveur DisHub démarré sur le port ${PORT}`);
  });
};

startServer();
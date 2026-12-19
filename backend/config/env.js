export const validateEnv = () => {

    if (!process.env.MONGO_URI?.trim()) {
        console.error("La variable MONGO_URI est manquante !");
        process.exit(1);
    }

    if (!process.env.JWT_SECRET?.trim()) {
        console.error("La variable JWT_SECRET est manquante !");
        process.exit(1);
    }

    if (Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
        console.error("Le JWT_SECRET doit contenir au moins 32 octets !");
        process.exit(1);
    }

    const port = Number(process.env.PORT ?? 3000);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        console.error("Le port du serveur est invalide !");
        process.exit(1);
    }

};
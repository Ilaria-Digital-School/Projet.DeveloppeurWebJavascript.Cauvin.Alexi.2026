export const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const buildAccentInsensitiveRegex = (value) => {

    // Normalisation du texte recherché
    const normalizedValue = value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

    // Définition des variantes accentuées
    const accents = {
        a: "[aàâä]",
        e: "[eéèêë]",
        i: "[iîï]",
        o: "[oôö]",
        u: "[uùûü]",
        c: "[cç]",
        y: "[yÿ]"
    };

    // Construction de l'expression régulière
    const regex = normalizedValue.split("").map(character => {
        if (accents[character]) {
            return accents[character];
        }

        return escapeRegex(character);
        }).join("");

    return regex;
}

// Informations publiques de l'auteur
export interface CommentAuthor {
    _id: string;
    userName: string;
    imgUrl?: string;
}

// Propriétés communes des commentaires
export interface CommentBase {
    _id: string;
    recetteId: string;
    parentId: string | null;
    content: string;
    isDeleted: boolean;
    createdAt: string;
}

// Commentaire destiné à l'affichage
export interface CommentData extends CommentBase {
    userId: CommentAuthor | null;
}

// Commentaire principal avec ses réponses
export interface CommentWithReplies extends CommentData {
    replies: CommentData[];
}

// Données de création
export interface CreateCommentData {
    content: string;
    parentId?: string | null;
}

// Données de modification
export interface UpdateCommentData {
    content: string;
}

// Commentaire retourné après création ou modification
export interface CommentMutationData extends CommentBase {
    userId: string;
}

// Réponse après création ou modification
export interface CommentMutationResponse {
    message: string;
    comment: CommentMutationData;
}

// Réponse après suppression
export interface DeleteCommentResponse {
    message: string;
}
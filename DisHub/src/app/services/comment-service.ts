import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environnements/environnement';
import { CommentWithReplies, CreateCommentData, UpdateCommentData, CommentMutationResponse, DeleteCommentResponse } from '../models/comment.model';

@Injectable({
    providedIn: 'root'
})

export class CommentService {

    private recipeURL: string = environment.apiUrl + '/recipes';

    private httpClient = inject(HttpClient);

    // Récupération des commentaires d'une recette
    getCommentsByRecipe(recipeId: string): Observable<CommentWithReplies[]> {
        return this.httpClient.get<CommentWithReplies[]>(
            this.recipeURL + '/' + recipeId + '/comments'
        );
    }

    // Publication d'un commentaire ou d'une réponse
    addComment(recipeId: string, commentData: CreateCommentData): Observable<CommentMutationResponse> {
        return this.httpClient.post<CommentMutationResponse>(
            this.recipeURL + '/' + recipeId + '/comments',
            commentData
        );
    }

    // Modification d'un commentaire
    updateComment(commentId: string, commentData: UpdateCommentData): Observable<CommentMutationResponse> {
        return this.httpClient.put<CommentMutationResponse>(
            this.recipeURL + '/comments/' + commentId,
            commentData
        );
    }

    // Suppression d'un commentaire
    deleteComment(commentId: string): Observable<DeleteCommentResponse> {
        return this.httpClient.delete<DeleteCommentResponse>(
            this.recipeURL + '/comments/' + commentId
        );
    }
}
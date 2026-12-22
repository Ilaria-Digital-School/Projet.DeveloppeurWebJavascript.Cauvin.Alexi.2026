// Structure des informations personnelles
export interface UserProfile {
  _id: string;
  userName: string;
  email: string;
  imgUrl?: string;
  userRole: 'user' | 'admin';
  createdAt: string;
}

// Données envoyées pour modifier le profil
export interface UpdateProfileData {
  userName: string;
}

// Réponse du backend après modification du profil
export interface UpdateProfileResponse {
  message: string;
  user: UserProfile;
}

// Données envoyées pour modifier le mot de passe
export interface UpdatePasswordData {
  oldPwd: string;
  newPwd: string;
  confirmPwd: string;
}

// Réponse du backend après modification du mot de passe
export interface UpdatePasswordResponse {
  message: string;
}
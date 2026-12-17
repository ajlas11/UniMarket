export interface PublicUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
}
export interface AuthResult {
  token: string;
  user: PublicUser;
}

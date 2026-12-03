export type UserRole = "admin" | "user";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Admin {
  id: number;
  name: string;        
  email: string;
  role: string;        
  created_at?: string;
  updated_at?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: Admin;
}

export interface MeResponse {
  user: Admin;
}

export interface AuthState {
  user: Admin | null;
  token: string | null;
  isAuthenticated: boolean;
}

// Optional: Helper type for API responses
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// Optional: Type for paginated responses
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
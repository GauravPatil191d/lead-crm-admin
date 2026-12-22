
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";

import AxiosClient from "@/lib/axios.client";

export type UserRole =
  | "SUPER_ADMIN"
  | "SUB_ADMIN"
  | "SUPPORT_AGENT";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  number: string;
  role: UserRole;
}

interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: AuthUser;
  };
}

interface LoginContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const LoginContext = createContext<LoginContextType | undefined>(undefined);

export default function LoginProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await AxiosClient.post<LoginResponse>(
        "/auth/login",
        {
          email,
          password,
        }
      );

      const { success, message, data } = response.data;
      const responseUser = data?.user;

      if (
        !success ||
        typeof data?.token !== "string" ||
        !data.token ||
        !responseUser?.id ||
        !responseUser.name ||
        !responseUser.email ||
        !responseUser.number ||
        !["SUPER_ADMIN", "SUB_ADMIN", "SUPPORT_AGENT"].includes(
          responseUser.role,
        )
      ) {
        throw new Error(message || "Invalid login response");
      }

      setToken(data.token);
      setUser(responseUser);

      AxiosClient.defaults.headers.common.Authorization =
        `Bearer ${data.token}`;
    } catch (error: unknown) {
      let message = "Unable to login. Please try again.";

      if (axios.isAxiosError<{ message?: string }>(error)) {
        message = error.response?.data?.message || message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setError(null);

    delete AxiosClient.defaults.headers.common.Authorization;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      error,
      login,
      logout,
    }),
    [user, token, isLoading, error, login, logout]
  );

  return (
    <LoginContext.Provider value={value}>
      {children}
    </LoginContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(LoginContext);

  if (!context) {
    throw new Error("useAuth must be used inside LoginProvider");
  }

  return context;
}


"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

const TOKEN_COOKIE = "itr_lead_token";
const USER_COOKIE = "itr_lead_user";
const REMEMBERED_SESSION_AGE = 60 * 60 * 24 * 7;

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
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<AuthUser>;
  logout: () => void;
}

const LoginContext = createContext<LoginContextType | undefined>(undefined);

function cookieOptions(rememberMe = false) {
  const maxAge = rememberMe ? `; Max-Age=${REMEMBERED_SESSION_AGE}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  return `; Path=/; SameSite=Lax${maxAge}${secure}`;
}

function readCookie(name: string) {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!cookie) {
    return null;
  }

  try {
    return decodeURIComponent(cookie.slice(prefix.length));
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, rememberMe = false) {
  document.cookie =
    `${name}=${encodeURIComponent(value)}${cookieOptions(rememberMe)}`;
}

function removeCookie(name: string) {
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${
    window.location.protocol === "https:" ? "; Secure" : ""
  }`;
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length > 0 &&
    typeof candidate.email === "string" &&
    candidate.email.trim().length > 0 &&
    typeof candidate.number === "string" &&
    candidate.number.trim().length > 0 &&
    ["SUPER_ADMIN", "SUB_ADMIN", "SUPPORT_AGENT"].includes(
      String(candidate.role),
    )
  );
}

export default function LoginProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedToken = readCookie(TOKEN_COOKIE);
    const storedUser = readCookie(USER_COOKIE);

    if (storedToken && storedUser) {
      try {
        const parsedUser: unknown = JSON.parse(storedUser);

        if (isAuthUser(parsedUser)) {
          setToken(storedToken);
          setUser(parsedUser);
          AxiosClient.defaults.headers.common.Authorization =
            `Bearer ${storedToken}`;
          setIsLoading(false);
          return;
        }
      } catch {
        removeCookie(TOKEN_COOKIE);
        removeCookie(USER_COOKIE);
      }
    }

    if (storedToken || storedUser) {
      removeCookie(TOKEN_COOKIE);
      removeCookie(USER_COOKIE);
    }
    delete AxiosClient.defaults.headers.common.Authorization;
    setIsLoading(false);
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      rememberMe = false,
    ): Promise<AuthUser> => {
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
          !isAuthUser(responseUser)
        ) {
          throw new Error(message || "Invalid login response");
        }

        writeCookie(TOKEN_COOKIE, data.token, rememberMe);
        writeCookie(USER_COOKIE, JSON.stringify(responseUser), rememberMe);
        setToken(data.token);
        setUser(responseUser);

        AxiosClient.defaults.headers.common.Authorization =
          `Bearer ${data.token}`;

        return responseUser;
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
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setError(null);
    removeCookie(TOKEN_COOKIE);
    removeCookie(USER_COOKIE);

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

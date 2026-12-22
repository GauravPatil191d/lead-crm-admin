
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

export interface CreateUserPayload {
  name: string;
  email: string;
  number: string;
  password: string;
  role: UserRole;
}

export interface CreatedUser {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  number: string;
  role: UserRole;
  isActive?: boolean;
  createdAt?: string;
}

interface CreateUserResponse {
  success: boolean;
  message: string;
  data?: CreatedUser;
}

interface UserContextType {
  isLoading: boolean;
  error: string | null;
  successMessage: string | null;
  createUser: (payload: CreateUserPayload) => Promise<CreatedUser | undefined>;
  clearMessages: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export default function UserProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const createUser = useCallback(
    async (
      payload: CreateUserPayload
    ): Promise<CreatedUser | undefined> => {
      try {
        setIsLoading(true);
        clearMessages();

        const response = await AxiosClient.post<CreateUserResponse>(
          "/new-users/create-user",
          payload
        );

        const { success, message, data } = response.data;

        if (!success) {
          throw new Error(message || "Unable to create user");
        }

        setSuccessMessage(message || "User created successfully");

        return data;
      } catch (error: unknown) {
        let message = "Unable to create user. Please try again.";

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
    [clearMessages]
  );

  const value = useMemo(
    () => ({
      isLoading,
      error,
      successMessage,
      createUser,
      clearMessages,
    }),
    [isLoading, error, successMessage, createUser, clearMessages]
  );

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useUsers must be used inside UserProvider");
  }

  return context;
}

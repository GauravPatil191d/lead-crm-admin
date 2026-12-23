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

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  number?: string;
  role?: UserRole;
  password?: string;
  isActive?: boolean;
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

interface UserPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CreateUserResponse {
  success: boolean;
  message: string;
  data?: CreatedUser;
}

interface GetUsersResponse {
  success: boolean;
  message: string;
  data?: {
    users: CreatedUser[];
    pagination: UserPagination;
  };
}

interface UserResponse {
  success: boolean;
  message: string;
  data?: CreatedUser;
}

interface DeleteUserResponse {
  success: boolean;
  message: string;
  data?: { id: string };
}

interface SupportAgentsResponse {
  success: boolean;
  message: string;
  data?: CreatedUser[];
}

interface UserContextType {
  users: CreatedUser[];
  isLoading: boolean;
  error: string | null;
  successMessage: string | null;
  getAllUsers: (
    page?: number,
    limit?: number,
  ) => Promise<UserPagination | null>;
  getSupportAgents: () => Promise<CreatedUser[] | null>;
  getUserById: (userId: string) => Promise<CreatedUser>;
  createUser: (payload: CreateUserPayload) => Promise<CreatedUser>;
  updateUser: (
    userId: string,
    payload: UpdateUserPayload,
  ) => Promise<CreatedUser>;
  deleteUser: (userId: string) => Promise<void>;
  clearMessages: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
}

export default function UserProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [users, setUsers] = useState<CreatedUser[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const getAllUsers = useCallback(
    async (page = 1, limit = 100): Promise<UserPagination | null> => {
      try {
        setIsLoading(true);
        clearMessages();

        const allUsers: CreatedUser[] = [];
        let currentPage = page;
        let pagination: UserPagination | undefined;

        do {
          const response = await AxiosClient.get<GetUsersResponse>(
            "/new-users/get-all-users",
            { params: { page: currentPage, limit } }
          );
          const { success, message, data } = response.data;

          if (!success || !data || !Array.isArray(data.users)) {
            throw new Error(message || "Unable to fetch users");
          }

          allUsers.push(...data.users);
          pagination = data.pagination;
          currentPage += 1;
        } while (pagination && currentPage <= pagination.totalPages);

        if (!pagination) {
          throw new Error("Unable to fetch users");
        }

        setUsers(allUsers);
        return pagination;
      } catch (error: unknown) {
        const message = getErrorMessage(error, "Unable to fetch users");
        setError(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [clearMessages]
  );

  const updateUser = useCallback(
    async (
      userId: string,
      payload: UpdateUserPayload,
    ): Promise<CreatedUser> => {
      try {
        setIsLoading(true);
        clearMessages();

        const response = await AxiosClient.put<UserResponse>(
          `/new-users/users/${encodeURIComponent(userId)}`,
          payload
        );
        const { success, message, data } = response.data;

        if (!success || !data) {
          throw new Error(message || "Unable to update user");
        }

        setUsers((currentUsers) =>
          currentUsers.map((currentUser) =>
            currentUser.id === userId || currentUser._id === userId
              ? data
              : currentUser
          )
        );
        setSuccessMessage(message || "User updated successfully");

        return data;
      } catch (error: unknown) {
        const message = getErrorMessage(error, "Unable to update user");
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [clearMessages]
  );

  const getUserById = useCallback(
    async (userId: string): Promise<CreatedUser> => {
      try {
        setIsLoading(true);
        clearMessages();

        const response = await AxiosClient.get<UserResponse>(
          `/new-users/users/${encodeURIComponent(userId)}`
        );

        const { success, message, data } = response.data;

        if (!success || !data) {
          throw new Error(message || "Unable to fetch user");
        }

        return data;
      } catch (error: unknown) {
        const message = getErrorMessage(error, "Unable to fetch user");
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [clearMessages]
  );

  const getSupportAgents = useCallback(
    async (): Promise<CreatedUser[] | null> => {
      try {
        setIsLoading(true);
        clearMessages();

        const response = await AxiosClient.get<SupportAgentsResponse>(
          "/new-users/support-agents"
        );
        const { success, message, data } = response.data;

        if (!success || !Array.isArray(data)) {
          throw new Error(message || "Unable to fetch support agents");
        }

        return data;
      } catch (error: unknown) {
        const message = getErrorMessage(
          error,
          "Unable to fetch support agents"
        );
        setError(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [clearMessages]
  );

  const createUser = useCallback(
    async (payload: CreateUserPayload): Promise<CreatedUser> => {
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

        const createdUser: CreatedUser = {
          id: data?.id,
          _id: data?._id,
          name: data?.name || payload.name,
          email: data?.email || payload.email,
          number: data?.number || payload.number,
          role: data?.role || payload.role,
          isActive: data?.isActive,
          createdAt: data?.createdAt,
        };

        setUsers((currentUsers) => [createdUser, ...currentUsers]);
        setSuccessMessage(message || "User created successfully");

        return createdUser;
      } catch (error: unknown) {
        const message = getErrorMessage(
          error,
          "Unable to create user. Please try again."
        );
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [clearMessages]
  );

  const deleteUser = useCallback(
    async (userId: string): Promise<void> => {
      try {
        setIsLoading(true);
        clearMessages();

        const response = await AxiosClient.delete<DeleteUserResponse>(
          `/new-users/users/${encodeURIComponent(userId)}`
        );

        const { success, message } = response.data;

        if (!success) {
          throw new Error(message || "Unable to delete user");
        }

        setUsers((currentUsers) =>
          currentUsers.filter(
            (user) => user.id !== userId && user._id !== userId
          )
        );
        setSuccessMessage(message || "User deleted successfully");
      } catch (error: unknown) {
        const message = getErrorMessage(error, "Unable to delete user");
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
      users,
      isLoading,
      error,
      successMessage,
      getAllUsers,
      getSupportAgents,
      getUserById,
      createUser,
      updateUser,
      deleteUser,
      clearMessages,
    }),
    [
      users,
      isLoading,
      error,
      successMessage,
      getAllUsers,
      getSupportAgents,
      getUserById,
      createUser,
      updateUser,
      deleteUser,
      clearMessages,
    ]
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
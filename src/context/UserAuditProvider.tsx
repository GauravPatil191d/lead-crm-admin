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

export interface AuditLog {
  _id: string;
  userId: string;
  name?: string;
  email?: string;
  role?: string;
  action: string;
  createdAt: string;
  updatedAt?: string;
}

interface AuditLogsApiResponse {
  success: boolean;
  message?: string;
  data: {
    logs: AuditLog[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

interface UserAuditContextType {
  logs: AuditLog[];
  isLoading: boolean;
  error: string | null;
  getAuditLogs: () => Promise<AuditLog[] | null>;
  clearAuditLogs: () => void;
}

const UserAuditContext = createContext<
  UserAuditContextType | undefined
>(undefined);

export function UserAuditProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getAuditLogs = useCallback(async (): Promise<AuditLog[] | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response =
        await AxiosClient.get<AuditLogsApiResponse>(
          "/user-audit/logs"
        );
      const auditLogs = response.data.data?.logs;

      if (
        !response.data.success ||
        !Array.isArray(auditLogs)
      ) {
        setError(
          response.data.message || "Failed to fetch audit logs."
        );
        return null;
      }

      setLogs(auditLogs);

      return auditLogs;
    } catch (err: unknown) {
      let message = "Failed to fetch audit logs.";

      if (axios.isAxiosError(err)) {
        message = err.response?.data?.message || message;
      }

      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearAuditLogs = useCallback(() => {
    setLogs([]);
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      logs,
      isLoading,
      error,
      getAuditLogs,
      clearAuditLogs,
    }),
    [logs, isLoading, error, getAuditLogs, clearAuditLogs],
  );

  return (
    <UserAuditContext.Provider value={value}>
      {children}
    </UserAuditContext.Provider>
  );
}

export function useUserAudit(): UserAuditContextType {
  const context = useContext(UserAuditContext);

  if (!context) {
    throw new Error(
      "useUserAudit must be used within a UserAuditProvider."
    );
  }

  return context;
}
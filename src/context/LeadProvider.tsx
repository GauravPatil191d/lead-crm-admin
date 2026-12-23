"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import axios from "axios";
import AxiosClient from "@/lib/axios.client";

export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "QUALIFIED"
  | "LOST"
  | "WON";

export interface LeadNote {
  _id: string;
  message: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadTag {
  _id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  _id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  status: LeadStatus;
  tags: string[];
  notes: LeadNote[];
  assignedTo: string | null;
  assignedBy: string | null;
  assignedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadAgent {
  _id: string;
  name: string;
  email: string;
  role: string;
}

export interface CreateLeadPayload {
  name: string;
  email: string;
  phone: string;
  source: string;
  status?: LeadStatus;
  tags?: string[];
}

export type UpdateLeadPayload = Partial<CreateLeadPayload>;

export interface LeadFilters {
  search?: string;
  status?: LeadStatus;
  assignedTo?: string;
  tag?: string;
  source?: string;
  page?: number;
  limit?: number;
}

export interface AssignmentPayload {
  leadId: string;
  agentId: string;
}

export interface LeadsListResponse {
  leads: Lead[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface LeadsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface GetLeadsResponse {
  success: boolean;
  message?: string;
  data: Lead[];
  pagination: LeadsPagination;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ApiResult {
  success: boolean;
  message?: string;
}

interface LeadContextType {
  isLoading: boolean;
  error: string | null;
  success: string | null;

  clearMessages: () => void;

  getLeads: (
    filters?: LeadFilters
  ) => Promise<LeadsListResponse | null>;

  getAllLeads: (
    filters?: Omit<LeadFilters, "page" | "limit">
  ) => Promise<Lead[] | null>;

  getLeadById: (leadId: string) => Promise<Lead | null>;

  createLead: (
    payload: CreateLeadPayload
  ) => Promise<Lead | null>;

  updateLead: (
    leadId: string,
    payload: UpdateLeadPayload
  ) => Promise<Lead | null>;

  deleteLead: (leadId: string) => Promise<boolean>;

  getTags: () => Promise<LeadTag[] | null>;

  createTag: (name: string) => Promise<LeadTag | null>;

  updateTag: (tagId: string, name: string) => Promise<boolean>;

  deleteTag: (tagId: string) => Promise<boolean>;

  addNote: (
    leadId: string,
    message: string
  ) => Promise<LeadNote | null>;

  updateNote: (
    leadId: string,
    noteId: string,
    message: string
  ) => Promise<boolean>;

  deleteNote: (
    leadId: string,
    noteId: string
  ) => Promise<boolean>;

  getAgents: () => Promise<LeadAgent[] | null>;

  assignLead: (
    payload: AssignmentPayload
  ) => Promise<boolean>;

  reassignLead: (
    payload: AssignmentPayload
  ) => Promise<boolean>;

  exportLeadsToExcel: () => Promise<boolean>;
}

const LeadContext = createContext<LeadContextType | undefined>(
  undefined
);

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;

    if (data && typeof data.message === "string") {
      return data.message;
    }

    if (err.response) {
      return `${fallback} (HTTP ${err.response.status}).`;
    }

    if (err.code === "ERR_NETWORK") {
      return `${fallback} The API could not be reached; check the API URL, server, and CORS configuration.`;
    }

    return err.message || fallback;
  }

  if (err instanceof Error) {
    return err.message || fallback;
  }

  return fallback;
}

export function LeadProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [pendingRequests, setPendingRequests] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isLoading = pendingRequests > 0;

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  const execute = useCallback(async <T,>(
    request: () => Promise<T>,
    fallbackError: string,
    successMessage?: string
  ): Promise<T | null> => {
    clearMessages();
    setPendingRequests((prev) => prev + 1);

    try {
      const result = await request();

      if (successMessage) {
        setSuccess(successMessage);
      }

      return result;
    } catch (err: unknown) {
      setError(getErrorMessage(err, fallbackError));
      return null;
    } finally {
      setPendingRequests((prev) => prev - 1);
    }
  }, [clearMessages]);

  const getLeads = useCallback(async (
    filters?: LeadFilters
  ): Promise<LeadsListResponse | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.get<GetLeadsResponse>("/leads", {
          params: filters,
        });

        const body = response.data;

        if (!body?.success) {
          if (process.env.NODE_ENV !== "production") {
            console.error("[LeadProvider] GET /leads was unsuccessful", {
              success: body?.success,
              hasData: Boolean(body?.data),
            });
          }

          throw new Error(
            body?.message || "The leads API reported an unsuccessful request.",
          );
        }

        const pagination = body.pagination;
        const hasValidPagination =
          pagination !== null &&
          pagination !== undefined &&
          Number.isFinite(pagination.page) &&
          Number.isFinite(pagination.limit) &&
          Number.isFinite(pagination.total) &&
          Number.isFinite(pagination.totalPages);

        if (!Array.isArray(body.data) || !hasValidPagination) {
          if (process.env.NODE_ENV !== "production") {
            console.error("[LeadProvider] GET /leads returned an unexpected response shape", {
              hasLeadsArray: Array.isArray(body.data),
              hasPagination: hasValidPagination,
            });
          }

          throw new Error(
            body.message || "Unexpected response from GET /leads.",
          );
        }

        return {
          leads: body.data,
          ...pagination,
        };
      },
      "Failed to fetch leads."
    );
  }, [execute]);

  const getAllLeads = useCallback(async (
    filters?: Omit<LeadFilters, "page" | "limit">
  ): Promise<Lead[] | null> => {
    const limit = 100;
    const firstPage = await getLeads({ ...filters, page: 1, limit });

    if (!firstPage) {
      return null;
    }

    const allLeads = [...firstPage.leads];

    for (let page = 2; page <= firstPage.totalPages; page += 1) {
      const result = await getLeads({ ...filters, page, limit });

      if (!result) {
        return null;
      }

      allLeads.push(...result.leads);
    }

    return allLeads;
  }, [getLeads]);

  const getLeadById = async (
    leadId: string
  ): Promise<Lead | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.get<
          ApiResponse<Lead>
        >(`/leads/${leadId}`);

        return response.data.data;
      },
      "Failed to fetch lead."
    );
  };

  const createLead = async (
    payload: CreateLeadPayload
  ): Promise<Lead | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.post<
          ApiResponse<Lead>
        >("/leads", payload);

        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to create lead.");
        }

        return response.data.data;
      },
      "Failed to create lead.",
      "Lead created successfully."
    );
  };

  const updateLead = async (
    leadId: string,
    payload: UpdateLeadPayload
  ): Promise<Lead | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.put<
          ApiResponse<Lead>
        >(`/leads/${leadId}`, payload);

        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to update lead.");
        }

        return response.data.data;
      },
      "Failed to update lead.",
      "Lead updated successfully."
    );
  };

  const deleteLead = async (
    leadId: string
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.delete<ApiResult>(
          `/leads/${leadId}`
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to delete lead.");
        }

        return true;
      },
      "Failed to delete lead.",
      "Lead deleted successfully."
    );

    return result === true;
  };

  const getTags = useCallback(async (): Promise<LeadTag[] | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.get<
          ApiResponse<LeadTag[]>
        >("/leads/tags");

        if (
          !response.data.success ||
          !Array.isArray(response.data.data)
        ) {
          throw new Error(response.data.message || "Failed to fetch tags.");
        }

        return response.data.data;
      },
      "Failed to fetch tags."
    );
  }, [execute]);

  const createTag = async (
    name: string
  ): Promise<LeadTag | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.post<
          ApiResponse<LeadTag>
        >("/leads/tags", { name });

        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to create tag.");
        }

        return response.data.data;
      },
      "Failed to create tag.",
      "Tag created successfully."
    );
  };

  const updateTag = async (
    tagId: string,
    name: string
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.put<ApiResult>(
          `/leads/tags/${encodeURIComponent(tagId)}`,
          { name }
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to update tag.");
        }

        return true;
      },
      "Failed to update tag.",
      "Tag updated successfully."
    );

    return result === true;
  };

  const deleteTag = async (
    tagId: string
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.delete<ApiResult>(
          `/leads/tags/${tagId}`
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to delete tag.");
        }

        return true;
      },
      "Failed to delete tag.",
      "Tag deleted successfully."
    );

    return result === true;
  };

  const addNote = async (
    leadId: string,
    message: string
  ): Promise<LeadNote | null> => {
    return execute(
      async () => {
        const response = await AxiosClient.post<
          ApiResponse<LeadNote>
        >(`/leads/${leadId}/notes`, { message });

        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to add note.");
        }

        return response.data.data;
      },
      "Failed to add note.",
      "Note added successfully."
    );
  };

  const updateNote = async (
    leadId: string,
    noteId: string,
    message: string
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.put<ApiResult>(
          `/leads/${leadId}/notes/${noteId}`,
          {
            message,
          }
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to update note.");
        }

        return true;
      },
      "Failed to update note.",
      "Note updated successfully."
    );

    return result === true;
  };

  const deleteNote = async (
    leadId: string,
    noteId: string
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.delete<ApiResult>(
          `/leads/${leadId}/notes/${noteId}`
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to delete note.");
        }

        return true;
      },
      "Failed to delete note.",
      "Note deleted successfully."
    );

    return result === true;
  };

  const getAgents = useCallback(async (): Promise<
    LeadAgent[] | null
  > => {
    return execute(
      async () => {
        const response = await AxiosClient.get<
          ApiResponse<LeadAgent[]>
        >("/leads/assignment/agents");

        if (
          !response.data.success ||
          !Array.isArray(response.data.data)
        ) {
          throw new Error(response.data.message || "Failed to fetch agents.");
        }

        return response.data.data;
      },
      "Failed to fetch support agents."
    );
  }, [execute]);

  const assignLead = async (
    payload: AssignmentPayload
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.patch<ApiResult>(
          "/leads/assignment/assign",
          payload
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to assign lead.");
        }

        return true;
      },
      "Failed to assign lead.",
      "Lead assigned successfully."
    );

    return result === true;
  };

  const reassignLead = async (
    payload: AssignmentPayload
  ): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.patch<ApiResult>(
          "/leads/assignment/reassign",
          payload
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to reassign lead.");
        }

        return true;
      },
      "Failed to reassign lead.",
      "Lead reassigned successfully."
    );

    return result === true;
  };

  const exportLeadsToExcel = async (): Promise<boolean> => {
    const result = await execute(
      async () => {
        const response = await AxiosClient.post<Blob>(
          "/leads/export/excel",
          {},
          {
            responseType: "blob",
          }
        );

        const file = new Blob([response.data], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const url = window.URL.createObjectURL(file);
        const link = document.createElement("a");

        link.href = url;
        link.download = `leads-${new Date()
          .toISOString()
          .slice(0, 10)}.xlsx`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 1000);

        return true;
      },
      "Failed to export leads.",
      "Leads exported successfully."
    );

    return result === true;
  };

  return (
    <LeadContext.Provider
      value={{
        isLoading,
        error,
        success,
        clearMessages,
        getLeads,
        getAllLeads,
        getLeadById,
        createLead,
        updateLead,
        deleteLead,
        getTags,
        createTag,
        updateTag,
        deleteTag,
        addNote,
        updateNote,
        deleteNote,
        getAgents,
        assignLead,
        reassignLead,
        exportLeadsToExcel,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
}

export function useLeads(): LeadContextType {
  const context = useContext(LeadContext);

  if (!context) {
    throw new Error(
      "useLeads must be used within a LeadProvider."
    );
  }

  return context;
}
import api from "../api/axios";

// Audit log record returned by the backend
export interface AuditLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number | null;
  details: Record<string, unknown> | null;
  created_at: string;
  user_id: number | null;
  user_name: string | null;
  user_email: string | null;
}

// Filters available for audit logs
export interface AuditLogFilters {
  action?: string;
  entityType?: string;
  startDate?: string;
  endDate?: string;
}

// Pagination options
export interface AuditLogPagination {
  page: number;
  limit: number;
}

// Paginated audit log response
export interface AuditLogResponse {
  status: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  count: number;
  auditLogs: AuditLog[];
}

// Fetch audit logs with filters and pagination
export const getAuditLogs = async (
  pagination: AuditLogPagination,
  filters: AuditLogFilters,
): Promise<AuditLogResponse> => {
  const response = await api.get("/audit-logs", {
    params: {
      ...pagination,
      action: filters.action || undefined,
      entityType: filters.entityType || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    },
  });

  return response.data;
};

// Fetch one audit log by ID
export const getAuditLogById = async (
  id: number,
): Promise<AuditLog> => {
  const response = await api.get(`/audit-logs/${id}`);

  return response.data.auditLog;
};


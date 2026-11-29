import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  ClipboardList,
  Eye,
  X,
  CalendarDays,
  User,
  FileText,
} from "lucide-react";

import {
  getAuditLogs,
  getAuditLogById,
  type AuditLog,
} from "../services/auditLogService";

function AuditLogs() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filter states
  const [actionFilter, setActionFilter] = useState("");
  const [entityTypeFilter, setEntityTypeFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Audit log details modal states
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Fetch audit logs with filters and pagination
  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getAuditLogs(
        { page, limit: 10 },
        {
          action: actionFilter,
          entityType: entityTypeFilter,
          startDate,
          endDate,
        },
      );

      setAuditLogs(response.auditLogs);
      setTotalPages(response.totalPages);
      setTotal(response.total);
    } catch (err) {
      console.error("Audit logs API error:", err);
      setError("Unable to load audit logs. Please try again.");
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, entityTypeFilter, startDate, endDate]);

  // Reload logs when the page or filters change
useEffect(() => {
  void Promise.resolve().then(() => {
    fetchAuditLogs();
  });
}, [fetchAuditLogs]);

  // Format dates for display
  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Open a log's detail modal
  const handleViewDetails = async (id: number) => {
    try {
      setIsDetailsOpen(true);
      setDetailsLoading(true);
      setDetailsError(null);
      setSelectedLog(null);

      const log = await getAuditLogById(id);
      setSelectedLog(log);
    } catch (err) {
      console.error("Audit log details error:", err);
      setDetailsError("Unable to load audit log details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  // Reset all filters
  const clearFilters = () => {
    setActionFilter("");
    setEntityTypeFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  return (
    <div>
      {/* Page header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Audit Logs
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track important activities across your business.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAuditLogs}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {/* Filter section */}
      <section className="mb-6 rounded-xl border border-slate-200/70 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="font-bold text-slate-900">
            Filter Activity
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Narrow down audit logs using activity and date filters.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="action-filter"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Action
            </label>
            <input
              id="action-filter"
              type="text"
              value={actionFilter}
              onChange={(event) => {
                setActionFilter(event.target.value);
                setPage(1);
              }}
              placeholder="e.g. CREATE"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="entity-filter"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Entity Type
            </label>
            <input
              id="entity-filter"
              type="text"
              value={entityTypeFilter}
              onChange={(event) => {
                setEntityTypeFilter(event.target.value);
                setPage(1);
              }}
              placeholder="e.g. product"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="start-date"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Start Date
            </label>
            <input
              id="start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => {
                setStartDate(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="end-date"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              End Date
            </label>
            <input
              id="end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => {
                setEndDate(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Clear Filters
          </button>
        </div>
      </section>

      {/* Audit logs table */}
      <section className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList size={20} className="text-blue-600" />
              <h3 className="font-bold text-slate-900">
                Activity History
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Recent actions performed by users
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {total} Records
          </span>
        </div>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-blue-600">
            <RefreshCw size={18} className="animate-spin" />
            Loading audit logs...
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <ClipboardList
              size={36}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="text-sm font-semibold text-slate-700">
              No audit logs found.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try changing or clearing your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Date & Time
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    User
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Action
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Entity
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Entity ID
                  </th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Details
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                      {formatDate(log.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {log.user_name || "Unknown User"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {log.user_email || "No email"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {log.action}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {log.entity_type}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {log.entity_id ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewDetails(log.id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-5">
            <p className="text-sm text-slate-500">
              Showing{" "}
              {auditLogs.length > 0 ? (page - 1) * 10 + 1 : 0}
              {" "}to{" "}
              {(page - 1) * 10 + auditLogs.length}
              {" "}of {total} records
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                disabled={page <= 1}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="px-3 text-sm font-medium text-slate-600">
                Page {page} of {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1),
                  )
                }
                disabled={page >= totalPages || totalPages === 0}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Audit log details modal */}
      {isDetailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => setIsDetailsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3
                  id="audit-details-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Audit Log Details
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Detailed information about this activity
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-blue-600">
                <RefreshCw size={18} className="animate-spin" />
                Loading details...
              </div>
            ) : detailsError ? (
              <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {detailsError}
              </div>
            ) : selectedLog ? (
              <div className="space-y-6 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="mb-2 flex items-center gap-2 text-slate-400">
                      <User size={16} />
                      <span className="text-xs font-semibold uppercase">
                        User
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      {selectedLog.user_name || "Unknown User"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedLog.user_email || "No email"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="mb-2 flex items-center gap-2 text-slate-400">
                      <CalendarDays size={16} />
                      <span className="text-xs font-semibold uppercase">
                        Date & Time
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      {formatDate(selectedLog.created_at)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                      Action
                    </p>
                    <p className="text-sm font-semibold text-blue-700">
                      {selectedLog.action}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                      Entity
                    </p>
                    <p className="text-sm font-semibold text-slate-800">
                      {selectedLog.entity_type}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      ID: {selectedLog.entity_id ?? "—"}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <FileText size={17} className="text-blue-600" />
                    <h4 className="text-sm font-bold text-slate-800">
                      Additional Details
                    </h4>
                  </div>

                  {selectedLog.details &&
                  Object.keys(selectedLog.details).length > 0 ? (
                    <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100">
                      {JSON.stringify(selectedLog.details, null, 2)}
                    </pre>
                  ) : (
                    <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      No additional details available.
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end border-t border-slate-100 p-5">
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditLogs;


import type { WorkspaceContainerProps } from "@/container/workspace-container/types";

export default function AuditLogsContainer(_: WorkspaceContainerProps) {
  return (
    <section className="workspace-page" aria-label="Audit logs">
      <div className="page-toolbar">
        <p className="page-description">
          Review recorded user activity across the system.
        </p>
      </div>

      <div className="filter-panel">
        <div className="filter-control">
          <label htmlFor="audit-user">Search user</label>
          <input id="audit-user" placeholder="Name or email" type="search" />
        </div>
        <div className="filter-control">
          <label htmlFor="audit-action">Activity type</label>
          <select defaultValue="all" id="audit-action">
            <option value="all">All supported activity</option>
          </select>
        </div>
        <div className="filter-control">
          <label htmlFor="audit-date">From date</label>
          <input id="audit-date" type="date" />
        </div>
        <div className="filter-control">
          <label htmlFor="audit-date-to">To date</label>
          <input id="audit-date-to" type="date" />
        </div>
      </div>

      <div className="table-panel">
        <div className="table-scroll">
          <table className="workspace-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Action</th>
                <th>Module</th>
                <th>Description</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="table-empty" colSpan={5}>
                  No audit records are available. Activity fields will follow
                  the events returned by the audit service.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>0 records shown</span>
          <span>Only events supported by the audit service will appear</span>
        </div>
      </div>
    </section>
  );
}

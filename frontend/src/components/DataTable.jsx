export default function DataTable({
  columns,
  rows,
  rowKey = (row) => row._id || row.id,
  renderRow,
  loading = false,
  error = '',
  onRetry,
  emptyTitle = 'No records found',
  emptyMessage = 'There are currently no items to display.',
}) {
  if (loading) {
    return (
      <div className="state-box">
        <div className="spinner" aria-hidden="true" />
        <p>Loading records...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box">
        <div className="alert alert-error" role="alert">
          {error}
        </div>
        {onRetry && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onRetry}
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="state-box">
        <p className="state-title">{emptyTitle}</p>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>{renderRow(row)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

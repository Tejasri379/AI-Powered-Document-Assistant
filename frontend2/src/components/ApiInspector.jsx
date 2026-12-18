import { Activity, Trash2 } from 'lucide-react';

export function ApiInspector({ logs, onClearLogs }) {
  return (
    <div className="inspector-scroll">
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <strong style={{ fontSize: 15 }}>Backend API Inspector</strong>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
            Live HTTP status, latency, and raw JSON responses from your localhost backend.
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={onClearLogs} disabled={!logs.length}>
          <Trash2 size={13} />
          Clear Logs
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">
          <Activity size={28} color="#818cf8" />
          <h2>No API calls recorded yet</h2>
          <p>Ping health, upload a document, send a chat message, or generate insights to see raw payloads.</p>
        </div>
      ) : (
        logs.map((log) => (
          <div key={log.id} className="log-item">
            <div className="log-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge info">{log.method}</span>
                <code style={{ fontSize: 13 }}>{log.path}</code>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`badge ${log.ok ? 'ok' : 'err'}`}>
                  {log.status === 0 ? 'NETWORK ERR' : `HTTP ${log.status}`}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{log.durationMs} ms</span>
                <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{log.timestamp}</span>
              </div>
            </div>
            <pre className="log-json">{JSON.stringify(log.response, null, 2)}</pre>
          </div>
        ))
      )}
    </div>
  );
}

import { useRef, useState } from 'react';
import {
  Check,
  FileText,
  PanelRightClose,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';

export function DocumentRightPanel({
  activeChat,
  backendDocId,
  savedDocs,
  uploadIncognito,
  onToggleUploadIncognito,
  onUploadFile,
  onSelectSavedDoc,
  onRemoveSavedDoc,
  onSyncBackendDoc,
  onClearActiveDoc,
  isUploading,
  isClearing,
  isSyncingDoc,
  isOpen,
  onClose,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const chatDoc = activeChat?.document || null;
  const isLiveOnBackend = Boolean(chatDoc && backendDocId && chatDoc.documentId === backendDocId);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file) onUploadFile(file);
  };

  return (
    <aside className={`right-sidebar ${isOpen ? 'open' : 'collapsed'}`}>
      <div className="sidebar-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
          <FileText size={15} />
          <strong style={{ fontSize: 13.5, fontWeight: 550 }}>Document</strong>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          title="Collapse document panel"
        >
          <PanelRightClose size={16} />
        </button>
      </div>

      <div className="right-scroll">
        <div className="panel-card">
          <div className="card-title">
            <span>Active in chat</span>
            {chatDoc && (
              <span className={`badge ${isLiveOnBackend ? 'ok' : 'warn'}`}>
                {isLiveOnBackend ? 'Synced' : 'Needs Sync'}
              </span>
            )}
          </div>

          {!chatDoc ? (
            <p className="muted-copy">
              No document attached to this chat. Upload a file or choose one below.
            </p>
          ) : (
            <>
              <div className="active-doc-header">
                <div className="doc-icon-badge">
                  <FileText size={15} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="doc-name">{chatDoc.fileName}</div>
                  <div className="doc-id">{chatDoc.documentId}</div>
                </div>
              </div>

              <div className="meta-grid">
                <div className="meta-item">
                  <span>Type</span>
                  <strong>{(chatDoc.fileType || '').toUpperCase() || '—'}</strong>
                </div>
                <div className="meta-item">
                  <span>Words</span>
                  <strong>{chatDoc.wordCount ?? '—'}</strong>
                </div>
                <div className="meta-item">
                  <span>Chars</span>
                  <strong>{chatDoc.charCount ?? '—'}</strong>
                </div>
                <div className="meta-item">
                  <span>{chatDoc.pageCount != null ? 'Pages' : 'Turns'}</span>
                  <strong>
                    {chatDoc.pageCount != null ? chatDoc.pageCount : chatDoc.historyLength ?? 0}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                <span className="badge info">
                  {chatDoc.incognito ? 'Incognito' : 'Memory Active'}
                </span>
                {chatDoc.truncated && <span className="badge err">Truncated</span>}
              </div>

              {chatDoc.textPreview && (
                <div className="preview-box" title="Extracted text preview">
                  {chatDoc.textPreview}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {!isLiveOnBackend && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onSyncBackendDoc(chatDoc)}
                    disabled={isSyncingDoc}
                  >
                    <RefreshCw size={12} />
                    {isSyncingDoc ? 'Syncing...' : 'Sync'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ flex: isLiveOnBackend ? 1 : undefined }}
                  onClick={onClearActiveDoc}
                  disabled={isClearing}
                >
                  <Trash2 size={12} />
                  {isClearing ? 'Clearing...' : 'Detach'}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="panel-card">
          <div className="card-title">
            <span>Upload file</span>
            <span className="badge info">PDF · TXT</span>
          </div>

          <div
            className={`dropzone ${isDragging ? 'dragging' : ''}`}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!isUploading) handleFiles(e.dataTransfer.files);
            }}
          >
            <Upload size={18} color="#a1a1aa" />
            <p>{isUploading ? 'Uploading...' : 'Drop PDF or TXT'}</p>
            <span>Max 10 MB</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              style={{ display: 'none' }}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          <label className="toggle-row" style={{ cursor: 'pointer' }}>
            <span className="toggle-label">
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Shield size={13} color="#a1a1aa" />
                Incognito upload
              </span>
              <small>Skip server turn history</small>
            </span>
            <input
              type="checkbox"
              checked={uploadIncognito}
              onChange={(e) => onToggleUploadIncognito(e.target.checked)}
            />
          </label>
        </div>

        <div className="panel-card">
          <div className="card-title">
            <span>Select document</span>
            <span className="badge info">{savedDocs.length}</span>
          </div>

          {savedDocs.length === 0 ? (
            <p className="muted-copy">Uploaded files appear here for quick switching.</p>
          ) : (
            <div className="saved-doc-list">
              {savedDocs.map((doc) => {
                const isSelected =
                  chatDoc?.cacheKey === doc.cacheKey || chatDoc?.documentId === doc.documentId;
                return (
                  <div
                    key={doc.cacheKey}
                    className={`saved-doc-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => !isSyncingDoc && onSelectSavedDoc(doc)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !isSyncingDoc) {
                        onSelectSavedDoc(doc);
                      }
                    }}
                  >
                    <FileText size={14} color={isSelected ? '#ececf1' : '#71717a'} />
                    <div className="saved-doc-info">
                      <div className="saved-doc-name">{doc.fileName}</div>
                      <div className="saved-doc-meta">
                        {(doc.fileType || '').toUpperCase()} · {doc.wordCount} words
                      </div>
                    </div>
                    {isSelected ? (
                      <Check size={14} color="#22c55e" />
                    ) : (
                      <button
                        type="button"
                        className="mini-action danger"
                        title="Remove saved file"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSavedDoc(doc.cacheKey);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

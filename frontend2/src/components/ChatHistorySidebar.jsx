import { useState } from 'react';
import {
  Activity,
  Check,
  FolderOpen,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Search,
  Shield,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';

export function ChatHistorySidebar({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  onTogglePinChat,
  onOpenDocuments,
  onOpenInspector,
  logsCount,
  health,
  isOpen,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filteredChats = chats.filter((chat) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      chat.title.toLowerCase().includes(q) ||
      (chat.document?.fileName || '').toLowerCase().includes(q)
    );
  });

  const pinnedChats = filteredChats.filter((c) => c.pinned);
  const regularChats = filteredChats.filter((c) => !c.pinned);

  const startEditing = (e, chat) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setDraftTitle(chat.title);
  };

  const commitEdit = (e, chatId) => {
    e?.stopPropagation();
    if (draftTitle.trim()) {
      onRenameChat(chatId, draftTitle.trim());
    }
    setEditingId(null);
  };

  const renderChatRow = (chat) => {
    const isActive = chat.id === activeChatId;
    const isEditing = editingId === chat.id;

    return (
      <div
        key={chat.id}
        role="button"
        tabIndex={0}
        className={`chat-item ${isActive ? 'active' : ''}`}
        onClick={() => onSelectChat(chat.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onSelectChat(chat.id);
        }}
      >
        <div className="chat-item-body">
          {isEditing ? (
            <div className="chat-rename-row" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit(e, chat.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
              />
              <button
                type="button"
                className="mini-action"
                onClick={(e) => commitEdit(e, chat.id)}
              >
                <Check size={12} />
              </button>
            </div>
          ) : (
            <>
              <div className="chat-item-title">
                {chat.incognito ? 'Incognito · ' : ''}
                {chat.title}
              </div>
              {chat.document?.fileName && (
                <div className="chat-item-sub">{chat.document.fileName}</div>
              )}
            </>
          )}
        </div>

        {!isEditing && (
          <div className="chat-item-actions">
            <button
              type="button"
              className="mini-action"
              title={chat.pinned ? 'Unpin chat' : 'Pin chat'}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePinChat(chat.id);
              }}
            >
              {chat.pinned ? <PinOff size={12} /> : <Pin size={12} />}
            </button>
            <button
              type="button"
              className="mini-action"
              title="Rename chat"
              onClick={(e) => startEditing(e, chat)}
            >
              <Pencil size={12} />
            </button>
            <button
              type="button"
              className="mini-action danger"
              title="Delete chat"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteChat(chat.id);
              }}
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className={`left-sidebar ${isOpen ? 'open' : 'collapsed'}`}>
      <div className="sidebar-top">
        <div className="brand-row">
          <div className="brand-mark">
            <span style={{ fontSize: 13, fontWeight: 700 }}>D</span>
          </div>
          <div className="brand-text">
            <strong>DocuMind</strong>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          title="Collapse sidebar"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      <div className="sidebar-nav-group">
        <button type="button" className="nav-action-btn highlight" onClick={() => onNewChat(false)}>
          <SquarePen size={15} />
          <span>New chat</span>
        </button>
        <button type="button" className="nav-action-btn subtle" onClick={() => onNewChat(true)}>
          <Shield size={15} />
          <span>Incognito chat</span>
        </button>
        <button type="button" className="nav-action-btn subtle" onClick={onOpenDocuments}>
          <FolderOpen size={15} />
          <span>Documents</span>
        </button>
      </div>

      <div className="search-wrap">
        <Search size={13} className="search-icon" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search chats..."
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label="Clear search"
          >
            <X size={12} />
          </button>
        )}
      </div>

      <div className="chat-list">
        {pinnedChats.length > 0 && (
          <>
            <div className="history-section-label">
              <span>Pinned</span>
            </div>
            {pinnedChats.map(renderChatRow)}
          </>
        )}

        <div className="history-section-label">
          <span>Chats</span>
          <span>{regularChats.length}</span>
        </div>

        {regularChats.length === 0 && pinnedChats.length === 0 ? (
          <div className="history-empty">
            {search ? 'No matching chats.' : 'No chats yet.'}
          </div>
        ) : (
          regularChats.map(renderChatRow)
        )}
      </div>

      <div className="left-sidebar-footer">
        <button type="button" className="footer-pill-btn" onClick={onOpenInspector}>
          <Activity size={14} />
          <span>API Logs</span>
          <span className="count-pill">{logsCount}</span>
        </button>
        <div className="footer-model-info">
          <span className={`dot-inline ${health ? 'on' : 'off'}`} />
          <span>{health ? `${health.provider} · ${health.model}` : 'Offline'}</span>
        </div>
      </div>
    </aside>
  );
}

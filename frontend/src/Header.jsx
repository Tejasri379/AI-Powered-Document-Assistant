
function Header() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">D</div>
        <div>
          <h2>DocuMind</h2>
          <p>AI Document Assistant</p>
        </div>
      </div>

      <button className="new-chat-button"
        onClick={() => window.location.reload()}>
        ＋ New chat
      </button>

      <nav className="sidebar-nav">
        <p className="nav-label">WORKSPACE</p>
        <a href="#upload">⌕ Search documents</a>
        <a href="#upload">▤ Document library</a>
        <a href="#insights">✧ AI insights</a>
        <a href="#chat">▤ Chat history</a>
        <a className="new-chat-button" href="#chat">
                    ＋ New chat
          </a>

        <p className="nav-label">AI TOOLS</p>
        <a href="#insights">✧ Summarize document</a>
        <a href="#chat">◇ Ask AI</a>
        <a href="#chat">⌁ Generate questions</a>
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-avatar">D</div>
        <div>
          <strong>DocuMind User</strong>
          <p>AI Workspace</p>
        </div>
      </div>
    </aside>
  );
}

export default Header;

import {
  CalendarClock,
  CheckSquare,
  FileSearch,
  Pause,
  Play,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HighlightedSpeechView } from './HighlightedSpeechView';

function InsightListCard({ title, icon: Icon, items }) {
  return (
    <div className="panel-card">
      <div className="card-title">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon size={14} color="#818cf8" />
          {title}
        </span>
        <span className="badge info">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="muted-copy">None mentioned in this document.</p>
      ) : (
        <ul className="insight-list">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function InsightsPanel({
  activeDoc,
  insights,
  isLoading,
  onGenerate,
  speech,
}) {
  const speechId = activeDoc ? `insights-${activeDoc.documentId}` : 'insights-speech';
  const isSpeaking = speech.speakingId === speechId;
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <div className="insights-scroll">
      <div className="messages-inner" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          className="panel-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <strong style={{ fontSize: 15 }}>Structured Document Insights</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Extracts summary, key points, roles, action items, and deadlines via{' '}
              <code>POST /api/documents/insights</code>.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {insights?.speechText && ttsSupported && (
              <>
                <button
                  type="button"
                  className={`btn ${isSpeaking ? 'btn-primary' : ''}`}
                  onClick={() =>
                    isSpeaking
                      ? speech.stop()
                      : speech.speak(speechId, insights.speechText)
                  }
                >
                  {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  {isSpeaking ? 'Stop Audio' : 'Read Aloud'}
                </button>
                {isSpeaking && (
                  <button type="button" className="btn" onClick={speech.togglePause}>
                    {speech.isPaused ? <Play size={14} /> : <Pause size={14} />}
                    {speech.isPaused ? 'Resume' : 'Pause'}
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className="btn btn-primary"
              disabled={!activeDoc || isLoading}
              onClick={onGenerate}
            >
              <Sparkles size={14} />
              {isLoading ? 'Extracting...' : insights ? 'Regenerate' : 'Generate Insights'}
            </button>
          </div>
        </div>

        {!activeDoc ? (
          <div className="hero-empty">
            <div className="hero-orb">
              <FileSearch size={24} />
            </div>
            <h2>No active document</h2>
            <p>Attach a PDF or TXT document in the right panel to extract structured insights.</p>
          </div>
        ) : !insights ? (
          <div className="hero-empty">
            <div className="hero-orb">
              <Sparkles size={24} />
            </div>
            <h2>Extract Insights for "{activeDoc.fileName}"</h2>
            <p>Click "Generate Insights" above to analyze this document.</p>
          </div>
        ) : (
          <>
            {isSpeaking && insights.speechText && (
              <div className="panel-card speaking-active">
                <div className="card-title">
                  <span>Live Read-Aloud Highlighter</span>
                  <span className="badge ok">Speaking</span>
                </div>
                <HighlightedSpeechView
                  text={insights.speechText}
                  activeCharIndex={speech.activeCharIndex}
                />
              </div>
            )}

            <div className="panel-card">
              <div className="card-title">
                <span>Summary</span>
              </div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65 }}>
                {insights.summary || 'No summary returned.'}
              </p>
            </div>

            <div className="insights-grid">
              <InsightListCard title="Key Points" icon={Sparkles} items={insights.keyPoints || []} />
              <InsightListCard
                title="Roles & Responsibilities"
                icon={Users}
                items={insights.rolesAndResponsibilities || []}
              />
              <InsightListCard
                title="Action Items"
                icon={CheckSquare}
                items={insights.actionItems || []}
              />
              <InsightListCard
                title="Deadlines"
                icon={CalendarClock}
                items={insights.deadlines || []}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Tokenizes plain speechText into words and sentences with character offsets
 * so Web Speech API boundary events (charIndex) map accurately to highlighted tokens.
 */
export function tokenizeSpeechText(text = '') {
  const tokens = [];
  const regex = /(\S+|\s+)/g;
  let match;
  let sentenceIndex = 0;

  while ((match = regex.exec(text)) !== null) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    const isSpace = /^\s+$/.test(value);

    tokens.push({
      id: tokens.length,
      value,
      start,
      end,
      isSpace,
      sentenceIndex,
    });

    if (!isSpace && /[.!?।]$/.test(value)) {
      sentenceIndex += 1;
    }
  }

  return tokens;
}

export function findTokenIndexByChar(tokens, charIndex) {
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (!t.isSpace && charIndex >= t.start && charIndex < t.end) {
      return i;
    }
    if (!t.isSpace && t.start > charIndex) {
      return i;
    }
  }
  return tokens.length - 1;
}

export function HighlightedSpeechView({ text, activeCharIndex }) {
  const tokens = tokenizeSpeechText(text);
  const activeTokenIdx =
    activeCharIndex >= 0 ? findTokenIndexByChar(tokens, activeCharIndex) : -1;
  const activeSentenceIdx =
    activeTokenIdx >= 0 ? tokens[activeTokenIdx]?.sentenceIndex ?? -1 : -1;

  return (
    <div className="speech-reader" aria-live="polite">
      {tokens.map((token) => {
        if (token.isSpace) {
          return <span key={token.id}>{token.value}</span>;
        }
        const isCurrentWord = token.id === activeTokenIdx;
        const isCurrentSentence =
          activeSentenceIdx >= 0 && token.sentenceIndex === activeSentenceIdx;
        const isSpoken = activeTokenIdx >= 0 && token.id < activeTokenIdx;

        let className = 'speech-word';
        if (isCurrentWord) className += ' current-word';
        else if (isCurrentSentence) className += ' current-sentence';
        else if (isSpoken) className += ' spoken-word';

        return (
          <span key={token.id} className={className}>
            {token.value}
          </span>
        );
      })}
    </div>
  );
}

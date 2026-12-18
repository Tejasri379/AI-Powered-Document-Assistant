import { useCallback, useEffect, useRef, useState } from 'react';
import { tokenizeSpeechText } from '../components/HighlightedSpeechView';

export function useSpeechHighlighter() {
  const [speakingId, setSpeakingId] = useState(null);
  const [activeCharIndex, setActiveCharIndex] = useState(-1);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(1);

  const fallbackTimerRef = useRef(null);
  const boundarySeenRef = useRef(false);
  const currentTextRef = useRef('');
  const currentIdRef = useRef(null);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clearFallbackTimer();
    boundarySeenRef.current = false;
    currentTextRef.current = '';
    currentIdRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setActiveCharIndex(-1);
    setIsPaused(false);
  }, [clearFallbackTimer]);

  const startFallbackEstimator = useCallback(
    (text, playbackRate, startOffset = 0) => {
      clearFallbackTimer();
      const tokens = tokenizeSpeechText(text).filter(
        (t) => !t.isSpace && t.start >= startOffset
      );
      if (!tokens.length) return;

      let idx = 0;
      const msPerWord = Math.max(120, Math.round(370 / (playbackRate || 1)));
      setActiveCharIndex(tokens[0].start);

      fallbackTimerRef.current = setInterval(() => {
        if (boundarySeenRef.current) {
          clearFallbackTimer();
          return;
        }
        if (typeof window !== 'undefined' && window.speechSynthesis?.paused) {
          return;
        }
        idx += 1;
        if (idx >= tokens.length) {
          clearFallbackTimer();
          return;
        }
        setActiveCharIndex(tokens[idx].start);
      }, msPerWord);
    },
    [clearFallbackTimer]
  );

  const speak = useCallback(
    (id, text, customRate = rate, startOffset = 0) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
        return;
      }

      clearFallbackTimer();
      window.speechSynthesis.cancel();
      boundarySeenRef.current = false;

      const sliceText = startOffset > 0 ? text.slice(startOffset) : text;
      currentTextRef.current = text;
      currentIdRef.current = id;

      const utterance = new SpeechSynthesisUtterance(sliceText);
      utterance.rate = customRate;

      let fallbackDelayId = null;

      utterance.onstart = () => {
        setSpeakingId(id);
        setIsPaused(false);
        setActiveCharIndex(startOffset);

        fallbackDelayId = setTimeout(() => {
          if (!boundarySeenRef.current && currentIdRef.current === id) {
            startFallbackEstimator(text, customRate, startOffset);
          }
        }, 450);
      };

      utterance.onboundary = (event) => {
        if (typeof event.charIndex === 'number') {
          boundarySeenRef.current = true;
          clearFallbackTimer();
          setActiveCharIndex(startOffset + event.charIndex);
        }
      };

      utterance.onend = () => {
        if (fallbackDelayId) clearTimeout(fallbackDelayId);
        clearFallbackTimer();
        if (currentIdRef.current === id) {
          setSpeakingId(null);
          setActiveCharIndex(-1);
          setIsPaused(false);
          currentIdRef.current = null;
        }
      };

      utterance.onerror = () => {
        if (fallbackDelayId) clearTimeout(fallbackDelayId);
        clearFallbackTimer();
        if (currentIdRef.current === id) {
          setSpeakingId(null);
          setActiveCharIndex(-1);
          setIsPaused(false);
          currentIdRef.current = null;
        }
      };

      setSpeakingId(id);
      setIsPaused(false);
      setActiveCharIndex(startOffset);
      window.speechSynthesis.speak(utterance);
    },
    [clearFallbackTimer, rate, startFallbackEstimator]
  );

  const togglePause = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !speakingId) {
      return;
    }
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [speakingId]);

  const changeRate = useCallback(
    (nextRate) => {
      setRate(nextRate);
      if (speakingId && currentTextRef.current) {
        const resumeFrom = Math.max(0, activeCharIndex);
        speak(speakingId, currentTextRef.current, nextRate, resumeFrom);
      }
    },
    [activeCharIndex, speak, speakingId]
  );

  useEffect(() => stop, [stop]);

  return {
    speakingId,
    activeCharIndex,
    isPaused,
    rate,
    speak,
    stop,
    togglePause,
    changeRate,
  };
}

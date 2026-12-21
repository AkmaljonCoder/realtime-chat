import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { musicUrl } from '../utils/constants.js';
import { useChat } from './ChatContext.jsx';

const MusicContext = createContext(null);

// "Previous" restarts the current track if it has played longer than this.
const RESTART_THRESHOLD_S = 3;

/**
 * Owns the one audio element of the app, the play queue (the server's track list)
 * and whether the music library is open. Music is personal: each user listens on
 * their own, nothing is shared through the chat.
 *
 * status: 'idle' (nothing chosen) | 'loading' | 'playing' | 'paused' | 'error'
 *
 * The playback position is not in this context, because it changes several times
 * a second; components that show it use useMusicProgress().
 */
export function MusicProvider({ children }) {
  const { musicTracks: tracks } = useChat();
  const audioRef = useRef(null);
  if (!audioRef.current && typeof Audio !== 'undefined') {
    audioRef.current = new Audio();
    audioRef.current.preload = 'metadata';
  }
  const audio = audioRef.current;

  const [currentId, setCurrentId] = useState(null);
  const [status, setStatus] = useState('idle');
  const [libraryOpen, setLibraryOpen] = useState(false);

  const currentIndex = tracks.findIndex((track) => track.id === currentId);
  const currentTrack = currentIndex >= 0 ? tracks[currentIndex] : null;

  // Event listeners and media-key handlers read the latest values from here.
  const latest = useRef({});
  latest.current = { tracks, currentIndex };
  // True between play() and the track actually starting; the "pause" event that a
  // track change fires on the way must not show the player as paused.
  const startingRef = useRef(false);
  // Id of the track whose file is loaded in the audio element.
  const loadedIdRef = useRef(null);

  const playTrack = useCallback(
    (id) => {
      const track = latest.current.tracks.find((item) => item.id === id);
      if (!track || !audio) return;
      // Load the file for a new track, or again after a failed load so play retries.
      if (loadedIdRef.current !== id || audio.error) {
        loadedIdRef.current = id;
        audio.src = musicUrl(track.path);
        setCurrentId(id);
      }
      setStatus('loading');
      startingRef.current = true;
      audio.play().catch((error) => {
        // AbortError: a newer play()/src change replaced this one, nothing to do.
        if (error?.name === 'AbortError') return;
        startingRef.current = false;
        // NotAllowedError: the browser blocked playback until the user interacts.
        setStatus(error?.name === 'NotAllowedError' ? 'paused' : 'error');
      });
    },
    [audio],
  );

  const pause = useCallback(() => audio?.pause(), [audio]);

  const togglePlay = useCallback(() => {
    const { tracks: list, currentIndex: index } = latest.current;
    if (index < 0) {
      if (list.length > 0) playTrack(list[0].id);
      return;
    }
    if (audio.paused) playTrack(list[index].id);
    else audio.pause();
  }, [audio, playTrack]);

  /** Plays the track `step` places away in the list, wrapping around at the ends. */
  const skip = useCallback(
    (step) => {
      const { tracks: list, currentIndex: index } = latest.current;
      if (list.length === 0) return;
      const nextIndex = index < 0 ? 0 : (index + step + list.length) % list.length;
      playTrack(list[nextIndex].id);
    },
    [playTrack],
  );

  const next = useCallback(() => skip(1), [skip]);

  const previous = useCallback(() => {
    if (audio && audio.currentTime > RESTART_THRESHOLD_S) {
      audio.currentTime = 0;
      return;
    }
    skip(-1);
  }, [audio, skip]);

  const seek = useCallback(
    (seconds) => {
      if (!audio || !Number.isFinite(audio.duration)) return;
      audio.currentTime = Math.min(Math.max(seconds, 0), audio.duration);
    },
    [audio],
  );

  /** Stops the music and hides the player bar. */
  const stop = useCallback(() => {
    if (!audio) return;
    startingRef.current = false;
    loadedIdRef.current = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    setCurrentId(null);
    setStatus('idle');
  }, [audio]);

  // Mirror the audio element's state.
  useEffect(() => {
    if (!audio) return undefined;
    const handlers = {
      playing: () => {
        startingRef.current = false;
        setStatus('playing');
      },
      waiting: () => setStatus('loading'),
      pause: () => {
        if (startingRef.current) return;
        setStatus((value) => (value === 'error' || value === 'idle' ? value : 'paused'));
      },
      error: () => {
        // Removing the src in stop() can also fire "error"; that is not a failure.
        if (!audio.getAttribute('src')) return;
        startingRef.current = false;
        setStatus('error');
      },
      // Play through the list, then start again from the top.
      ended: () => skip(1),
    };
    Object.entries(handlers).forEach(([event, handler]) => audio.addEventListener(event, handler));
    return () => {
      Object.entries(handlers).forEach(([event, handler]) => audio.removeEventListener(event, handler));
    };
  }, [audio, skip]);

  // Stop the music when leaving the chat (sign-out, admin page).
  useEffect(
    () => () => {
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },
    [audio],
  );

  // Media keys, headset buttons and the OS "now playing" panel.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return undefined;
    const session = navigator.mediaSession;
    session.metadata = currentTrack
      ? new MediaMetadata({ title: currentTrack.title, artist: currentTrack.artist, album: 'Pulse' })
      : null;
    const actions = {
      play: togglePlay,
      pause,
      previoustrack: previous,
      nexttrack: next,
      seekto: (details) => seek(details.seekTime),
    };
    Object.entries(actions).forEach(([action, handler]) => {
      try {
        session.setActionHandler(action, currentTrack ? handler : null);
      } catch {
        // Not every browser supports every action.
      }
    });
    return undefined;
  }, [currentTrack, togglePlay, pause, previous, next, seek]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState =
        status === 'playing' ? 'playing' : status === 'idle' ? 'none' : 'paused';
    }
  }, [status]);

  const openLibrary = useCallback(() => setLibraryOpen(true), []);
  const closeLibrary = useCallback(() => setLibraryOpen(false), []);

  const value = useMemo(
    () => ({
      audio,
      tracks,
      currentTrack,
      status,
      libraryOpen,
      playTrack,
      togglePlay,
      next,
      previous,
      seek,
      stop,
      openLibrary,
      closeLibrary,
    }),
    [audio, tracks, currentTrack, status, libraryOpen, playTrack, togglePlay, next, previous, seek, stop, openLibrary, closeLibrary],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used inside <MusicProvider>');
  return context;
}

/** The current playback position and track length, in seconds. */
export function useMusicProgress() {
  const { audio } = useMusic();
  const [progress, setProgress] = useState({ currentTime: 0, duration: 0 });

  useEffect(() => {
    if (!audio) return undefined;
    const update = () =>
      setProgress({
        currentTime: audio.currentTime,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    const events = ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked', 'emptied'];
    events.forEach((event) => audio.addEventListener(event, update));
    update();
    return () => events.forEach((event) => audio.removeEventListener(event, update));
  }, [audio]);

  return progress;
}

import { Music, Pause, Play, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useMusic } from '../context/MusicContext.jsx';
import { useDismiss } from '../hooks/useDismiss.js';
import { EmptyState } from './EmptyState.jsx';

/**
 * The list of tracks, opened from the profile menu or the player bar.
 * A centered window on desktop, a bottom sheet on phones (see music.css).
 */
export function MusicLibrary() {
  const { tracks, currentTrack, status, libraryOpen, closeLibrary, playTrack, togglePlay } = useMusic();
  const panelRef = useRef(null);
  useDismiss(panelRef, libraryOpen, closeLibrary);

  // Move focus into the window when it opens, and back where it was when it closes.
  useEffect(() => {
    if (!libraryOpen) return undefined;
    const previousFocus = document.activeElement;
    panelRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, [libraryOpen]);

  if (!libraryOpen) return null;

  const isActive = (track) => currentTrack?.id === track.id;
  const isPlaying = status === 'playing' || status === 'loading';

  function handleSelect(track) {
    if (isActive(track)) togglePlay();
    else playTrack(track.id);
  }

  return (
    <div className="music-library__backdrop">
      <div
        ref={panelRef}
        className="music-library"
        role="dialog"
        aria-modal="true"
        aria-labelledby="music-library-title"
        tabIndex={-1}
      >
        <div className="music-library__header">
          <span className="music-library__icon" aria-hidden="true">
            <Music size={18} />
          </span>
          <div className="music-library__heading">
            <h2 id="music-library-title" className="music-library__title">Music</h2>
            <p className="music-library__subtitle">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
            </p>
          </div>
          <button type="button" className="icon-button" onClick={closeLibrary} aria-label="Close music library">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {tracks.length === 0 ? (
          <EmptyState icon={Music} title="No music yet" description="Tracks added to the server will show up here." />
        ) : (
          <ul className="music-library__list">
            {tracks.map((track, index) => {
              const active = isActive(track);
              const playingHere = active && isPlaying;
              return (
                <li key={track.id}>
                  <button
                    type="button"
                    className={`music-track${active ? ' music-track--active' : ''}`}
                    onClick={() => handleSelect(track)}
                    aria-current={active ? 'true' : undefined}
                    aria-label={`${playingHere ? 'Pause' : 'Play'} ${track.title}${track.artist ? ` by ${track.artist}` : ''}`}
                  >
                    <span className="music-track__cover" aria-hidden="true">
                      {playingHere ? (
                        <>
                          <Equalizer />
                          <Pause size={16} fill="currentColor" className="music-track__hover-icon" />
                        </>
                      ) : (
                        <>
                          <span className="music-track__number">{index + 1}</span>
                          <Play size={16} fill="currentColor" className="music-track__hover-icon" />
                        </>
                      )}
                    </span>
                    <span className="music-track__text">
                      <span className="music-track__title">{track.title}</span>
                      <span className="music-track__artist">{track.artist || 'Unknown artist'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Three bouncing bars that mark the track that is playing. */
function Equalizer() {
  return (
    <span className="equalizer">
      <span />
      <span />
      <span />
    </span>
  );
}

import { ListMusic, LoaderCircle, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useMusic, useMusicProgress } from '../context/MusicContext.jsx';
import { formatDuration } from '../utils/format.js';

/**
 * Slim "now playing" bar under the header. Shown only while a track is chosen.
 * The thin line along its bottom edge is the seek bar.
 */
export function MusicPlayer() {
  const { currentTrack, status, togglePlay, next, previous, stop, openLibrary } = useMusic();
  if (!currentTrack) return null;

  const playing = status === 'playing';
  const loading = status === 'loading';
  const failed = status === 'error';

  return (
    <section className="music-player" aria-label="Music player">
      <div className="music-player__controls">
        <button type="button" className="music-player__button" onClick={previous} aria-label="Previous track">
          <SkipBack size={16} fill="currentColor" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="music-player__button music-player__button--main"
          onClick={togglePlay}
          aria-label={playing || loading ? 'Pause' : 'Play'}
        >
          {loading ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : playing ? (
            <Pause size={16} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={16} fill="currentColor" className="music-player__play-icon" aria-hidden="true" />
          )}
        </button>
        <button type="button" className="music-player__button" onClick={next} aria-label="Next track">
          <SkipForward size={16} fill="currentColor" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className="music-player__info"
        onClick={openLibrary}
        title="Open music library"
        aria-label={`Now playing: ${currentTrack.title}. Open music library`}
      >
        <span className="music-player__title">{currentTrack.title}</span>
        {failed ? (
          <span className="music-player__artist music-player__artist--error">Couldn't play this track</span>
        ) : (
          currentTrack.artist && <span className="music-player__artist">{currentTrack.artist}</span>
        )}
      </button>

      <MusicTime />

      <button
        type="button"
        className="music-player__button music-player__button--library"
        onClick={openLibrary}
        aria-label="Music library"
        title="Music library"
      >
        <ListMusic size={17} aria-hidden="true" />
      </button>
      <button type="button" className="music-player__button" onClick={stop} aria-label="Close player" title="Close">
        <X size={17} aria-hidden="true" />
      </button>

      <SeekBar />
    </section>
  );
}

function MusicTime() {
  const { currentTime, duration } = useMusicProgress();
  return (
    <span className="music-player__time" aria-hidden="true">
      {formatDuration(currentTime)} / {formatDuration(duration)}
    </span>
  );
}

function SeekBar() {
  const { seek } = useMusic();
  const { currentTime, duration } = useMusicProgress();
  const percent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <input
      type="range"
      className="music-player__seek"
      min={0}
      max={duration || 0}
      step="any"
      value={Math.min(currentTime, duration || 0)}
      onChange={(event) => seek(Number(event.target.value))}
      disabled={!duration}
      style={{ '--progress': `${percent}%` }}
      aria-label="Seek"
      aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(duration)}`}
    />
  );
}

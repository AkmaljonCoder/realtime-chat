import { useState } from 'react';
import { stickerUrl } from '../utils/constants.js';

/**
 * Sticker packs as tabs, each with a grid of stickers. On desktop it is a dropdown
 * above the sticker button; on phones it is a panel below the message box
 * (see .sticker-picker in chat.css).
 */
// The picker is unmounted while closed; this remembers the last pack for the next opening.
let lastPackId = null;

export function StickerPicker({ id, packs, disabled, onSelect }) {
  const [activePackId, setActivePackId] = useState(lastPackId);
  const activePack = packs.find((pack) => pack.id === activePackId) ?? packs[0];

  function selectPack(packId) {
    lastPackId = packId;
    setActivePackId(packId);
  }

  return (
    <div id={id} className="sticker-picker" role="dialog" aria-label="Stickers">
      {!activePack ? (
        <p className="sticker-picker__empty">No stickers available.</p>
      ) : (
        <>
          <div className="sticker-picker__tabs" role="tablist" aria-label="Sticker packs">
            {packs.map((pack) => (
              <button
                key={pack.id}
                type="button"
                role="tab"
                className="sticker-picker__tab"
                aria-selected={pack.id === activePack.id}
                onClick={() => selectPack(pack.id)}
              >
                {pack.name}
              </button>
            ))}
          </div>

          {/* The wrapper scrolls; the grid keeps its natural height so every sticker stays square. */}
          <div className="sticker-picker__scroll">
            <div className="sticker-picker__grid" role="tabpanel" aria-label={activePack.name}>
              {activePack.stickers.map((sticker, index) => (
                <button
                  key={sticker.id}
                  type="button"
                  className={`sticker-picker__item sticker-fit--${sticker.fit ?? 'cover'}`}
                  onClick={() => onSelect(sticker.id)}
                  disabled={disabled}
                  aria-label={`Send sticker ${index + 1} from ${activePack.name}`}
                >
                  <img src={stickerUrl(sticker.path)} alt="" loading="lazy" decoding="async" draggable="false" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { stickerUrl } from '../utils/constants.js';

/**
 * Grid of stickers. On desktop it is a dropdown above the sticker button;
 * on phones it is a panel below the message box (see .sticker-picker in chat.css).
 */
export function StickerPicker({ id, stickers, disabled, onSelect }) {
  return (
    <div id={id} className="sticker-picker" role="dialog" aria-label="Stickers">
      {stickers.length === 0 ? (
        <p className="sticker-picker__empty">No stickers available.</p>
      ) : (
        <div className="sticker-picker__grid">
          {stickers.map((sticker, index) => (
            <button
              key={sticker.id}
              type="button"
              className="sticker-picker__item"
              onClick={() => onSelect(sticker.id)}
              disabled={disabled}
              aria-label={`Send sticker ${index + 1}`}
            >
              <img src={stickerUrl(sticker.path)} alt="" loading="lazy" decoding="async" draggable="false" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

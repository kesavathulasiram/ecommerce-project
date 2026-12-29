import { useEffect, useRef, useState } from "react";
import { optimizeUrl, srcSetFor } from "../utils/gallery";

const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='450' viewBox='0 0 600 450'><rect width='600' height='450' fill='#0b1d44'/><text x='300' y='230' font-family='Arial' font-size='22' fill='#94a3b8' text-anchor='middle'>No image available</text></svg>"
  );

const SWIPE_PX = 40;

/**
 * Large main image with thumbnail navigation. Works with mouse (thumbnails, arrows), keyboard (left / right arrows)
 * and touch (swipe). Cloudinary images are served resized and in a modern format for the screen size.
 */
const ProductGallery = ({ images, name }) => {
  const list = images && images.length > 0 ? images : [FALLBACK];
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState({});
  const touchStart = useRef(null);
  const thumbsRef = useRef(null);

  const current = Math.min(index, list.length - 1);
  const show = (i) => setIndex((i + list.length) % list.length);
  const isBroken = (i) => broken[list[i]];
  const mainSrc = (i) => (isBroken(i) ? FALLBACK : optimizeUrl(list[i], 900));
  const markBroken = (i) => setBroken((b) => ({ ...b, [list[i]]: true }));

  // keep the selected thumbnail in view (only moves the thumbnail strip, never the page)
  useEffect(() => {
    const strip = thumbsRef.current;
    const active = strip?.querySelector(".ec-gallery-thumb.on");
    if (!strip || !active) return;
    const left = active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2;
    const top = active.offsetTop - strip.clientHeight / 2 + active.clientHeight / 2;
    strip.scrollTo({ left, top, behavior: "smooth" });
  }, [current]);

  const onKeyDown = (e) => {
    if (list.length < 2) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
    if (e.key === "Home") { e.preventDefault(); show(0); }
    if (e.key === "End") { e.preventDefault(); show(list.length - 1); }
  };

  const onTouchStart = (e) => { touchStart.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchStart.current === null || list.length < 2) return;
    const delta = e.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) >= SWIPE_PX) show(current + (delta < 0 ? 1 : -1));
  };

  return (
    <div className="ec-gallery" role="group" aria-roledescription="carousel" aria-label={`${name} images`} tabIndex={0} onKeyDown={onKeyDown}>
      <div className="ec-gallery-main" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <img
          key={list[current]}
          src={mainSrc(current)}
          srcSet={isBroken(current) ? undefined : srcSetFor(list[current], [480, 900, 1400]) || undefined}
          sizes="(max-width: 900px) 100vw, 50vw"
          alt={`${name} - image ${current + 1} of ${list.length}`}
          onError={() => markBroken(current)}
          draggable={false}
        />
        {list.length > 1 && (
          <>
            <button type="button" className="ec-gallery-nav prev" aria-label="Previous image" onClick={() => show(current - 1)}>‹</button>
            <button type="button" className="ec-gallery-nav next" aria-label="Next image" onClick={() => show(current + 1)}>›</button>
            <span className="ec-gallery-count" aria-live="polite">{current + 1} / {list.length}</span>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="ec-gallery-thumbs" role="list" ref={thumbsRef}>
          {list.map((_, i) => (
            <button
              type="button"
              role="listitem"
              key={list[i]}
              className={`ec-gallery-thumb ${i === current ? "on" : ""}`}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              onClick={() => setIndex(i)}
            >
              <img src={isBroken(i) ? FALLBACK : optimizeUrl(list[i], 160)} alt="" loading="lazy" onError={() => markBroken(i)} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;

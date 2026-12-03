import { useState } from "react";

export default function ImageSwiper({ images = [], height = "220px", name = "" }) {
  const [current, setCurrent] = useState(0);
  const [touchStart, setTouchStart] = useState(null);
  const [failed, setFailed] = useState(() => new Set());   // photos that didn't load

  // Photos that fail to load are skipped, so a missing file never leaves a blank card.
  const shown = (images || []).filter(src => !failed.has(src));

  if (shown.length === 0) {
    return (
      <div style={{ ...styles.placeholder, height }} role="img" aria-label={`${name} (no photo yet)`}>
        <span style={styles.placeholderIcon}>🏔️</span>
      </div>
    );
  }

  const index = current % shown.length;
  const prev = (e) => {
    e?.stopPropagation();
    setCurrent((index - 1 + shown.length) % shown.length);
  };
  const next = (e) => {
    e?.stopPropagation();
    setCurrent((index + 1) % shown.length);
  };

  const handleTouchStart = (e) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd   = (e) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) diff > 0 ? next() : prev();
    setTouchStart(null);
  };

  return (
    <div
      style={{ ...styles.swiper, height }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Image */}
      <img
        key={shown[index]}
        src={shown[index]}
        alt={`${name} ${index + 1}`}
        style={styles.img}
        onError={() => setFailed(prev => new Set(prev).add(shown[index]))}
      />

      {/* Gradient overlay */}
      <div style={styles.gradient} />

      {/* Arrows — only if multiple */}
      {shown.length > 1 && (
        <>
          <button style={{ ...styles.arrow, left: "8px" }} onClick={prev} aria-label="Previous photo">‹</button>
          <button style={{ ...styles.arrow, right: "8px" }} onClick={next} aria-label="Next photo">›</button>
        </>
      )}

      {/* Counter badge */}
      {shown.length > 1 && (
        <div style={styles.counter}>
          {index + 1} / {shown.length}
        </div>
      )}

      {/* Dot indicators: small dots, but each sits in a finger-sized button */}
      {shown.length > 1 && (
        <div style={styles.dots}>
          {shown.map((src, i) => (
            <button
              key={src}
              onClick={e => { e.stopPropagation(); setCurrent(i); }}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              style={styles.dotButton}
            >
              <span style={{ ...styles.dot, ...(i === index ? styles.dotActive : {}) }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  swiper: {
    position: "relative", overflow: "hidden",
    background: "#161616", borderRadius: "0",
    userSelect: "none",
  },
  img: {
    width: "100%", height: "100%", objectFit: "cover",
    display: "block",
    animation: "fadeIn 0.3s ease",
  },
  gradient: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: "60px",
    background: "linear-gradient(transparent, rgba(0,0,0,0.7))",
    pointerEvents: "none",
  },
  arrow: {
    position: "absolute", top: "50%", transform: "translateY(-50%)",
    background: "rgba(0,0,0,0.6)", color: "#fff", border: "none",
    borderRadius: "50%", width: "36px", height: "36px",
    fontSize: "1.3rem", cursor: "pointer", display: "flex",
    alignItems: "center", justifyContent: "center",
    backdropFilter: "blur(4px)", zIndex: 2, lineHeight: 1,
  },
  counter: {
    position: "absolute", top: "8px", right: "8px",
    background: "rgba(0,0,0,0.6)", color: "#fff",
    padding: "2px 8px", borderRadius: "10px",
    fontSize: "0.7rem", backdropFilter: "blur(4px)",
  },
  dots: {
    position: "absolute", bottom: "0", left: "50%",
    transform: "translateX(-50%)",
    display: "flex", zIndex: 2,
  },
  dotButton: {
    background: "none", border: "none", padding: "0 4px", cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", minWidth: "32px", minHeight: "32px",
  },
  dot: {
    display: "block", width: "6px", height: "6px", borderRadius: "50%",
    background: "rgba(255,255,255,0.45)", transition: "all 0.2s",
  },
  dotActive: {
    background: "#ff6b00", width: "18px", borderRadius: "3px",
  },
  placeholder: {
    display: "flex", alignItems: "center", justifyContent: "center",
    background: "#161616",
  },
  placeholderIcon: { fontSize: "3rem" },
};

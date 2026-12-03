import { useEffect, useState } from "react";
import { getHotels, hotelPhotoUrl } from "../services/api";
import { errorMessage } from "../utils/errors";

const TYPE_FILTERS = ["All", "Hotel", "Lodge", "Resort", "Homestay", "Restaurant"];

const TYPE_COLORS = {
  Hotel:    { bg: "rgba(232,82,10,0.9)",   text: "#fff" },
  Lodge:    { bg: "rgba(139,92,246,0.9)",  text: "#fff" },
  Resort:   { bg: "rgba(16,185,129,0.9)",  text: "#fff" },
  Homestay: { bg: "rgba(245,158,11,0.9)",  text: "#111" },
  Restaurant: { bg: "rgba(59,130,246,0.9)", text: "#fff" },
};

const MEALS = ["breakfast", "lunch", "dinner"];
const CLOSED_LABELS = { CLOSED_PERMANENTLY: "Permanently closed", CLOSED_TEMPORARILY: "Temporarily closed" };
const capitalize = (m) => m.charAt(0).toUpperCase() + m.slice(1);

export default function Hotels() {
  const [hotels, setHotels]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");
  const [reloadKey, setReloadKey]     = useState(0);    // bumped by "Try again"
  const [activeType, setActiveType]   = useState("All");
  const [expanded, setExpanded]       = useState(null); // hotel id expanded
  const [mealTab, setMealTab]         = useState({});   // {hotelId: "breakfast"|"lunch"|"dinner"}

  useEffect(() => {
    // Only the latest request may update the page: when the filter changes (or the page
    // closes) before a slow reply arrives, that stale reply is ignored.
    let isLatest = true;
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getHotels(activeType);
        if (isLatest) setHotels(res.data);
      } catch (err) {
        if (!isLatest) return;
        setHotels([]);   // never leave the previous filter's hotels under the new button
        setError(errorMessage(err, "Couldn't load hotels. Please try again."));
      } finally {
        if (isLatest) setLoading(false);
      }
    };
    fetchData();
    return () => { isLatest = false; };
  }, [activeType, reloadKey]);

  const toggleExpand = (id) => setExpanded(prev => prev === id ? null : id);
  const setHotelMealTab = (id, tab) => setMealTab(prev => ({ ...prev, [id]: tab }));

  return (
    <div style={s.page}>

      {/* ── Header ── */}
      <div style={s.header}>
        <p style={s.headerTag}>STAY IN JUNNAR</p>
        <h1 style={s.title}>
          HOTELS & <span style={{ color: "#E8520A" }}>LODGES</span>
        </h1>
        <p style={s.subtitle}>
          {!loading && !error && `${hotels.length} places · `}Rooms, meals & booking info
        </p>
      </div>

      {/* ── Type Filter ── */}
      <div style={s.filters}>
        {TYPE_FILTERS.map(t => (
          <button
            key={t}
            onClick={() => setActiveType(t)}
            style={{ ...s.filterBtn, ...(activeType === t ? s.filterBtnActive : {}) }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Grid ── */}
      {loading ? (
        <div style={s.skeletonGrid}>
          {[...Array(4)].map((_, i) => <div key={i} style={s.skeleton} />)}
        </div>
      ) : error ? (
        <div style={s.empty} role="alert">
          <p>{error}</p>
          <button style={s.retryBtn} onClick={() => setReloadKey(k => k + 1)}>Try again</button>
        </div>
      ) : hotels.length === 0 ? (
        <div style={s.empty}>
          <p>No hotels found.</p>
        </div>
      ) : (
        <div style={s.grid}>
          {hotels.map(hotel => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              isExpanded={expanded === hotel.id}
              onToggle={() => toggleExpand(hotel.id)}
              mealTab={mealTab[hotel.id]}
              onMealTab={tab => setHotelMealTab(hotel.id, tab)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Hotel Card ────────────────────────────────────────────────────────────────
function HotelCard({ hotel, isExpanded, onToggle, mealTab, onMealTab }) {
  const [hovered, setHovered]   = useState(false);
  const [imgIdx, setImgIdx]     = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);   // Google photo didn't load
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const badgeColor = TYPE_COLORS[hotel.type] || TYPE_COLORS["Hotel"];
  const meals = hotel.meals || {};
  // We only publish details we could confirm, so any of these may be missing for a hotel.
  const servedMeals = MEALS.filter(m => meals[`${m}Available`]);
  const hasFoodInfo = servedMeals.length > 0 || meals.cuisineType || meals.mealPriceRange;

  const activeMealContent = {
    breakfast: meals.breakfastAvailable ? meals.breakfastMenu : null,
    lunch:     meals.lunchAvailable     ? meals.lunchMenu     : null,
    dinner:    meals.dinnerAvailable    ? meals.dinnerMenu     : null,
  };
  // Tabs exist only for meals with a menu; until the visitor picks one, show the first of
  // them (not always breakfast, which may have no menu).
  const menuTabs = MEALS.filter(m => activeMealContent[m]);
  const currentMealTab = menuTabs.includes(mealTab) ? mealTab : menuTabs[0];
  const hasImages = hotel.images && hotel.images.length > 0;

  // Live details from Google Maps (present only when the hotel is linked to a Google place and
  // Google answered). Our own details fill any gap, so the card works with or without them.
  const g = hotel.google || null;
  const googlePhoto = !hasImages && !photoFailed && g?.photo ? g.photo : null;
  const rating = g?.rating ?? (hotel.rating > 0 ? hotel.rating : null);
  const reviewCount = g?.rating != null ? g.reviewCount : null;
  const phone = hotel.phone || g?.phone;
  const website = hotel.website || g?.website;
  const mapsUrl = g?.mapsUrl || hotel.googleMapsUrl;
  const closedLabel = CLOSED_LABELS[g?.businessStatus];
  const statusLabel = closedLabel || (g?.openNow == null ? null : g.openNow ? "Open now" : "Closed now");

  return (
    <div
      style={{ ...s.card, ...(hovered ? s.cardHover : {}) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* ── Image (a slim header strip for the badges when there are no photos) ── */}
      <div style={{ ...s.imgWrap, ...(hasImages || googlePhoto ? {} : s.imgWrapEmpty) }}>
        {hasImages && (
          <>
            <img src={hotel.images[imgIdx]} alt={hotel.name} style={s.img} />
            {hotel.images.length > 1 && (
              <>
                <button style={{ ...s.imgArrow, left: 8 }}
                  onClick={e => { e.stopPropagation(); setImgIdx(i => (i - 1 + hotel.images.length) % hotel.images.length); }}>‹</button>
                <button style={{ ...s.imgArrow, right: 8 }}
                  onClick={e => { e.stopPropagation(); setImgIdx(i => (i + 1) % hotel.images.length); }}>›</button>
              </>
            )}
          </>
        )}

        {/* Google photo, with the photographer credit Google requires */}
        {googlePhoto && (
          <>
            <img src={hotelPhotoUrl(googlePhoto.name)} alt={hotel.name} style={s.img}
                 loading="lazy" onError={() => setPhotoFailed(true)} />
            {googlePhoto.authorName && (googlePhoto.authorUrl ? (
              <a href={googlePhoto.authorUrl} target="_blank" rel="noopener noreferrer" style={s.photoCredit}>
                Photo: {googlePhoto.authorName}
              </a>
            ) : (
              <span style={s.photoCredit}>Photo: {googlePhoto.authorName}</span>
            ))}
          </>
        )}

        {/* Type badge */}
        <span style={{ ...s.badge, background: badgeColor.bg, color: badgeColor.text }}>
          {hotel.type}
        </span>

        {/* Rating */}
        {rating != null && (
          <span style={s.ratingBadge} title={g?.rating != null ? "Google rating" : undefined}>
            <span style={{ color: "#facc15" }}>★</span> {rating}
            {reviewCount != null && (
              <span style={s.reviewCount}>({reviewCount.toLocaleString("en-IN")})</span>
            )}
          </span>
        )}
      </div>

      {/* ── Card Body ── */}
      <div style={s.body}>
        <h3 style={s.name}>{hotel.name}</h3>
        {hotel.address && <p style={s.address}> {hotel.address}</p>}

        {statusLabel && (
          <span style={{ ...s.statusPill, ...(statusLabel === "Open now" ? s.statusOpen : s.statusClosed) }}>
            {statusLabel}
          </span>
        )}

        {/* Price */}
        <div style={s.priceRow}>
          <span style={s.price}>
            {hotel.priceRange || (phone ? "Call for current rates" : "Rates not listed")}
          </span>
        </div>

        {/* Amenities */}
        {hotel.amenities && hotel.amenities.length > 0 && (
          <div style={s.amenities}>
            {(showAllAmenities ? hotel.amenities : hotel.amenities.slice(0, 4)).map(a => (
              <span key={a} style={s.amenityTag}>✓ {a}</span>
            ))}
            {hotel.amenities.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllAmenities(v => !v)}
                aria-expanded={showAllAmenities}
                style={{ ...s.amenityTag, ...s.moreBtn }}
              >
                {showAllAmenities ? "Show less" : `+${hotel.amenities.length - 4} more`}
              </button>
            )}
          </div>
        )}

        {/* Meal availability pills */}
        {/* Only confirmed meals are listed; a missing one means "unknown", not "unavailable". */}
        {servedMeals.length > 0 && (
          <div style={s.mealPills}>
            {servedMeals.map(m => (
              <span key={m} style={{ ...s.mealPill, ...s.mealPillOn }}>
                {capitalize(m)}
              </span>
            ))}
          </div>
        )}

        {/* Expand / Collapse */}
        <button style={s.expandBtn} onClick={onToggle}>
          {isExpanded ? "Hide Details ▲"
            : hotel.type === "Restaurant" ? "View Details ▼" : "View Rooms & Meals ▼"}
        </button>

        {/* ── Expanded Details ── */}
        {isExpanded && (
          <div style={s.expanded}>

            {/* Room Types */}
            {hotel.roomTypes && hotel.roomTypes.length > 0 && (
              <div style={s.section}>
                <h4 style={s.sectionTitle}>🛏️ Room Types</h4>
                <div style={s.roomGrid}>
                  {hotel.roomTypes.map((room, i) => (
                    <div key={i} style={s.roomCard}>
                      <div style={s.roomName}>{room.name}</div>
                      {room.price && <div style={s.roomPrice}>{room.price}</div>}
                      {room.capacity && <div style={s.roomCapacity}>👥 {room.capacity}</div>}
                      <div style={s.roomFeatures}>
                        {room.features?.map(f => (
                          <span key={f} style={s.roomFeature}>{f}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Meal Details */}
            {hasFoodInfo && (
              <div style={s.section}>
                <h4 style={s.sectionTitle}>Food & Meals</h4>

                {/* Cuisine & price */}
                <div style={s.mealMeta}>
                  {meals.cuisineType && <span style={s.mealMetaItem}> {meals.cuisineType}</span>}
                  {meals.mealPriceRange && <span style={s.mealMetaItem}> {meals.mealPriceRange}</span>}
                </div>

                {/* Meal tab switcher + menu */}
                {menuTabs.length > 0 && (
                  <>
                    <div style={s.mealTabs}>
                      {menuTabs.map(m => (
                        <button
                          key={m}
                          onClick={() => onMealTab(m)}
                          style={{ ...s.mealTab, ...(currentMealTab === m ? s.mealTabActive : {}) }}
                        >
                          {capitalize(m)}
                        </button>
                      ))}
                    </div>
                    <div style={s.mealContent}>
                      {activeMealContent[currentMealTab]}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Opening hours (from Google) */}
            {g?.openingHours?.length > 0 && (
              <div style={s.section}>
                <h4 style={s.sectionTitle}>Opening Hours</h4>
                <ul style={s.hoursList}>
                  {g.openingHours.map(line => <li key={line}>{line}</li>)}
                </ul>
              </div>
            )}

            {/* Contact & Booking */}
            <div style={s.section}>
              <h4 style={s.sectionTitle}> Contact & Booking</h4>
              <div style={s.contactGrid}>
                {phone && (
                  <a href={`tel:${phone}`} style={s.contactBtn}>
                     {phone}
                  </a>
                )}
                {hotel.email && (
                  <a href={`mailto:${hotel.email}`} style={s.contactBtn}>
                     {hotel.email}
                  </a>
                )}
                {website && (
                  <a href={website} target="_blank" rel="noopener noreferrer" style={s.contactBtn}>
                     Visit Website
                  </a>
                )}
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                    style={{ ...s.contactBtn, ...s.mapsBtn }}>
                     Open in Maps
                  </a>
                )}
              </div>

              {/* Book Now CTA - only when there is a way to reach them */}
              {(phone || hotel.email) && (
                <a
                  href={phone ? `tel:${phone}` : `mailto:${hotel.email}`}
                  style={s.bookBtn}
                >
                  {phone ? "Book Now — Call Hotel" : "Book Now — Email Hotel"}
                </a>
              )}
            </div>

          </div>
        )}

        {/* Google's terms require crediting Google Maps wherever its data is shown */}
        {g && <p style={s.googleCredit}>Rating, photo &amp; hours from Google Maps</p>}
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = {
  page:       { background: "#0A0A0A", minHeight: "100vh", padding: "clamp(1.5rem, 4vw, 3rem) clamp(1rem, 3vw, 2rem)", maxWidth: "1200px", margin: "0 auto", fontFamily: "'DM Sans', sans-serif" },
  header:     { textAlign: "center", marginBottom: "2.5rem" },
  headerTag:  { fontSize: "10px", letterSpacing: "4px", color: "#E8520A", textTransform: "uppercase", marginBottom: "10px" },
  title:      { fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(2.5rem, 6vw, 4rem)", letterSpacing: "0.05em", color: "#fff", margin: 0 },
  subtitle:   { color: "#8f8f8f", marginTop: "0.5rem", fontSize: "0.9rem" },

  filters:    { display: "flex", flexWrap: "wrap", gap: "0.6rem", justifyContent: "center", marginBottom: "2.5rem" },
  filterBtn:  { display: "flex", alignItems: "center", gap: "6px", padding: "0.45rem 1.1rem", borderRadius: "20px", border: "1px solid #2a2a2a", background: "#111", color: "#888", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.2s" },
  filterBtnActive: { border: "1px solid #E8520A", background: "rgba(232,82,10,0.12)", color: "#E8520A" },

  skeletonGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.2rem" },
  skeleton:   { height: "460px", background: "#111", borderRadius: "16px", border: "1px solid #1e1e1e" },
  empty:      { textAlign: "center", color: "#8f8f8f", padding: "5rem 0", fontSize: "1.1rem" },
  retryBtn:   { marginTop: "1rem", padding: "0.55rem 1.4rem", borderRadius: "20px", border: "1px solid #E8520A", background: "rgba(232,82,10,0.12)", color: "#E8520A", fontSize: "0.85rem", cursor: "pointer" },
  grid:       { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.2rem" },

  card:       { background: "#111", border: "1px solid #1e1e1e", borderRadius: "16px", overflow: "hidden", transition: "all 0.3s" },
  cardHover:  { border: "1px solid rgba(232,82,10,0.35)", transform: "translateY(-4px)", boxShadow: "0 16px 40px rgba(0,0,0,0.5)" },

  imgWrap:    { position: "relative", height: "220px", overflow: "hidden", background: "#0d0d0d" },
  img:        { width: "100%", height: "100%", objectFit: "cover" },
  imgWrapEmpty: { height: "48px", background: "linear-gradient(135deg,#161616,#1c1c1c)", borderBottom: "1px solid #1e1e1e" },
  photoCredit: { position: "absolute", bottom: "8px", right: "8px", maxWidth: "70%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", background: "rgba(0,0,0,0.6)", color: "rgba(255,255,255,0.85)", fontSize: "0.66rem", padding: "2px 8px", borderRadius: "4px", textDecoration: "none" },
  reviewCount: { color: "#aaa", fontWeight: "500", marginLeft: "2px" },
  statusPill:  { display: "inline-block", fontSize: "0.7rem", fontWeight: "700", padding: "2px 10px", borderRadius: "20px", marginBottom: "0.7rem" },
  statusOpen:  { background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" },
  statusClosed:{ background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.3)" },
  hoursList:   { listStyle: "none", padding: 0, margin: 0, color: "#888", fontSize: "0.8rem", lineHeight: "1.8" },
  googleCredit:{ color: "#8f8f8f", fontSize: "0.68rem", marginTop: "0.8rem", textAlign: "right" },
  moreBtn:     { color: "#E8520A", borderColor: "rgba(232,82,10,0.3)", background: "none", cursor: "pointer", font: "inherit", fontSize: "0.72rem", minHeight: "32px", padding: "0 10px" },
  imgArrow:   { position: "absolute", top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,0.55)", border: "none", color: "#fff", width: "30px", height: "30px", borderRadius: "50%", fontSize: "16px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2 },
  badge:      { position: "absolute", top: "10px", left: "10px", padding: "0.2rem 0.7rem", borderRadius: "4px", fontSize: "0.7rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em" },
  ratingBadge:{ position: "absolute", top: "10px", right: "10px", background: "rgba(0,0,0,0.75)", color: "#fff", padding: "0.25rem 0.7rem", borderRadius: "6px", fontSize: "0.78rem", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px", backdropFilter: "blur(4px)", border: "1px solid rgba(255,255,255,0.08)" },

  body:       { padding: "1.2rem" },
  name:       { color: "#fff", fontSize: "1.1rem", fontWeight: "700", marginBottom: "0.3rem" },
  address:    { color: "#8f8f8f", fontSize: "0.8rem", marginBottom: "0.8rem" },
  priceRow:   { marginBottom: "0.8rem" },
  price:      { color: "#E8520A", fontWeight: "700", fontSize: "0.9rem" },

  amenities:  { display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "0.9rem" },
  amenityTag: { fontSize: "0.72rem", color: "#8f8f8f", border: "1px solid #2a2a2a", borderRadius: "4px", padding: "2px 8px" },

  mealPills:  { display: "flex", gap: "6px", marginBottom: "1rem", flexWrap: "wrap" },
  mealPill:   { fontSize: "0.72rem", padding: "3px 10px", borderRadius: "20px", fontWeight: "600" },
  mealPillOn: { background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" },
  mealPillOff:{ background: "rgba(255,255,255,0.03)", color: "#858585", border: "1px solid #1e1e1e" },

  expandBtn:  { width: "100%", padding: "0.65rem", background: "transparent", border: "1px solid #2a2a2a", borderRadius: "8px", color: "#888", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.2s", textAlign: "center" },

  expanded:   { marginTop: "1rem", borderTop: "1px solid #1e1e1e", paddingTop: "1rem" },
  section:    { marginBottom: "1.2rem" },
  sectionTitle:{ color: "#fff", fontSize: "0.88rem", fontWeight: "700", marginBottom: "0.75rem" },

  roomGrid:   { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: "0.6rem" },
  roomCard:   { background: "#161616", border: "1px solid #2a2a2a", borderRadius: "10px", padding: "0.75rem" },
  roomName:   { color: "#ccc", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" },
  roomPrice:  { color: "#E8520A", fontSize: "0.85rem", fontWeight: "700", marginBottom: "4px" },
  roomCapacity:{ color: "#8f8f8f", fontSize: "0.75rem", marginBottom: "6px" },
  roomFeatures:{ display: "flex", flexWrap: "wrap", gap: "4px" },
  roomFeature:{ fontSize: "0.68rem", color: "#8f8f8f", background: "#1e1e1e", padding: "2px 6px", borderRadius: "4px" },

  mealMeta:   { display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "0.75rem" },
  mealMetaItem:{ fontSize: "0.8rem", color: "#8f8f8f" },
  mealTabs:   { display: "flex", gap: "6px", marginBottom: "0.75rem" },
  mealTab:    { padding: "0.35rem 0.9rem", border: "1px solid #2a2a2a", borderRadius: "20px", background: "transparent", color: "#8f8f8f", fontSize: "0.78rem", cursor: "pointer", transition: "all 0.2s" },
  mealTabActive:{ border: "1px solid #E8520A", background: "rgba(232,82,10,0.1)", color: "#E8520A" },
  mealContent:{ background: "#161616", border: "1px solid #2a2a2a", borderRadius: "10px", padding: "0.85rem 1rem", color: "#888", fontSize: "0.84rem", lineHeight: "1.7" },

  contactGrid:{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.75rem" },
  contactBtn: { display: "flex", alignItems: "center", gap: "6px", padding: "0.55rem 0.8rem", background: "#161616", border: "1px solid #2a2a2a", borderRadius: "8px", color: "#888", fontSize: "0.78rem", textDecoration: "none", transition: "all 0.2s", justifyContent: "center" },
  mapsBtn:    { gridColumn: "span 2" },
  bookBtn:    { display: "block", width: "100%", padding: "0.85rem", background: "linear-gradient(135deg,#E8520A,#ff6b1a)", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "700", fontSize: "0.92rem", cursor: "pointer", textAlign: "center", textDecoration: "none", transition: "all 0.2s", boxSizing: "border-box" },
};
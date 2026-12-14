const SHEET_URL = "/game/weapons-fantasy.png";

// Simple fallback icons by weapon type
const TYPE_ICONS = {
  melee: "⚔",
  projectile: "💠",
  beam: "☰",
  explosive: "⬟",
  guided: "➳",
  boomerang: "↻",
};

export default function WeaponSprite({ sprite, size = 24, label = "Weapon art", type = "melee", color = "#4be3ff", silhouette, className = "" }) {
  const hasSprite = sprite && Array.isArray(sprite) && sprite.length === 2;
  const fallbackIcon = silhouette || TYPE_ICONS[type] || TYPE_ICONS.melee;

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.6,
        lineHeight: 1,
        backgroundImage: hasSprite ? `url("${SHEET_URL}")` : "none",
        backgroundPosition: hasSprite ? `${-sprite[0] * size}px ${-sprite[1] * size}px` : "center",
        backgroundSize: hasSprite ? `${size * 10}px ${size * 5}px` : "auto",
        backgroundRepeat: "no-repeat",
        color: color,
        imageRendering: "pixelated",
      }}
    >
      {!hasSprite && fallbackIcon}
    </span>
  );
}

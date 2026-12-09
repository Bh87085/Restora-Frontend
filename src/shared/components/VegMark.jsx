// The standard Indian veg / non-veg mark: a square outline with a dot (green or red).
export default function VegMark({ isVeg }) {
  return (
    <span
      className={`vegmark ${isVeg ? "vegmark--veg" : "vegmark--nonveg"}`}
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
    />
  );
}

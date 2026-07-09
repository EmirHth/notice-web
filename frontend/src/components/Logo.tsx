/**
 * Nexa News brand mark — the logo image on a rounded tile. Used at the
 * top-left of every screen.
 */
export default function Logo({ size = 38 }: { size?: number }) {
  return (
    <span className="logo" aria-hidden="true" style={{ width: size, height: size }}>
      <img src="/logo.png" alt="" />
    </span>
  );
}

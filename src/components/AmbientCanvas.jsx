export const AmbientCanvas = () => {
  return (
    <div
      aria-hidden="true"
      style={{ contain: "strict" }}
      className="fixed inset-0 overflow-hidden pointer-events-none z-0 select-none"
    >
      {/* Subtle masked comic halftone perimeter */}
      <div className="ambient-halftone absolute inset-0" />

      {/* Slow Viridian & archival ink atmospheric drift (transform-only) */}
      <div className="ambient-orb-primary absolute -top-36 -left-32 w-[520px] h-[520px] rounded-full" />
      <div className="ambient-orb-secondary absolute -bottom-40 -right-32 w-[560px] h-[560px] rounded-full" />
    </div>
  );
};

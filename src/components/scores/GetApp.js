// The Rovicu app download, shared by the header and the footer.
export const PLAY_URL = "https://play.google.com/store/apps/details?id=com.rovicu.app";

// The Google Play mark: the four-colour play triangle.
export function PlayIcon({ size = 18 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path fill="#00D7FE" d="M3.6 2.2 13.4 12 3.6 21.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1Z" />
      <path fill="#FFCE00" d="m16.8 15.4-3.4-3.4 3.4-3.4 3.9 2.2c1.1.6 1.1 1.8 0 2.4l-3.9 2.2Z" />
      <path fill="#FF3A44" d="M16.8 15.4 13.4 12l-9.8 9.8c.4.2.9.2 1.4-.1l11.8-6.3Z" />
      <path fill="#00F076" d="M16.8 8.6 5 2.3c-.5-.3-1-.3-1.4-.1l9.8 9.8 3.4-3.4Z" />
    </svg>
  );
}

// GetApp links to the app on Google Play. compact is the header's small
// button ("Get the app"); otherwise it is the full store badge.
export default function GetApp({ compact = false }) {
  return (
    <a
      href={PLAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get the Rovicu app on Google Play"
      className={
        compact
          ? "flex min-h-9 items-center gap-2 rounded-lg bg-white px-3 text-[13px] font-bold text-sc-bg hover:opacity-90"
          : "inline-flex min-h-11 items-center gap-2.5 rounded-lg border border-sc-line bg-black px-3.5 text-white hover:bg-sc-raised"
      }
    >
      <PlayIcon size={compact ? 16 : 22} />
      {compact ? (
        <span className="hidden sm:inline">Get the app</span>
      ) : (
        <span className="flex flex-col leading-tight">
          <span className="text-[10px] uppercase tracking-wide text-sc-muted">Get it on</span>
          <span className="text-sm font-bold">Google Play</span>
        </span>
      )}
    </a>
  );
}

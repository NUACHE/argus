function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.61l4 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
      <path d="M16.365 1.43c0 1.14-.462 2.11-1.14 2.83-.75.8-1.99 1.42-3.02 1.34-.14-1.1.4-2.24 1.09-2.96.76-.8 2.07-1.39 3.07-1.21ZM20.9 17.02c-.55 1.27-.81 1.84-1.52 2.97-.99 1.57-2.38 3.53-4.11 3.55-1.53.02-1.93-1-4-1-2.06 0-2.5.98-4.03.98-1.73-.02-3.05-1.78-4.04-3.35-2.76-4.38-3.05-9.53-1.35-12.27C3 5.84 4.9 4.63 6.68 4.63c1.83 0 2.98 1 4.5 1 1.47 0 2.36-1 4.5-1 1.55 0 3.19.85 4.36 2.32-3.84 2.1-3.22 7.57.86 10.07Z" />
    </svg>
  );
}

export function SocialButton({ provider }: { provider: "google" | "apple" }) {
  return (
    <button
      type="button"
      aria-label={`Continue with ${provider === "google" ? "Google" : "Apple"}`}
      className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent"
    >
      {provider === "google" ? <GoogleMark /> : <AppleMark />}
    </button>
  );
}

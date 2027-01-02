const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key && navigator.doNotTrack !== "1" &&
    !("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)) {
  void import("posthog-js").then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      defaults: "2025-11-30",
    });
  }).catch(() => {
    // A blocked analytics script must never interrupt reading.
  });
}

# Hosting Trackiee

Use Node.js 24 with a single persistent server. The hosted package contains a prebuilt dist directory. Run these commands in the extracted directory.

    npm ci --omit=dev
    npm start

The server listens on PORT (default 4174). Serve it at the root of one HTTPS domain, proxy both the app and /api/leaderboard to it, and rate-limit API traffic at the proxy. Set TRACKIEE_DB to a writable file on persistent storage outside dist. It defaults to .trackiee.sqlite in the server user's home directory. Keep this file across deployments. Separate databases produce separate rankings.

From the source tree, run npm ci and npm run build before starting. Run npm test with Chrome installed. Local development, preview and phone mode use the same database by default. Set TRACKIEE_DB to a separate path to isolate testing.

## Participation

Open Ranks on Today or Leaderboard under More. Joining creates a browser-specific identity. Leave before clearing browser data to remove the public entry. Clearing storage loses control of the old alias. Progress from other origins, including standalone HTML files, stays on those origins.

The server accepts today's completed and total habit counts in the time zone recorded at enrollment. The most recent synced percentage rounded to a whole number is the day's score. Prior days are frozen. A participant who changes time zone may need to return to the enrolled zone to sync. Daily progress must reach the server before midnight. Local tracking works offline. Standalone HTML and static-only hosting cannot provide shared rankings.

Scores are self-reported. The server checks dates and counts but cannot verify real-world activity or enforce one entry per person. Local history is protected by the app UI and local device time. Users with direct access to their browser storage can still modify it.

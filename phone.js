import os from "node:os";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { leaderboard } from "./leaderboard-api.js";
const api = leaderboard();
const hosted = process.argv.includes("--hosted");
const addresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((a) => !a.internal && a.family === "IPv4")
  .map((a) => a.address);
const ip =
  addresses.find((a) => a.startsWith("192.168.")) ||
  addresses.find((a) => /^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(a));
if (!hosted && !ip)
  throw Error("Connect to a private Wi-Fi network and try again.");
const url = "http://" + ip + ":4174/";
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const allowed = new Set(
  fs
    .readdirSync("dist", { recursive: true })
    .map((f) => "/" + f.replaceAll("\\", "/"))
    .filter((f) => mime[path.extname(f)]),
);
http
  .createServer((req, res) =>
    api(req, res, () => {
      const file = req.url === "/" ? "/index.html" : req.url;
      if (!allowed.has(file) || !["GET", "HEAD"].includes(req.method)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)],
        "Cache-Control": "no-cache",
      });
      fs.createReadStream("dist" + file).pipe(res);
    }),
  )
  .listen(
    hosted ? Number(process.env.PORT || 4174) : 4174,
    hosted ? "0.0.0.0" : ip,
    async () => {
      if (hosted)
        return console.log(
          "Trackiee listening on port",
          process.env.PORT || 4174,
        );
      console.log(
        await QRCode.toString(url, { type: "terminal", small: true }),
      );
      await QRCode.toFile("Phone.png", url, {
        width: 320,
        margin: 3,
        color: { dark: "#112443" },
      });
      console.log(
        "Open " +
          url +
          " on the same Wi-Fi or scan Phone.png. Press Ctrl+C to stop.",
      );
    },
  );

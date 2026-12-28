import fs from "node:fs";
const files = fs.readdirSync("dist/assets").map((f) => "assets/" + f);
const read = (f) => fs.readFileSync("dist/" + f, "utf8");
const assets = [
  "./",
  "index.html",
  "lake.png",
  "climb.png",
  "alpine.png",
  "friends.png",
  "192.png",
  "512.png",
  "app.webmanifest",
  ...files,
];
fs.writeFileSync(
  "dist/sw.js",
  `
const version='trackiee-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(assets)})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('trackiee-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreVary:true})).then(r=>r||fetch(e.request)))
`,
);
let html = read("index.html")
  .replace(/<link rel="manifest"[^>]+>/, "")
  .replace(/<script.*?<\/script>/, "")
  .replace(
    /<link rel="stylesheet"[^>]+>/,
    () => "<style>" + read(files.find((f) => f.endsWith(".css"))) + "</style>",
  )
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      read(files.find((f) => f.endsWith(".js"))) +
      "</script></body>",
  );
for (let f of [
  "lake.png",
  "climb.png",
  "alpine.png",
  "friends.png",
  "192.png",
]) {
  let data =
    "data:image/png;base64," + fs.readFileSync("dist/" + f).toString("base64");
  html = html
    .replaceAll("../" + f, data)
    .replaceAll("./" + f, data)
    .replaceAll("/" + f, data);
}
const notice = fs.readFileSync("node_modules/lucide/LICENSE", "utf8");
fs.writeFileSync("dist/Notices.txt", notice);
fs.writeFileSync("Trackiee.html", html + "\n<!-- " + notice + " -->");

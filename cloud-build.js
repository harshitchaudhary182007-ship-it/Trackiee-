import { build } from "vite";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { loadImage, createCanvas } from "@napi-rs/canvas";
const cf = process.argv.includes("--cf");
const out = process.argv.includes("--demo")
    ? "tmp/demo"
    : cf
      ? "cloudflare-dist"
      : "firebase-dist",
  dir = "tmp/cloud-assets";
fs.mkdirSync(dir, { recursive: true });
const hash = (data) =>
  createHash("sha256").update(data).digest("hex").slice(0, 14);
const names = {};
for (const f of fs.readdirSync("public")) {
  if (["192.png", "512.png", "app.webmanifest"].includes(f))
    fs.copyFileSync("public/" + f, dir + "/" + f);
  else if (f.endsWith(".png") && f !== "habits.png") {
    const img = await loadImage("public/" + f),
      canvas = createCanvas(img.width, img.height);
    canvas.getContext("2d").drawImage(img, 0, 0);
    const bytes = await canvas.encode("webp", 90);
    names[f] = f.slice(0, -4) + "-" + hash(bytes) + ".webp";
    fs.writeFileSync(dir + "/" + names[f], bytes);
  }
}
const demo = process.argv.includes("--demo");
await build({
  configFile: false,
  publicDir: dir,
  define: { __DEMO__: JSON.stringify(demo) },
  build: { outDir: out, target: "safari16", chunkSizeWarningLimit: 750 },
  plugins: [
    {
      name: "cloud",
      enforce: "pre",
      transformIndexHtml: {
        order: "pre",
        handler: (html) =>
          html
            .replace("./main.js", cf ? "./cf-app.js" : "./cloud.js")
            .replace(
              "<title>",
              '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Trackiee"><title>',
            ),
      },
      transform(code, id) {
        if (id.endsWith(".css"))
          return Object.entries(names).reduce(
            (s, [a, b]) => s.replaceAll("/" + a, "/" + b),
            code,
          );
      },
    },
  ],
});
if (cf) {
  const html = out + "/index.html";
  const main = fs
    .readdirSync(out + "/assets")
    .find((f) => /^main-.*\.js$/.test(f));
  const css = fs
    .readdirSync(out + "/assets")
    .find((f) => /^main-.*\.css$/.test(f));
  fs.writeFileSync(
    html,
    fs
      .readFileSync(html, "utf8")
      .replace(
        "</head>",
        '<link rel="modulepreload" href="/assets/' +
          main +
          '"><link rel="preconnect" href="https://identitytoolkit.googleapis.com"><link rel="preload" as="style" href="/assets/' +
          css +
          '"><link rel="preload" as="image" href="/192.png" fetchpriority="high"></head>',
      )
      .replace(
        '<div id="app"></div>',
        '<div id="app"><div class="splash" role="status"><span class="launchIcon"><img src="/192.png" width="96" height="96" alt="" fetchpriority="high"></span><strong>Trackiee</strong><span class="launchStatus">Opening your planner…</span></div></div>',
      ),
  );
}
const assets = fs
  .readdirSync(out, { recursive: true })
  .filter((f) => fs.statSync(out + "/" + f).isFile())
  .map((f) => "/" + f.replaceAll("\\", "/"));
const version =
  "trackiee-cloud-v2-" +
  hash(assets.map((path) => hash(fs.readFileSync(out + path))).join(""));
fs.writeFileSync(
  out + "/sw.js",
  `
const version='${version}', files=${JSON.stringify(assets)}
self.oninstall=e=>e.waitUntil(caches.open(version).then(async c=>{
 await Promise.all(files.map(async path=>{
 const immutable=path.startsWith('/assets/')||path.endsWith('.webp')
 const cached=immutable&&await caches.match(path)
 const response=cached||await fetch(path==='/index.html'?'/':path,{cache:'no-cache'})
 if(!response.ok)throw Error('Missing offline asset')
 await c.put(path,response)
 }))
}).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('trackiee-cloud-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const u=new URL(e.request.url),path=u.pathname==='/'?'/index.html':u.pathname
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(path))e.respondWith(caches.open(version).then(c=>c.match(path)).then(r=>r||fetch(e.request)))
}
`,
);
if (demo) fs.writeFileSync(out + "/.demo", "local emulator only");
console.log(
  "Total bytes",
  assets.reduce((n, f) => n + fs.statSync(out + f).size, 0),
);

if (cf && !demo) {
  fs.writeFileSync(out + "/welcome.html",fs.readFileSync("welcome.html","utf8").replace("ALPINE_IMAGE", names["alpine.png"]));
  await import("./render-pip.mjs");
  fs.copyFileSync("tmp/pip.png", out + "/pip-guide.png");
  fs.copyFileSync("Trackiee-Welcome.pdf",out + "/Trackiee-Phone.pdf");
  fs.copyFileSync("Trackiee-Welcome.pdf", out + "/Trackiee-Welcome.pdf");
  fs.mkdirSync(out + "/.well-known", { recursive: true });
  fs.copyFileSync(
    "android/assetlinks.json",
    out + "/.well-known/assetlinks.json",
  );
  fs.copyFileSync(
    "android/build/outputs/apk/release/Trackiee.apk",
    out + "/Trackiee.apk",
  );
  fs.writeFileSync(
    out + "/_headers",
    '/Trackiee-Phone.pdf\n  Content-Type: application/pdf\n  Content-Disposition: attachment; filename="Trackiee-Welcome.pdf"\n  Cache-Control: no-cache\n' +
    '/Trackiee-Welcome.pdf\n  Content-Type: application/pdf\n  Content-Disposition: inline; filename="Trackiee-Welcome.pdf"\n  Cache-Control: no-cache\n/Trackiee.apk\n  Content-Type: application/vnd.android.package-archive\n  Content-Disposition: attachment; filename="Trackiee.apk"\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/assets/*\n  Cache-Control: public,max-age=31536000,immutable\n',
  );
}


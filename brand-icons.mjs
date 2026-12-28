import { loadImage, createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
const logo = await loadImage("branding/trackiee.png");
for (const size of [192, 512]) {
  const canvas = createCanvas(size, size),
    ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  // Frame the supplied calendar mark within the launcher icon, omitting the white page margin.
  ctx.drawImage(logo, 134, 132, 990, 990, 0, 0, size, size);
  const bytes = canvas.toBuffer("image/png");
  fs.writeFileSync("public/" + size + ".png", bytes);
  if (size === 512)
    fs.writeFileSync("android/src/main/res/drawable-nodpi/trackiee.png", bytes);
}

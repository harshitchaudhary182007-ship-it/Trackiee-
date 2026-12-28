import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
for (const size of [192, 512]) {
  const c = createCanvas(size, size),
    ctx = c.getContext("2d");
  ctx.scale(size / 100, size / 100);
  let g = ctx.createLinearGradient(0, 0, 80, 100);
  g.addColorStop(0, "#60caff");
  g.addColorStop(1, "#035de9");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 100, 100);

  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(47, 53, 32, -0.24, 4.94);
  ctx.stroke();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(29, 52);
  ctx.lineTo(44, 66);
  ctx.quadraticCurveTo(59, 42, 83, 24);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(76, 61);
  ctx.quadraticCurveTo(78, 73, 91, 76);
  ctx.quadraticCurveTo(78, 79, 76, 91);
  ctx.quadraticCurveTo(73, 79, 61, 76);
  ctx.quadraticCurveTo(73, 73, 76, 61);
  ctx.fill();
  fs.writeFileSync("public/" + size + ".png", c.toBuffer("image/png"));
}

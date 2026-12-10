import { CanvasTexture, SRGBColorSpace } from "three";

export function jerseyTexture(
  color: string,
  name: string,
  number: string,
  badge: HTMLImageElement | null,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(255,255,255,.09)";
  for (let x = 0; x < canvas.width; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f7fafc";
  ctx.strokeStyle = "#15221d";
  ctx.lineWidth = 2.5;
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.strokeText(name, 768, 119, 234);
  ctx.fillText(name, 768, 119, 234);
  ctx.font = "900 158px system-ui, sans-serif";
  ctx.strokeText(number, 768, 226, 228);
  ctx.fillText(number, 768, 226, 228);
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.strokeText(number, 206, 154, 68);
  ctx.fillText(number, 206, 154, 68);
  if (badge) {
    const scale = 56 / Math.max(badge.width, badge.height);
    const width = badge.width * scale;
    const height = badge.height * scale;
    ctx.drawImage(badge, 332 - width / 2, 145 - height / 2, width, height);
  } else {
    ctx.beginPath();
    ctx.moveTo(309, 119);
    ctx.lineTo(355, 119);
    ctx.lineTo(352, 153);
    ctx.lineTo(332, 171);
    ctx.lineTo(312, 153);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#14291f";
    ctx.font = "900 20px system-ui, sans-serif";
    ctx.fillText("JB", 332, 140);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}

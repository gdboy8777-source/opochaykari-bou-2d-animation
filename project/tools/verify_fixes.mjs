import puppeteer from "puppeteer";
import http from "http";
import fs from "fs";
import path from "path";

// tiny static server for dist/ (audio range requests not needed for quick test)
const server = http.createServer((req, res) => {
  const p = path.join("/home/user/project/dist", req.url === "/" ? "index.html" : decodeURIComponent(req.url.split("?")[0]));
  if (!fs.existsSync(p)) { res.writeHead(404); res.end("nf"); return; }
  const ext = path.extname(p);
  res.writeHead(200, { "Content-Type": ext === ".html" ? "text/html" : ext === ".wav" ? "audio/wav" : "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(8911, r));

const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + String(e).slice(0, 300)));
page.on("console", m => { if (m.type() === "error" && !m.text().includes("net::ERR")) errors.push("console: " + m.text().slice(0, 200)); });

await page.goto("http://127.0.0.1:8911/", { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector("aside ol li", { timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));

// audio elements present?
const audioInfo = await page.evaluate(() => {
  const auds = [...document.querySelectorAll("audio")];
  return { count: auds.length, srcs: auds.map(a => a.src.slice(-40)), ready: auds.map(a => a.readyState) };
});
console.log("audio elements:", JSON.stringify(audioInfo));

// player API seek: use the storyboard buttons + internal seek via click on control bar
// Remotion Player has a seek bar; we compute pixel positions like before
const bar = await page.evaluateHandle(() => {
  const els = [...document.querySelectorAll("div")];
  const c = els.filter(e => { const r = e.getBoundingClientRect(); return r.height > 2 && r.height < 14 && r.width > 600 && r.top > 600 && r.top < 800; });
  return c[c.length - 1] || null;
});
const box = await bar.asElement().boundingBox();
async function seekFrame(f, name) {
  const pct = f / 33703;
  await page.mouse.click(box.x + box.width * pct, box.y + 3);
  await new Promise(r => setTimeout(r, 1200));
  const t = await page.evaluate(() => [...document.querySelectorAll("span,div")].map(e => e.textContent).find(t => /^\d+:\d\d \/ \d+:\d\d$/.test(t || "")));
  console.log(name, "→", t);
  await page.screenshot({ path: `/home/user/project/verify/${name}.png` });
}
fs.mkdirSync("/home/user/project/verify", { recursive: true });
await seekFrame(500, "FIX-s01-bed");       // rehana should be at 1740, jalal face visible
await seekFrame(17000, "FIX-s21-bed");
await seekFrame(23000, "FIX-s23-bedside"); // rehana sitting at 1700 foot-end
await seekFrame(23600, "FIX-s23-talk");
await seekFrame(26350, "FIX-s25-treatment");
await seekFrame(15075, "FIX-s18-camband"); // camera band should be gone
await seekFrame(15020, "FIX-s18-exit");    // jalal mid-exit walk (starts 14962 now)
await seekFrame(22700, "FIX-s22-sit");     // rehana walking to sit at foot-end
await seekFrame(230, "FIX-s01-ma-walk");   // ma slower walk
console.log("errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();
server.close();

import puppeteer from "puppeteer";
const BASE = "http://127.0.0.1:8901/index.html";
const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--force-device-scale-factor=1"] });
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
await page.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector("aside ol li", { timeout: 60000 });
await new Promise(r => setTimeout(r, 3000));

// find the seek bar: last child div of player controls area (full-width thin bar)
const bar = await page.evaluateHandle(() => {
  const els = [...document.querySelectorAll("div")];
  const cands = els.filter(e => {
    const r = e.getBoundingClientRect();
    return r.height > 2 && r.height < 14 && r.width > 600 && r.top > 600 && r.top < 780;
  });
  return cands[cands.length - 1] || null;
});
const box = await (await bar.asElement()?.boundingBox()) ?? null;
console.log("seek bar box:", JSON.stringify(box));

async function seekTo(pct, name) {
  if (!box) return console.log("no bar");
  await page.mouse.click(box.x + box.width * pct, box.y + box.height / 2);
  await new Promise(r => setTimeout(r, 1500));
  const t = await page.evaluate(() => [...document.querySelectorAll("span,div")].map(e => e.textContent).find(t => /^\d+:\d\d \/ \d+:\d\d$/.test(t || "")));
  console.log(`${name}: ${t}`);
  await page.screenshot({ path: `/home/user/audit/v-${name}.png` });
}

await seekTo(0.62, "letter");    // ~20892 letter text
await seekTo(0.472, "accident"); // crash aftermath
await seekTo(0.983, "endcard");  // final end card
console.log("errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();

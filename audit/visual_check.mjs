import puppeteer from "puppeteer";

const BASE = "http://127.0.0.1:8901/index.html";
const browser = await puppeteer.launch({
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--force-device-scale-factor=1"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + String(e).slice(0, 300)));

await page.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector("aside ol li", { timeout: 60000 });
await new Promise(r => setTimeout(r, 3000));

const frameOf = () => page.evaluate(() => {
  const t = document.querySelector("main section div [class*='time'], span[class*='time']");
  // fallback: read the player time label
  const label = [...document.querySelectorAll("span,div")].map(e => e.textContent).find(t => /^\d+:\d\d \/ \d+:\d\d$/.test(t || ""));
  return label || "";
});

async function playFor(ms) {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find(x => (x.getAttribute("title") || "").toLowerCase().includes("play") || (x.getAttribute("aria-label") || "").toLowerCase().includes("play"));
    b?.click();
  });
  await new Promise(r => setTimeout(r, ms));
  await page.keyboard.press("Space"); // pause
  await new Promise(r => setTimeout(r, 400));
}

async function gotoScene(i) {
  await page.evaluate(idx => {
    const li = [...document.querySelectorAll("aside ol li")][idx];
    li?.querySelector("button")?.click();
  }, i);
  await new Promise(r => setTimeout(r, 700));
}

// scene 1 open: play 4s → frame ~120 (nurse + ma dialogue #1)
await gotoScene(0); await playFor(4200);
console.log("t after play:", await frameOf());
await page.screenshot({ path: "/home/user/audit/v-01-open-mid.png" });

// scene 7 kitchen: play 3s → mid interrogation
await gotoScene(6); await playFor(3200);
await page.screenshot({ path: "/home/user/audit/v-07-kitchen-mid.png" });

// scene 16 bank: play 2.5s
await gotoScene(15); await playFor(2800);
await page.screenshot({ path: "/home/user/audit/v-16-bank-mid.png" });

// scene 22 discovery letter: scene starts 18765; letter ~20892-21902; play 9s → ~21135
await gotoScene(21); await playFor(9200);
console.log("t after play:", await frameOf());
await page.screenshot({ path: "/home/user/audit/v-22-letter-mid.png" });

// scene 29 reflection end: play 6s → end card region? scene 29 starts 31080; end insert from y(225,.1)... play 8s
await gotoScene(28); await playFor(8200);
await page.screenshot({ path: "/home/user/audit/v-29-end-mid.png" });

// scene 20 accident crash moment: scene starts 15729, hit= unit111 mid ~16043; play 3.5s→ ~15729+105=15834 (bike riding) ; +5.5s → 16374? hmm: play 5s → 15729+150=15879
await gotoScene(19); await playFor(5200);
await page.screenshot({ path: "/home/user/audit/v-20-accident-mid.png" });

console.log("errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();

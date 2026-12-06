import puppeteer from "puppeteer";

const BASE = "http://127.0.0.1:8901/index.html";

const browser = await puppeteer.launch({
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--force-device-scale-factor=1"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });

const errors = [];
page.on("pageerror", e => errors.push({ type: "pageerror", msg: String(e).slice(0, 500) }));
page.on("console", m => {
  if (["error", "warning"].includes(m.type())) errors.push({ type: "console." + m.type(), msg: m.text().slice(0, 400) });
});
page.on("requestfailed", r => {
  const u = r.url();
  if (!u.includes("cloudflareinsights")) errors.push({ type: "requestfailed", msg: `${u} :: ${r.failure()?.errorText}` });
});

await page.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await page.waitForSelector("#root *", { timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));

// probe the player UI structure
const probe = await page.evaluate(() => {
  const root = document.getElementById("root");
  const inputs = [...document.querySelectorAll("input")].map(i => ({ type: i.type, min: i.min, max: i.max, value: i.value, cls: i.className.slice(0, 60) }));
  const btns = [...document.querySelectorAll("button")].map(b => (b.textContent || "").slice(0, 40)).slice(0, 40);
  const hasVideo = !!document.querySelector("video");
  return { inputs, btnCount: btns.length, btns, hasVideo, playerCls: (root.firstElementChild?.querySelector("div[class*='player'], div")?.className || "").slice(0, 80) };
});
console.log("PROBE:", JSON.stringify(probe, null, 1).slice(0, 2200));

// list of scene start frames == storyboard buttons (29 scenes, buttons are the ol > li > button)
const sceneFrames = await page.evaluate(() => {
  const li = [...document.querySelectorAll("aside ol li")];
  return li.length;
});
console.log("storyboard items:", sceneFrames);

// helper: click scene button #i, wait, screenshot
async function gotoScene(i, ms = 700) {
  await page.evaluate(idx => {
    const li = [...document.querySelectorAll("aside ol li")][idx];
    li?.querySelector("button")?.click();
  }, i);
  await new Promise(r => setTimeout(r, ms));
}

const shots = [
  { i: 0, name: "01-open" }, { i: 2, name: "03-work" }, { i: 6, name: "07-kitchen" },
  { i: 15, name: "16-bank" }, { i: 21, name: "22-discovery" }, { i: 27, name: "28-two-books" },
  { i: 28, name: "29-reflection" },
];
for (const s of shots) {
  await gotoScene(s.i, 1200);
  await page.screenshot({ path: `/home/user/audit/shot-${s.name}.png` });
  const nowScene = await page.evaluate(() => document.querySelector("main b")?.textContent || "");
  console.log(`scene ${s.i}: ${nowScene}`);
}

// try seeking via range input if present
const rangeInput = await page.$("input[type=range]");
console.log("range input:", !!rangeInput);
if (rangeInput) {
  const info = await page.evaluate(() => {
    const i = document.querySelector("input[type=range]");
    return { min: i.min, max: i.max, step: i.step, value: i.value };
  });
  console.log("range info:", JSON.stringify(info));
  for (const f of [20892, 21400, 21902, 33600, 33690]) {
    await page.evaluate(fr => {
      const i = document.querySelector("input[type=range]");
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(i, String(fr));
      i.dispatchEvent(new Event("input", { bubbles: true }));
      i.dispatchEvent(new Event("change", { bubbles: true }));
    }, f);
    await new Promise(r => setTimeout(r, 500));
    console.log(`seek to ${f} done`);
  }
  await page.screenshot({ path: "/home/user/audit/shot-letter.png" });
}

// try playing for a few seconds to catch animation-loop errors
await page.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find(x => x.getAttribute("title")?.includes("Play") || x.getAttribute("aria-label")?.includes("Play"));
  b?.click();
});
await new Promise(r => setTimeout(r, 6000));
// pause
await page.keyboard.press("Space");
await new Promise(r => setTimeout(r, 500));

console.log("\nERRORS (" + errors.length + "):");
const seen = new Set();
for (const e of errors) {
  const key = e.msg.slice(0, 120);
  if (seen.has(key)) continue;
  seen.add(key);
  console.log(`- [${e.type}] ${e.msg.slice(0, 300)}`);
}
await browser.close();

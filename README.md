# অপচয়কারী বউ — Remotion 2D Animation

> ২৯ দৃশ্য · ২২৬ বর্ণনা-অংশ · ১৮:৪৩ মিনিট · ১৯২০×১০৮০ · 30fps
> 2D cut-paper style animation — বাংলা ভয়েসওভার + সাবটাইটেল স্পিচ-বাবল + সূক্ষ্ম SFX (রেন্ডার GitHub Actions-এ হয়)।

## এই রিপোজিটরিতে কী আছে

| ফাইল/ফোল্ডার | বর্ণনা |
|---|---|
| `index.html` | ডিপ্লয় করা সিঙ্গেল-ফাইল বিল্ড (Vite + React + Remotion Player, সম্পূর্ণ self-contained) — ব্রাউজারে খুললেই প্লেয়ার চলবে |
| `favicon-light.svg` / `favicon-dark.svg` | প্লেয়ার পেজের ফেভিকন |
| `AUDIT.md` | **পূর্ণ অডিট রিপোর্ট** (বাংলায়) — ১টি HIGH, ৬টি MEDIUM, ৬টি LOW ফাইন্ডিং, ফ্রেম-নম্বর/টাইমকোড + ফিক্স সাজেশনসহ |
| `audit/findings.json` | মেশিন-রিডেবল ফাইন্ডিংস (৯৯টি raw entry) |
| `audit/extract.mjs` | Static validation harness — সিন-ডেটা extract করে টাইমিং/ক্যামেরা/অ্যাক্টর/lip-sync/সাবটাইটেল যাচাই করে |
| `audit/harness_data.mjs` | Extract করা সিন-ডেটার রিপ্লে-বল (generated) |
| `audit/evidence.mjs`, `audit/evidence2.mjs` | নির্দিষ্ট ফাইন্ডিংসের প্রমাণ-সংগ্রাহক |
| `audit/runtime_test.mjs`, `audit/visual_check*.mjs` | Puppeteer রানটাইম/ভিজ্যুয়াল টেস্ট |
| `audit/app_code.js` | বান্ডেল থেকে pretty-print করা অ্যাপ-সেকশন (রেফারেন্স) |
| `audit/screenshots/` | ১৮টি প্রমাণ-স্ক্রিনশট |

## প্রিভিউ দেখা

```bash
# যেকোনো static server দিয়ে:
python3 -m http.server 8000
# তারপর ব্রাউজারে: http://localhost:8000
```

অথবা GitHub Settings → Pages → branch `main` সিলেক্ট করলে সরাসরি সাইট হয়ে যাবে (root `index.html` আছে)।

## গুরুত্বপূর্ণ নোট

- এই রিপো আসল Remotion **সোর্স-প্রজেক্ট না** — ডিপ্লয় করা প্লেয়ার-বান্ডেল + অডিট। UI নিজেই উল্লেখ করে `.github/workflows/render.yml` দিয়ে রেন্ডার হয়; সেই ওয়ার্কফ্লো সোর্স-প্রজেক্টে থাকবে।
- অডিটের ফিক্সগুলো (ক্যামেরা cx, ওয়াক-কীফ্রেম, সাবটাইটেল merge ইত্যাদি) সোর্স প্রজেক্টের সিন-ডেটা ফাইলে বসাতে হবে — `AUDIT.md`-এর "ফিক্স করার প্রায়োরিটি লিস্ট" সেকশনে হুবহু ভ্যালু দেওয়া আছে।

import React, { useMemo, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import { Episode } from "./remotion/Episode";
import { scenes, units, durationInFrames, fps, width, height } from "./remotion/episodeData.js";

const fmt = (frame: number) => {
  const s = Math.floor(frame / fps);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const sceneStart = (i: number) => (i === 0 ? 0 : (units as any[])[scenes[i].u0].s);

type Toggles = { handheld: number; boil: boolean; grain: boolean };

export default function App() {
  const player = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(0);
  const [t, setT] = useState<Toggles>({ handheld: 1, boil: true, grain: true });

  React.useEffect(() => {
    const p = player.current;
    if (!p) return;
    const h = (e: any) => setFrame(e.detail.frame);
    p.addEventListener("frameupdate", h);
    return () => p.removeEventListener("frameupdate", h);
  }, []);

  const current = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < scenes.length; i++) if (frame >= sceneStart(i)) idx = i;
    return idx;
  }, [frame]);

  const toggle = (k: keyof Toggles) =>
    setT((old) => ({ ...old, [k]: typeof old[k] === "boolean" ? !old[k] : old[k] ? 0 : 1 }));

  return (
    <div style={{ minHeight: "100vh", background: "#120d1c", color: "#fff4e0", fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}>
      <header
        style={{
          maxWidth: 1500, margin: "0 auto", display: "flex", flexWrap: "wrap",
          alignItems: "flex-end", justifyContent: "space-between", gap: 16, padding: "32px 24px 20px",
        }}
      >
        <div>
          <p style={{ fontSize: 12, letterSpacing: "0.3em", color: "#e8788a", textTransform: "uppercase" }}>
            Remotion · 2D cut-paper animation · অডিট-ফিক্সড সংস্করণ
          </p>
          <h1 style={{ margin: "4px 0 0", fontSize: 48, fontWeight: 700, color: "#ffe6b5" }}>অপচয়কারী বউ</h1>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "#d9c9b0", maxWidth: 640 }}>
            {scenes.length} দৃশ্য · {units.length} বর্ণনা-অংশ · {fmt(durationInFrames)} মিনিট · বাংলা ভয়েসওভার যুক্ত (frame-aligned)।
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, fontSize: 14 }}>
          <button onClick={() => toggle("boil")} style={btn(t.boil)}>লাইন বয়েল</button>
          <button onClick={() => toggle("grain")} style={btn(t.grain)}>গ্রেইন</button>
          <button onClick={() => toggle("handheld")} style={btn(!!t.handheld)}>হ্যান্ডহেল্ড ক্যামেরা</button>
        </div>
      </header>

      <main style={{ maxWidth: 1500, margin: "0 auto", display: "grid", gap: 24, padding: "0 24px 64px", gridTemplateColumns: "minmax(0,1fr) 380px" }}>
        <section>
          <div style={{ overflow: "hidden", borderRadius: 16, border: "4px solid #2b1d33", background: "#000", boxShadow: "10px 14px 0 rgba(232,120,138,0.25)" }}>
            <Player
              ref={player}
              component={Episode}
              inputProps={t}
              durationInFrames={durationInFrames}
              compositionWidth={width}
              compositionHeight={height}
              fps={fps}
              controls
              clickToPlay
              acknowledgeRemotionLicense
              style={{ width: "100%", aspectRatio: `${width} / ${height}` }}
            />
          </div>
          <div style={{ marginTop: 16, borderRadius: 12, background: "rgba(255,255,255,0.05)", padding: 16, fontSize: 14, lineHeight: 1.7, color: "#d9c9b0" }}>
            <b style={{ color: "#ffe6b5" }}>
              এখন চলছে: {scenes[current].name} ({fmt(sceneStart(current))} – {fmt(current === scenes.length - 1 ? durationInFrames : sceneStart(current + 1))})
            </b>
            <p style={{ margin: "8px 0 0" }}>
              পূর্ণ ভিডিও (১০৮০p, ৩০fps, ভয়েসওভার সহ) রেন্ডার হয় GitHub Actions-এ — <code>.github/workflows/render.yml</code>। ফলাফল Actions artifact ও Release হিসেবে পাওয়া যায়।
            </p>
          </div>
        </section>

        <aside style={{ maxHeight: "78vh", overflowY: "auto", borderRadius: 16, background: "rgba(255,255,255,0.05)", padding: 12 }}>
          <h2 style={{ margin: "4px 0 8px", padding: "0 8px", fontSize: 18, color: "#ffe6b5" }}>স্টোরিবোর্ড</h2>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {scenes.map((sc: any, i: number) => (
              <li key={sc.id}>
                <button
                  onClick={() => player.current?.seekTo(sceneStart(i))}
                  style={{
                    width: "100%", textAlign: "left", borderRadius: 12, padding: "8px 12px", cursor: "pointer",
                    border: `1px solid ${i === current ? "#e8788a" : "rgba(255,255,255,0.1)"}`,
                    background: i === current ? "rgba(232,120,138,0.15)" : "transparent", color: "#fff4e0",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontWeight: 600 }}>{i + 1}. {sc.name}</span>
                    <span style={{ fontSize: 12, color: "#c9b9a0", flexShrink: 0 }}>{fmt(sceneStart(i))}</span>
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#bfae95" }}>
                    {sc.bg}{sc.variant ? `/${sc.variant}` : ""} · {sc.actors.length} চরিত্র · ক্যামেরা {sc.cam.length} কী
                  </div>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </main>
    </div>
  );
}

const btn = (on: boolean | number): React.CSSProperties => ({
  borderRadius: 999, padding: "6px 16px", cursor: "pointer", fontSize: 14,
  border: `1px solid ${on ? "#e8788a" : "rgba(255,255,255,0.2)"}`,
  background: on ? "rgba(232,120,138,0.2)" : "transparent",
  color: on ? "#fff4e0" : "#c9b9a0",
});

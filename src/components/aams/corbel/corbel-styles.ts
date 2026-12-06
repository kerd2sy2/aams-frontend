export type CorbelPalette = 'aams' | 'pastel' | 'ocean' | 'sage' | 'mono';
export type CorbelTheme = 'light' | 'dark';

export const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const CORBEL_PALETTES: { id: CorbelPalette; label: string; sw: string[] }[] = [
  { id: 'aams', label: 'AAMS', sw: ['#e15200', '#ff8d4c', '#ffe2ce', '#141416'] },
  { id: 'pastel', label: 'Pastel', sw: ['#a9d2f1', '#a7e1ca', '#f1e08f', '#f6b4a3'] },
  { id: 'ocean', label: 'Ocean', sw: ['#173f5f', '#9fcbef', '#9fdce0', '#8fc6d6'] },
  { id: 'sage', label: 'Sage', sw: ['#234a3a', '#bfe0c4', '#ece2a8', '#e9c9a7'] },
  { id: 'mono', label: 'Mono', sw: ['#121212', '#ffffff', '#e2e2de', '#a6a6a1'] }
];

export const fillY = (v: number, max: number) =>
  max <= 0 ? 100 : (1 - Math.min(1, v / max)) * 100;

export const CORBEL_STYLE = `
.cb{
  --cb-bg:transparent;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#bfe6d6;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.68);--cb-glass-2:rgba(255,255,255,.82);--cb-glass-3:rgba(255,255,255,.94);--cb-rim:rgba(20,32,42,.08);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.55);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.75) inset,0 20px 44px -28px rgba(28,60,82,.22);
  --cb-shadow-pop:0 20px 50px -18px rgba(20,40,56,.28),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#2a6f9a;--cb-primary-2:#8ec3ea;--cb-primary-ink:#1d5578;--cb-primary-soft:#d6e8f5;
  --cb-pill:#14202a;--cb-on-pill:#f3f7f8;
  --cb-sky:#a9d2f1;--cb-mint:#a7e1ca;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-oc-1:#a9d2f1;--cb-oc-2:#a7e1ca;--cb-oc-3:#f1e08f;
  --cb-c1:#2a6f9a;--cb-c2:#8ec3ea;--cb-c3:#2f9a7e;--cb-c4:#df7659;--cb-c5:#cf9426;
  --cb-hatch:rgba(42,111,154,.22);--cb-hatch-bg:rgba(42,111,154,.05);
  --cb-up:#22735c;--cb-up-soft:#d5eee4;--cb-down:#b1412a;--cb-down-soft:#f8e1da;
  --cb-sea:#1b6e78;--cb-sea-soft:#d3ecee;
  color:var(--cb-text);font-variant-numeric:tabular-nums;
}
.cb[data-theme="dark"]{
  --cb-mesh-a:rgba(70,140,200,.24);--cb-mesh-b:rgba(46,160,128,.18);--cb-mesh-c:rgba(230,120,95,.12);
  --cb-glass:rgba(255,255,255,.045);--cb-glass-2:rgba(255,255,255,.08);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.09);
  --cb-float:#1a242b;--cb-surface:#172129;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.07);--cb-line:rgba(255,255,255,.09);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#e8eef1;--cb-muted:#a7b3bb;--cb-faint:#8d9aa3;
  --cb-primary:#79b6e3;--cb-primary-2:#a9d2f1;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.15);
  --cb-pill:#e8eef1;--cb-on-pill:#0f171c;--cb-ocean:#24597a;
  --cb-c1:#79b6e3;--cb-c2:#b8daf3;--cb-c3:#5fcaa8;--cb-c4:#f09a82;--cb-c5:#e7b552;
  --cb-hatch:rgba(140,195,235,.26);--cb-hatch-bg:rgba(140,195,235,.06);
  --cb-up:#6fd3b0;--cb-up-soft:rgba(111,211,176,.14);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.14);
  --cb-sea:#6ccbd3;--cb-sea-soft:rgba(108,203,211,.14);
}
.cb[data-palette="aams"]{
  --cb-mesh-a:rgba(255,141,76,.32);--cb-mesh-b:rgba(255,226,206,.65);--cb-mesh-c:rgba(225,82,0,.16);
  --cb-primary:#e15200;--cb-primary-2:#ff8d4c;--cb-primary-ink:#c2410c;--cb-primary-soft:#ffe2ce;
  --cb-pill:#e15200;--cb-on-pill:#ffffff;
  --cb-sky:#ffe2ce;--cb-mint:#d1fae5;--cb-lemon:#fef3c7;--cb-coral:#ffedd5;
  --cb-ocean:#181210;--cb-oc-1:#ff8d4c;--cb-oc-2:#e15200;--cb-oc-3:#fde047;
  --cb-c1:#e15200;--cb-c2:#ff8d4c;--cb-c3:#10b981;--cb-c4:#f59e0b;--cb-c5:#0ea5e9;
  --cb-hatch:rgba(225,82,0,.22);--cb-hatch-bg:rgba(225,82,0,.05);
  --cb-sea:#c2410c;--cb-sea-soft:#ffedd5;
}
.cb[data-palette="aams"][data-theme="dark"]{
  --cb-mesh-a:rgba(225,82,0,.24);--cb-mesh-b:rgba(255,141,76,.14);--cb-mesh-c:rgba(225,82,0,.12);
  --cb-glass:#141416;--cb-glass-2:#1c1c1f;--cb-glass-3:#242428;--cb-rim:#26262a;
  --cb-primary:#ff8d4c;--cb-primary-2:#ffb07c;--cb-primary-ink:#ff8d4c;--cb-primary-soft:rgba(225,82,0,.2);
  --cb-pill:#e15200;--cb-on-pill:#ffffff;
  --cb-sky:#ffcfb0;--cb-mint:#a7f3d0;--cb-lemon:#fde68a;--cb-coral:#fed7aa;
  --cb-ocean:#141110;--cb-oc-1:#ff8d4c;--cb-oc-2:#e15200;--cb-oc-3:#fde047;
  --cb-c1:#ff8d4c;--cb-c2:#e15200;--cb-c3:#34d399;--cb-c4:#fbbf24;--cb-c5:#38bdf8;
  --cb-hatch:rgba(255,141,76,.26);--cb-hatch-bg:rgba(225,82,0,.08);
  --cb-sea:#ff8d4c;--cb-sea-soft:rgba(225,82,0,.2);
}
.cb[data-palette="mono"]{
  --cb-mesh-a:#e1e1de;--cb-mesh-b:#f4f4f1;--cb-mesh-c:#e6e6e3;
  --cb-primary:#121212;--cb-primary-2:#a3a39e;--cb-primary-ink:#121212;--cb-primary-soft:#e4e4e1;
  --cb-pill:#121212;--cb-on-pill:#f6f6f4;
  --cb-sky:#121212;--cb-mint:#ffffff;--cb-lemon:#e2e2de;--cb-coral:#d2d2cd;
  --cb-ocean:#121212;--cb-oc-1:#ffffff;--cb-oc-2:#8e8e89;--cb-oc-3:#cfcfca;
  --cb-c1:#121212;--cb-c2:#b4b4af;--cb-c3:#6a6a66;--cb-c4:#8e8e89;--cb-c5:#c8c8c3;
  --cb-hatch:rgba(0,0,0,.16);--cb-hatch-bg:rgba(0,0,0,.035);
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-mesh-a:rgba(255,255,255,.05);--cb-mesh-b:rgba(255,255,255,.025);--cb-mesh-c:rgba(255,255,255,.035);
  --cb-primary:#ededeb;--cb-primary-2:#6c6c68;--cb-primary-ink:#ffffff;--cb-primary-soft:rgba(255,255,255,.1);
  --cb-pill:#ededeb;--cb-on-pill:#111111;
  --cb-sky:#f0f0ee;--cb-mint:#d6d6d2;--cb-lemon:#c2c2bd;--cb-coral:#ababa6;--cb-ocean:#222222;
  --cb-c1:#ededeb;--cb-c2:#6c6c68;--cb-c3:#a9a9a5;--cb-c4:#8e8e8a;--cb-c5:#c4c4bf;
  --cb-hatch:rgba(255,255,255,.2);--cb-hatch-bg:rgba(255,255,255,.04);
}
.cb[data-palette="ocean"]{
  --cb-mesh-a:#b4d3ef;--cb-mesh-b:#b6e2e6;--cb-mesh-c:#cfe0f3;
  --cb-sky:#9fcbef;--cb-mint:#9fdce0;--cb-lemon:#cfe3f5;--cb-coral:#8fc6d6;
  --cb-ocean:#173f5f;--cb-oc-1:#9fcbef;--cb-oc-2:#9fdce0;--cb-oc-3:#ffffff;
}
.cb[data-palette="ocean"][data-theme="dark"]{
  --cb-mesh-a:rgba(60,130,200,.28);--cb-mesh-b:rgba(40,160,170,.2);--cb-mesh-c:rgba(90,140,210,.14);
  --cb-ocean:#1e4c70;
}
.cb[data-palette="sage"]{
  --cb-mesh-a:#cfe3c8;--cb-mesh-b:#e6e2c6;--cb-mesh-c:#c9e2d6;
  --cb-primary:#2f6b4f;--cb-primary-2:#9ccdb2;--cb-primary-ink:#245640;--cb-primary-soft:#dcede3;
  --cb-sky:#bfe0c4;--cb-mint:#a9dcc6;--cb-lemon:#ece2a8;--cb-coral:#e9c9a7;
  --cb-ocean:#234a3a;--cb-oc-1:#bfe0c4;--cb-oc-2:#ece2a8;--cb-oc-3:#ffffff;
  --cb-c1:#2f6b4f;--cb-c2:#9ccdb2;--cb-c3:#5c9a3e;--cb-c4:#d0864f;--cb-c5:#c79a2a;
  --cb-hatch:rgba(47,107,79,.22);--cb-hatch-bg:rgba(47,107,79,.05);
}
.cb[data-palette="sage"][data-theme="dark"]{
  --cb-mesh-a:rgba(80,160,110,.22);--cb-mesh-b:rgba(200,180,90,.12);--cb-mesh-c:rgba(60,150,130,.16);
  --cb-primary:#8fd1ad;--cb-primary-2:#b9e3c8;--cb-primary-ink:#b9e3c8;--cb-primary-soft:rgba(143,209,173,.15);--cb-ocean:#2a5845;
  --cb-c1:#8fd1ad;--cb-c2:#c9e8d3;--cb-c3:#a6d36f;--cb-c4:#f0a576;--cb-c5:#e7c159;
  --cb-hatch:rgba(150,215,175,.26);--cb-hatch-bg:rgba(150,215,175,.06);
}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow);backdrop-filter:blur(12px)}
.cb-well{background:var(--cb-well)}
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.78);--cb-faint:rgba(20,32,42,.7);
  --cb-well:rgba(20,32,42,.09);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.2);
  --cb-surface:rgba(255,255,255,.72);--cb-primary:#14202a;--cb-primary-ink:#14202a;
  --cb-c1:#14202a;--cb-c2:rgba(20,32,42,.32);--cb-c3:#14202a;
  color:var(--cb-text);border-radius:22px;box-shadow:0 12px 30px -18px rgba(20,32,42,.22);
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb-ocean,.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f3f7f8;--cb-muted:rgba(243,247,248,.8);--cb-faint:rgba(243,247,248,.7);
  --cb-well:rgba(255,255,255,.14);--cb-line:rgba(255,255,255,.16);--cb-line-2:rgba(255,255,255,.26);
  --cb-surface:var(--cb-ocean);--cb-primary:#f3f7f8;--cb-primary-ink:#f3f7f8;
  --cb-c1:var(--cb-oc-1);--cb-c2:var(--cb-oc-2);--cb-c4:var(--cb-oc-3);
  color:var(--cb-text);
}
.cb-ocean{background:var(--cb-ocean);border-radius:22px;box-shadow:0 18px 40px -22px rgba(15,35,50,.45)}
.cb-hatch{background:repeating-linear-gradient(-45deg,var(--cb-hatch) 0 2px,transparent 2px 7px),var(--cb-hatch-bg)}
.cb-lens{background:linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary) 42%,var(--cb-primary-ink));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.cb-tip{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-pop)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;padding:0 15px;border-radius:999px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13px;white-space:nowrap;transition:background-color .2s,color .2s;cursor:pointer}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{opacity:.9}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.cb-ping::after{animation:none}}
`;

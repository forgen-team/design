// 임계 보정: "같은 프리셋 미세 변형 쌍" 분포와 "공개 시스템 쌍" 분포를 재서 하한을 고른다.
import { ANCHORS } from "./anchors.mjs";
import { distance, distanceOf, colorDistance, paletteOf } from "./distance.mjs";
import { generate } from "./generate.mjs";
import { hexToOklch, oklchToHex } from "./color.mjs";

const NEXT = { muted: "balanced", balanced: "vivid", vivid: "balanced", soft: "standard", standard: "high", high: "standard", none: "faint", faint: "tinted", tinted: "faint" };

/** 고정 색(accent.pin)을 색상각 dh 만큼 돌리고 채도를 k 배 한 것 */
function shiftPin(pin, dh, k) {
  const move = (hex) => { const c = hexToOklch(hex); return oklchToHex({ L: c.L, C: c.C * k, h: (c.h + dh + 360) % 360 }); };
  return { light: move(pin.light), dark: move(pin.dark) };
}

/** 한 손잡이만 한 칸 움직인 변형들(색상각 ±8°, 채도·대비·틴트 한 단계). 고정 색이면 그 색을 같은 만큼 움직인다 */
export function microVariants(p) {
  const pin = p.accent.pin;
  const accentStep = pin
    ? [shiftPin(pin, 8, 1), shiftPin(pin, -8, 1), shiftPin(pin, 0, 1.5)].map((x) => ({ ...p, accent: { ...p.accent, pin: x } }))
    : [
      { ...p, accent: { ...p.accent, hue: (p.accent.hue + 8) % 360 } },
      { ...p, accent: { ...p.accent, hue: (p.accent.hue + 352) % 360 } },
      { ...p, accent: { ...p.accent, chroma: NEXT[p.accent.chroma] } },
    ];
  return [
    ...accentStep,
    { ...p, contrast: NEXT[p.contrast] },
    { ...p, neutral: { ...p.neutral, tint: NEXT[p.neutral?.tint ?? "faint"] } },
  ];
}

const quantile = (xs, q) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))];
};

export function calibrate(presets) {
  const micro = Object.values(presets).flatMap((p) => microVariants(p).map((v) => distanceOf(p, v).total));
  const pal = (x) => paletteOf(generate(x));
  const microColor = Object.values(presets).flatMap((p) => microVariants(p).map((v) => colorDistance(pal(p), pal(v))));
  const pub = Object.values(ANCHORS.public);
  const publicPairs = [];
  const publicColor = [];
  for (let i = 0; i < pub.length; i++) {
    for (let j = i + 1; j < pub.length; j++) {
      publicPairs.push(distance(pub[i], pub[j]).total);
      publicColor.push(colorDistance(pub[i], pub[j]));
    }
  }
  const colorP95 = quantile(microColor, 0.95);
  const colorP10 = quantile(publicColor, 0.1);
  const microP95 = quantile(micro, 0.95);
  const publicP10 = quantile(publicPairs, 0.1);
  return {
    micro: { n: micro.length, max: Math.max(...micro), p95: microP95 },
    public: { n: publicPairs.length, min: Math.min(...publicPairs), p10: publicP10, median: quantile(publicPairs, 0.5) },
    threshold: Math.round(((microP95 + publicP10) / 2) * 10) / 10,
    overlap: microP95 >= publicP10,
    color: { microP95: Math.round(colorP95 * 100) / 100, publicP10: Math.round(colorP10 * 100) / 100, threshold: Math.round(((colorP95 + colorP10) / 2) * 10) / 10, overlap: colorP95 >= colorP10 },
  };
}

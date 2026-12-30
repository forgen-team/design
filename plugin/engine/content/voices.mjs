// 말투 프리셋. 톤 4차원은 NN/g "Four Dimensions of Tone of Voice" 의 축을 따른다(+ 쪽이 각각 유쾌·친근·거침없음·열정).
// 극단(±2) 금지라 값은 −1·0·+1. 프리셋 쌍은 톤 L1 거리 ≥ 3 이거나 문체가 달라야 한다.
export const TONE_AXES = ["funny", "casual", "irreverent", "enthusiastic"];

export const VOICE_DEFS = {
  "plain-friendly": {
    label: "쉽고 담백한 해요체(기본)",
    register: "haeyo",
    tone: { funny: -1, casual: 0, irreverent: -1, enthusiastic: -1 },
    toneWords: ["쉬운", "사실만", "짧은"],
    antiToneWords: ["들뜬", "아부", "모호한"],
  },
  "clear-formal": {
    label: "분명한 합쇼체(공공·금융·B2B)",
    register: "hamnida",
    tone: { funny: -1, casual: -1, irreverent: -1, enthusiastic: -1 },
    toneWords: ["정확한", "공손한", "단정한"],
    antiToneWords: ["가벼운", "구어", "감탄"],
  },
  "terse-pro": {
    label: "짧은 명사형(전문가 도구)",
    register: "noun",
    tone: { funny: -1, casual: 0, irreverent: 0, enthusiastic: -1 },
    toneWords: ["간결", "정보 밀도", "기술 용어 허용"],
    antiToneWords: ["설명조", "인사말", "감정"],
  },
  "warm-support": {
    label: "다정한 해요체(소비자·학습)",
    register: "haeyo",
    tone: { funny: 0, casual: 1, irreverent: -1, enthusiastic: 1 },
    toneWords: ["다정한", "격려", "다음 걸음"],
    antiToneWords: ["유치한", "과장", "죄책감 유발"],
  },
};

export function toneDistance(a, b) {
  return TONE_AXES.reduce((sum, k) => sum + Math.abs(VOICE_DEFS[a].tone[k] - VOICE_DEFS[b].tone[k]), 0);
}

/** 말투끼리의 거리 조건: 모든 쌍이 L1 ≥ 3 이거나 문체가 다르다 */
export function voicePairs() {
  const ids = Object.keys(VOICE_DEFS);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      const distance = toneDistance(a, b);
      const registerDiffers = VOICE_DEFS[a].register !== VOICE_DEFS[b].register;
      out.push({ a, b, distance, registerDiffers, ok: distance >= 3 || registerDiffers });
    }
  }
  return out;
}

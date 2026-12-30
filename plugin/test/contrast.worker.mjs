import { parentPort, workerData } from "node:worker_threads";
import { generate, checkContrast } from "../engine/identity/index.mjs";

let count = 0;
let fails = 0;
for (let hue = workerData.part * 15; hue < 360; hue += 15 * workerData.parts)
  for (const chroma of ["muted", "balanced", "vivid"])
    for (const contrast of ["soft", "standard", "high"])
      for (const tint of ["none", "faint", "tinted", "paper"])
        for (const surface of ["line", "mixed", "fill", "rule"])
          for (const scope of ["minimal", "standard"]) {
            count++;
            fails += checkContrast(generate({ accent: { hue, chroma, scope }, contrast, surface, neutral: { tint } })).length;
          }
parentPort.postMessage({ count, fails });

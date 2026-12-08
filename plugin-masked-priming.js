/* Одна проба маскированного прайминга:
     маска (#####) -> прайм -> маска -> целевой стимул (до ответа z / m)
   Длительности отсчитываются по кадрам (requestAnimationFrame), а не по setTimeout,
   поэтому прайм 50 мс = 3 кадра при 60 Гц; реальные длительности пишутся в данные.
   Клавиши определяются по физической позиции (KeyZ / KeyM), т.е. работают и на русской раскладке. */
var jsPsychMaskedPriming = (function (jspsych) {
  "use strict";
  const info = {
    name: "masked-priming",
    parameters: {
      target: { type: jspsych.ParameterType.STRING, default: undefined },
      prime: { type: jspsych.ParameterType.STRING, default: undefined },
      correct_answer: { type: jspsych.ParameterType.STRING, default: undefined }, // "z" | "m"
      mask: { type: jspsych.ParameterType.STRING, default: "#####" },
      mask_ms: { type: jspsych.ParameterType.INT, default: 500 },
      prime_ms: { type: jspsych.ParameterType.INT, default: 50 },
      prime_color: { type: jspsych.ParameterType.STRING, default: "#000" },
      iti_ms: { type: jspsych.ParameterType.INT, default: 0 },
      key_hint: { type: jspsych.ParameterType.HTML_STRING, default: "" },
    },
  };

  class MaskedPrimingPlugin {
    constructor(jsPsych) { this.jsPsych = jsPsych; }

    trial(display_element, trial) {
      display_element.innerHTML =
        '<div class="mp-wrap"><div class="mp-stim" id="mp-stim"></div>' +
        (trial.key_hint ? '<div class="mp-hint">' + trial.key_hint + "</div>" : "") + "</div>";
      const stim = display_element.querySelector("#mp-stim");
      const raf = () => new Promise((res) => requestAnimationFrame(res));

      // Показать текст на ms миллисекунд (по кадрам). Возвращает время первого кадра показа и кадра смены.
      const showFor = async (text, ms, color) => {
        stim.style.color = color || "";
        stim.textContent = text;
        const onset = await raf();
        let t;
        do { t = await raf(); } while (t - onset < ms - 5);
        return { onset, offset: t };
      };

      const waitKey = () =>
        new Promise((resolve) => {
          const h = (e) => {
            if (e.repeat) return;
            let key = null;
            if (e.code === "KeyZ") key = "z";
            else if (e.code === "KeyM") key = "m";
            if (!key) return;
            e.preventDefault();
            document.removeEventListener("keydown", h);
            const ts = e.timeStamp > 0 && e.timeStamp <= performance.now() + 1 ? e.timeStamp : performance.now();
            resolve({ key, ts });
          };
          document.addEventListener("keydown", h);
        });

      (async () => {
        const m1 = await showFor(trial.mask, trial.mask_ms);
        const pr = await showFor(trial.prime, trial.prime_ms, trial.prime_color);
        const m2 = await showFor(trial.mask, trial.mask_ms);

        stim.style.color = "";
        stim.textContent = trial.target;
        const tOnset = await raf();            // кадр, на котором появился целевой стимул
        const { key, ts } = await waitKey();
        const rt = Math.round((ts - tOnset) * 10) / 10;

        stim.textContent = "";
        if (trial.iti_ms > 0) await new Promise((r) => setTimeout(r, trial.iti_ms));
        display_element.innerHTML = "";

        this.jsPsych.finishTrial({
          target: trial.target,
          prime: trial.prime,
          correct_answer: trial.correct_answer,
          response: key,
          correct: key === trial.correct_answer,
          rt: rt,
          mask1_actual_ms: Math.round((m1.offset - m1.onset) * 10) / 10,
          prime_actual_ms: Math.round((pr.offset - pr.onset) * 10) / 10,
          mask2_actual_ms: Math.round((m2.offset - m2.onset) * 10) / 10,
        });
      })();
    }
  }
  MaskedPrimingPlugin.info = info;
  return MaskedPrimingPlugin;
})(jsPsychModule);

/* Простая текстовая страница: продолжение по пробелу / клику мышкой / заданным клавишам.
   advance_keys: [] и allow_click: false -> страница не закрывается (финальный экран). */
var jsPsychPage = (function (jspsych) {
  "use strict";
  const info = {
    name: "page",
    parameters: {
      html: { type: jspsych.ParameterType.HTML_STRING, default: undefined },
      advance_keys: { type: jspsych.ParameterType.STRING, default: [" "], array: true },
      allow_click: { type: jspsych.ParameterType.BOOL, default: true },
      click_selector: { type: jspsych.ParameterType.STRING, default: null }, // если задан: клик только по этому элементу
      min_display_ms: { type: jspsych.ParameterType.INT, default: 400 },     // защита от случайного двойного нажатия
    },
  };

  class PagePlugin {
    constructor(jsPsych) { this.jsPsych = jsPsych; }

    trial(display_element, trial) {
      display_element.innerHTML = trial.html;
      const t0 = performance.now();
      const keys = (trial.advance_keys || []).map((k) => (k === "space" ? " " : String(k).toLowerCase()));

      const finish = (how, key) => {
        if (performance.now() - t0 < trial.min_display_ms) return;
        document.removeEventListener("keydown", onKey);
        display_element.removeEventListener("click", onClick);
        display_element.innerHTML = "";
        this.jsPsych.finishTrial({ rt: Math.round(performance.now() - t0), advanced_by: how, key: key || null });
      };
      const onKey = (e) => {
        if (e.repeat) return;
        let k = e.key.toLowerCase();
        if (e.code === "KeyZ") k = "z";            // не зависит от раскладки
        if (e.code === "KeyM") k = "m";
        if (keys.includes(k)) { e.preventDefault(); finish("key", k); }
      };
      const onClick = (e) => {
        if (!trial.allow_click) return;
        if (trial.click_selector && !e.target.closest(trial.click_selector)) return;
        finish("click");
      };
      document.addEventListener("keydown", onKey);
      display_element.addEventListener("click", onClick);
    }
  }
  PagePlugin.info = info;
  return PagePlugin;
})(jsPsychModule);

/* Основной сценарий эксперимента:
   согласие -> инструкция -> тренировка (4 пробы; при ошибках >= 50% инструкция заново)
   -> основной протокол (1 из 3) -> сохранение данных -> страница благодарности */

const jsPsych = initJsPsych({});

// ---------- служебное ----------
const params = new URLSearchParams(window.location.search);
const participantId = params.get("pid") || jsPsych.randomization.randomID(8);

// Протокол назначается после согласия (см. assignTrial); пока не известен
let protocolId = null;
let protocolSource = "";

jsPsych.data.addProperties({
  participant_id: participantId,
  prime_ms_setting: CONFIG.PRIME_MS,
  screen: window.screen.width + "x" + window.screen.height,
  date: new Date().toLocaleDateString("sv-SE"), // только дата, ГГГГ-ММ-ДД
});

const applyCase = (s, mode) => (mode === "lower" ? s.toLowerCase() : mode === "upper" ? s.toUpperCase() : s);
const nl2br = (s) => s.replace(/\n/g, "<br>");

// ---------- страницы ----------
const page = (body, hint, extra = {}) => ({
  type: jsPsychPage,
  html: `<div class="page">${body}${hint ? `<div class="hint">${hint}</div>` : ""}</div>`,
  ...extra,
});
const HINT_NEXT = "(нажмите пробел или кликните мышкой, чтобы продолжить)";

// ---------- 1. информированное согласие (по частям) ----------
const consentParts = [
  `<h2>Информированное согласие на участие в научном исследовании</h2>
   <p>Пожалуйста, прочитайте внимательно текст ниже.</p>`,

  `<h3>1. Процедура проведения</h3>
   <p>Эксперимент проходит на компьютере, займет примерно 15-20 минут и состоит из заданий на скорость реакции:</p>
   <p>1) на экране будут появляться наборы букв.<br>
   2) ваша задача — как можно быстрее и точнее определить, является ли предъявленная цепочка букв реально существующим словом русского языка или вымышленным набором букв (псевдословом), нажимая клавиши "z" для реального слова и "m" для псевдослов (на английской раскладке).</p>
   <p>Перед началом основной части вы пройдете короткую тренировку, чтобы привыкнуть к формату заданий (там же будет еще одна инструкция).</p>`,

  `<h3>2. Добровольность участия и право на отказ</h3>
   <p>Ваше участие является полностью добровольным. Вы можете отказаться от участия в любой момент и без объяснения причин, просто закрыв вкладку браузера. Отказ не повлечет за собой никаких негативных последствий. При желании вы также можете запросить удаление ваших данных после завершения эксперимента, связавшись с исследователем по указанному выше адресу и назвав свой индивидуальный код участника.</p>`,

  `<h3>3. Конфиденциальность и обработка данных</h3>
   <p>Все собранные данные строго конфиденциальны и обрабатываются в обезличенном (анонимном) виде. Ваше имя, контактные данные и IP-адрес не сохраняются вместе с результатами теста — вместо этого вашим ответам присваивается случайный идентификационный номер. Результаты исследования будут использоваться исключительно в научных целях и публиковаться только в обобщенном виде.</p>`,

  `<h3>4. Возможные риски и вознаграждение</h3>
   <p>Участие в исследовании не связано с рисками, превышающими уровень повседневной нагрузки при работе за компьютером. Однако, поскольку эксперимент требует концентрации внимания и включает быструю смену стимулов на экране, он не рекомендуется лицам с заболеваниями, способными обостриться при зрительной или когнитивной нагрузке (например, мигрень, эпилепсия, повышенная утомляемость глаз). Если во время прохождения теста вы почувствуете дискомфорт, вы можете немедленно прекратить участие без каких-либо негативных последствий.</p>`,

  `<h3>5. Контакты и дебрифинг</h3>
   <p>Если у вас возникнут вопросы об исследовании до или после его прохождения, вы можете связаться с руководителем исследования (контакт в сопроводительном сообщении). После завершения сбора данных мы с радостью расскажем вам о точных задачах и гипотезах этого эксперимента, если вы напишете нам.</p>`,
];

const consentTimeline = consentParts.map((html, i) =>
  page(`<div class="progress">${i + 1} / ${consentParts.length + 1}</div>${html}`, HINT_NEXT)
);

consentTimeline.push({
  type: jsPsychPage,
  advance_keys: ["z"],
  allow_click: true,
  click_selector: ".agree-btn",
  html: `<div class="page">
    <div class="progress">${consentParts.length + 1} / ${consentParts.length + 1}</div>
    <p>Нажимая кнопку «Я согласен (клавиша "z") / Начать эксперимент», вы подтверждаете, что:</p>
    <p>1. Вам исполнилось 18 лет;<br>
    2. Русский язык является для вас родным;<br>
    3. У вас отсутствуют неврологические, психические или офтальмологические заболевания (включая светочувствительную эпилепсию и тяжелые нарушения зрения), которые могут обостриться при длительной работе за экраном компьютера и быстрой смене визуальных стимулов;<br>
    4. Вы внимательно прочитали информацию выше, понимаете условия участия и добровольно соглашаетесь принять участие в исследовании.</p>
    <p><b>При условии несогласия закройте вкладку.</b></p>
    <button class="agree-btn">Я согласен (клавиша "z") / Начать эксперимент</button>
  </div>`,
});

// ---------- 2. инструкция ----------
const instruction = page(
  `<h2>Инструкция</h2>
   <p>Эксперимент проходит на компьютере, займет примерно 15-20 минут и состоит из заданий на скорость реакции:</p>
   <p>1) на экране будут появляться наборы букв.<br>
   2) ваша задача — как можно быстрее и точнее определить, является ли предъявленная цепочка букв реально существующим словом русского языка или вымышленным набором букв (псевдословом), нажимая клавиши <b>"z"</b> для реального слова и <b>"m"</b> для псевдослов (на английской раскладке).</p>
   <p>Сначала вы пройдёте тест системы из 4 заданий.</p>`,
  "(нажмите пробел или кликните мышкой, чтобы начать тест)"
);

// ---------- проба ----------
// Маска должна быть не короче самого длинного прайма, иначе края прайма видны
const ALL_PRIMES = [
  ...STIMULI.practice,
  ...Object.values(STIMULI.protocols).flat(),
].map((r) => r.prime);
const MASK = CONFIG.MASK === "auto" ? "#".repeat(Math.max(...ALL_PRIMES.map((p) => p.length))) : CONFIG.MASK;

const KEY_HINT = CONFIG.SHOW_KEY_HINT ? "z — реальное слово &nbsp;&nbsp;|&nbsp;&nbsp; m — псевдослово" : "";

function makeTrials(rows, phase) {
  return rows.map((r) => ({
    type: jsPsychMaskedPriming,
    target: applyCase(r.target, CONFIG.TARGET_CASE),
    prime: applyCase(r.prime, CONFIG.PRIME_CASE),
    correct_answer: r.correct_answer,
    mask: MASK,
    mask_ms: CONFIG.MASK_MS,
    prime_ms: CONFIG.PRIME_MS,
    prime_color: CONFIG.PRIME_COLOR,
    iti_ms: CONFIG.ITI_MS,
    key_hint: KEY_HINT,
    data: {
      phase: phase,
      trial_id: r.trial_id,
      stimul_id: r.stimul_id,
      condition: r.condition,
      prime_type: r.prime_type,
    },
    on_finish: (d) => {
      d.protocol = protocolId;
      d.protocol_source = protocolSource;
      if (phase === "practice") d.practice_attempt = practiceAttempt;
    },
  }));
}

// ---------- назначение протокола (поровну между протоколами) ----------
// Запрашивает у Google-скрипта протокол, который назначали реже всего.
// Если сервер недоступен или SHEETS_URL пуст, протокол выбирается случайно.
async function pickProtocol() {
  const fromUrl = params.get("protocol");
  if (fromUrl && STIMULI.protocols[fromUrl]) return { id: fromUrl, source: "url" };

  if (CONFIG.SHEETS_URL) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch(
        CONFIG.SHEETS_URL + "?action=assign&pid=" + encodeURIComponent(participantId),
        { signal: ctrl.signal }
      );
      clearTimeout(timer);
      const j = await r.json();
      if (j && STIMULI.protocols[String(j.protocol)]) return { id: String(j.protocol), source: "server" };
    } catch (err) {
      console.warn("Не удалось получить протокол с сервера, выбираем случайно:", err);
    }
  }
  return { id: jsPsych.randomization.sampleWithoutReplacement(CONFIG.PROTOCOLS, 1)[0], source: "random" };
}

class AssignProtocolPlugin {
  constructor(jsPsych) { this.jsPsych = jsPsych; }
  trial(display_element) {
    display_element.innerHTML = '<div class="page" style="text-align:center">Загрузка…</div>';
    pickProtocol().then((p) => {
      protocolId = p.id;
      protocolSource = p.source;
      display_element.innerHTML = "";
      this.jsPsych.finishTrial({ protocol: p.id, protocol_source: p.source });
    });
  }
}
AssignProtocolPlugin.info = { name: "assign-protocol", parameters: {} };
const assignTrial = { type: AssignProtocolPlugin };

// ---------- 3. тренировка с повтором инструкции ----------
let practiceAttempt = 0;

const retryNotice = {
  timeline: [
    page(
      `<div class="warn"><b>Слишком много ошибок в тесте.</b><br>Пожалуйста, ещё раз внимательно прочитайте инструкцию.</div>`,
      HINT_NEXT
    ),
  ],
  conditional_function: () => practiceAttempt > 0,
};

const practiceBlock = {
  timeline: [
    retryNotice,
    instruction,
    ...makeTrials(STIMULI.practice, "practice"),
  ],
  loop_function: () => {
    const trials = jsPsych.data
      .get()
      .filter({ phase: "practice", trial_type: "masked-priming" })
      .last(STIMULI.practice.length)
      .values();
    const errors = trials.filter((t) => !t.correct).length;
    const errorRate = errors / trials.length;
    if (errorRate >= CONFIG.PRACTICE_MAX_ERROR_RATE) {
      practiceAttempt++;
      return true; // повторить: снова показать инструкцию и тест
    }
    return false;
  },
};

// ---------- 4. основной протокол ----------
const mainIntro = page(
  `<h2>Тест пройден</h2>
   <p>Теперь начинается основная часть эксперимента. Задание то же самое: как можно быстрее и точнее определяйте, является ли набор букв реальным словом (<b>"z"</b>) или псевдословом (<b>"m"</b>).</p>
   <p>Положите пальцы на клавиши <b>z</b> и <b>m</b>.</p>`,
  "(нажмите пробел или кликните мышкой, чтобы начать)"
);

// по одному узлу на протокол; выполняется тот, что назначен участнику
const mainNodes = Object.keys(STIMULI.protocols).map((p) => ({
  timeline: makeTrials(STIMULI.protocols[p], "main"),
  conditional_function: () => protocolId === p,
}));

// ---------- 5. вопрос об осознании прайма ----------
const awareness = { noticed: "", noticed_text: "" };

// чтобы Google Таблицы не приняли ответ за формулу, и без переводов строк
const sanitizeText = (s) => {
  s = String(s || "").replace(/[\r\n]+/g, " ").trim().slice(0, 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
};

class AwarenessQuestionPlugin {
  constructor(jsPsych) { this.jsPsych = jsPsych; }
  trial(display_element, trial) {
    display_element.innerHTML = `<div class="page">
      <h2>Последний вопрос</h2>
      <p><b>Заметили ли вы что-нибудь между решётками? Если да, что именно?</b></p>
      <p><label><input type="radio" name="noticed" value="no"> Нет, я ничего не заметил(а)</label><br>
      <label><input type="radio" name="noticed" value="flicker"> Да, заметил(а) мелькание или смену изображения, но не разобрал(а), что именно</label><br>
      <label><input type="radio" name="noticed" value="content"> Да, смог(ла) разглядеть буквы или слово</label></p>
      <p>Если заметили, опишите, что именно (слово, буквы или что-то ещё):</p>
      <textarea id="aw-text" rows="3" maxlength="500" style="width:100%;font-size:18px;box-sizing:border-box"></textarea>
      <button id="aw-next" class="agree-btn" disabled>Продолжить</button>
    </div>`;
    const t0 = performance.now();
    const btn = display_element.querySelector("#aw-next");
    display_element.querySelectorAll("input[name=noticed]").forEach((r) =>
      r.addEventListener("change", () => { btn.disabled = false; })
    );
    btn.addEventListener("click", () => {
      const chosen = display_element.querySelector("input[name=noticed]:checked");
      if (!chosen) return;
      const data = {
        noticed: chosen.value,
        noticed_text: sanitizeText(display_element.querySelector("#aw-text").value),
        rt: Math.round(performance.now() - t0),
      };
      display_element.innerHTML = "";
      this.jsPsych.finishTrial(data);
    });
  }
}
AwarenessQuestionPlugin.info = { name: "awareness-question", parameters: {} };

const awarenessQuestion = {
  type: AwarenessQuestionPlugin,
  on_finish: (data) => {
    awareness.noticed = data.noticed;
    awareness.noticed_text = data.noticed_text;
    jsPsych.data.addProperties({ noticed: data.noticed, noticed_text: data.noticed_text });
  },
};

// ---------- 6. сохранение и благодарность ----------
let savePromise = null;

// Столбцы, которые уходят в Google Таблицу (по одной строке на пробу)
const SHEET_COLUMNS = [
  "participant_id", "protocol", "protocol_source", "phase", "practice_attempt", "trial_id", "stimul_id", "condition", "prime_type",
  "target", "prime", "correct_answer", "response", "correct", "rt",
  "mask1_actual_ms", "prime_actual_ms", "mask2_actual_ms", "prime_ms_setting",
  "date", "screen", "noticed", "noticed_text",
];

function buildRows() {
  return jsPsych.data
    .get()
    .filter({ trial_type: "masked-priming" })
    .values()
    .map((t) => SHEET_COLUMNS.map((c) => {
      if (c === "noticed" || c === "noticed_text") return awareness[c];
      return t[c] === undefined || t[c] === null ? "" : t[c];
    }));
}

function saveData() {
  const filename = `${participantId}_protocol${protocolId}.csv`;
  const download = () => jsPsych.data.get().localSave("csv", filename);

  if (!CONFIG.SHEETS_URL) {
    download();
    return Promise.resolve("local");
  }
  // text/plain + no-cors: запрос без предварительной проверки CORS, Apps Script его принимает.
  // Ответ при no-cors прочитать нельзя, поэтому успехом считаем отсутствие сетевой ошибки.
  return fetch(CONFIG.SHEETS_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ columns: SHEET_COLUMNS, rows: buildRows() }),
  })
    .then(() => "server")
    .catch((err) => {
      console.error("Не удалось отправить данные:", err);
      download(); // запасной вариант
      return "fallback";
    });
}

const thanks = {
  type: jsPsychPage,
  advance_keys: [],
  allow_click: false,
  on_start: () => { savePromise = saveData(); },
  on_load: () => {
    savePromise.then((how) => {
      const el = document.getElementById("save-status");
      if (!el) return;
      el.textContent =
        how === "server" ? "Данные успешно сохранены."
        : how === "local" ? "Файл с вашими данными скачан на компьютер — пожалуйста, отправьте его исследователю."
        : "Не удалось отправить данные автоматически: файл скачан на компьютер — пожалуйста, отправьте его исследователю.";
    });
  },
  html: `<div class="page" style="text-align:center">
    <h2>Спасибо за участие!</h2>
    <p>Эксперимент завершён. Вы можете закрыть вкладку.</p>
    <p>Ваш индивидуальный код участника: <span class="code">${participantId}</span><br>
    <small>(сохраните его, если захотите запросить удаление данных или узнать результаты исследования)</small></p>
    <p id="save-status" style="color:#666">Сохраняем данные…</p>
  </div>`,
};

// ---------- запуск ----------
jsPsych.run([...consentTimeline, assignTrial, practiceBlock, mainIntro, ...mainNodes, awarenessQuestion, thanks]);

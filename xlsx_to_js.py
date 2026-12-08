"""Конвертирует practice.xlsx и protocol_*.xlsx в js/stimuli.js.
Запуск из корня проекта:  python tools/xlsx_to_js.py
Нужны: pandas, openpyxl
"""
import json
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "stimuli_source"
COLS = ["trial_id", "stimul_id", "condition", "prime_type", "target", "prime", "correct_answer"]

def load(path):
    df = pd.read_excel(path, dtype=str).fillna("")
    df.columns = [c.strip() for c in df.columns]
    for c in df.columns:
        df[c] = df[c].str.strip()
    assert set(df["correct_answer"]) <= {"z", "m"}, f"{path.name}: correct_answer должен быть z или m"
    assert (df["target"] != "").all() and (df["prime"] != "").all(), f"{path.name}: пустые target/prime"
    rows = []
    for i, r in enumerate(df.to_dict("records"), start=1):
        row = {c: r.get(c, "") for c in COLS}
        if not row["trial_id"]:
            row["trial_id"] = f"practice_{i}"
        rows.append(row)
    return rows

stimuli = {"practice": load(SRC / "practice.xlsx"), "protocols": {}}
for p in sorted(SRC.glob("protocol_*.xlsx")):
    stimuli["protocols"][p.stem.split("_")[1]] = load(p)

out = "// Файл создан автоматически (tools/xlsx_to_js.py). Не редактируйте вручную.\n"
out += "const STIMULI = " + json.dumps(stimuli, ensure_ascii=False, indent=1) + ";\n"
(ROOT / "js" / "stimuli.js").write_text(out, encoding="utf-8")
print("practice:", len(stimuli["practice"]), "| protocols:", {k: len(v) for k, v in stimuli["protocols"].items()})

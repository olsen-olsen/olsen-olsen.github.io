#!/usr/bin/env python3
"""Đọc sheet 'special_hours' trong OlsenOlsen_menu.xlsx và ghi src/data/hours.json.
Chạy trong thư mục repo:  python3 hours_to_json.py
Tách riêng khỏi excel_to_json.py để đổi giờ không ảnh hưởng tới thực đơn."""
import datetime as dt
import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "OlsenOlsen_menu.xlsx"
TARGET = ROOT / "src" / "data" / "hours.json"
LANGS = ("is", "en", "zh", "pl", "vi")


def to_date(value, row):
    """Nhận ô kiểu ngày của Excel, hoặc chữ 2026-12-31 / 31.12.2026."""
    if isinstance(value, dt.datetime):
        return value.date().isoformat()
    if isinstance(value, dt.date):
        return value.isoformat()
    for fmt in ("%Y-%m-%d", "%d.%m.%Y"):
        try:
            return dt.datetime.strptime(str(value).strip(), fmt).date().isoformat()
        except ValueError:
            pass
    sys.exit(f"Dòng {row}: ngày không hợp lệ: {value!r} (ví dụ đúng: 31.12.2026)")


def to_time(value, row):
    """Excel có thể lưu giờ dạng time, số (phần của ngày) hoặc chữ. Trả về 'HH:MM'."""
    if isinstance(value, (dt.time, dt.datetime)):
        return value.strftime("%H:%M")
    if isinstance(value, float) and 0 <= value < 1:
        hours, minutes = divmod(round(value * 1440), 60)
        return f"{hours:02d}:{minutes:02d}"
    match = re.fullmatch(r"(\d{1,2})[:.](\d{2})", str(value).strip())
    if match and int(match[1]) <= 23 and int(match[2]) <= 59:
        return f"{int(match[1]):02d}:{match[2]}"
    sys.exit(f"Dòng {row}: giờ không hợp lệ hoặc bị trống: {value!r} (ví dụ đúng: 11:00)")


def main():
    if not SOURCE.exists():
        sys.exit(f"Không thấy {SOURCE}. Hãy đặt script này cạnh file Excel.")
    book = load_workbook(SOURCE, data_only=True)
    if "special_hours" not in book.sheetnames:
        sys.exit("File Excel không có sheet 'special_hours'.")
    rows = book["special_hours"].iter_rows(values_only=True)
    header = [str(h or "").strip().lower() for h in next(rows)]
    days = []
    for number, values in enumerate(rows, start=2):
        row = dict(zip(header, values))
        if not row.get("date"):
            continue  # bỏ qua dòng trống
        closed = bool(str(row.get("closed") or "").strip())  # có chữ 'x' = đóng cửa cả ngày
        day = {"date": to_date(row["date"], number), "closed": closed, "name": {}}
        if not closed:
            day["open"] = to_time(row.get("open"), number)
            day["close"] = to_time(row.get("close"), number)
        for lang in LANGS:
            text = str(row.get(f"name_{lang}") or "").strip()
            if text:
                day["name"][lang] = text
        days.append(day)
    days.sort(key=lambda d: d["date"])
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(days, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {len(days)} ngày đặc biệt -> {TARGET}")


if __name__ == "__main__":
    main()

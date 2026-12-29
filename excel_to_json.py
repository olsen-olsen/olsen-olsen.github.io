"""Chạy: python3 excel_to_json.py   (cần: pip install openpyxl)
Đọc OlsenOlsen_menu.xlsx cạnh script, ghi ra src/data/menu.json.

Bản này chịu lỗi tốt hơn bản cũ:
- Tự tìm dòng tiêu đề (không bắt buộc nằm ở dòng 1 -> thêm dòng tiêu đề/ghi chú
  phía trên bảng không còn làm hỏng).
- Bỏ qua khác biệt hoa/thường và khoảng trắng thừa ở tên cột ("name_is ").
- Thiếu cột/sheet thì báo rõ cột nào, sheet nào, và đang thấy những tiêu đề gì,
  thay vì KeyError khó hiểu.
Bản dịch tiếng Trung (zh) và Ba Lan (pl) nằm ở file riêng OlsenOlsen_translations.xlsx
(cạnh script, không bắt buộc). Có file đó thì script gộp vào cùng menu.json; món chưa
dịch sẽ hiện bằng tiếng Anh trên trang zh/pl.
Lưu ý: KHÔNG dùng openpyxl để lưu lại file Excel, nó sẽ làm mất dropdown
(Data Validation). Cảnh báo "Data Validation extension" khi đọc là vô hại."""
import json
import sys
import warnings
from pathlib import Path

from openpyxl import load_workbook

warnings.filterwarnings("ignore", message="Data Validation extension")

BASE = Path(__file__).resolve().parent
SIZES = {"price": "standard", "price_6in": "6in", "price_12in": "12in",
         "price_small": "small", "price_medium": "medium", "price_large": "large"}
# Cột bắt buộc của từng sheet (các cột còn lại là tùy chọn, thiếu thì coi như trống)
REQUIRED = {
    "restaurant": ["key", "value"],
    "categories": ["category_id", "name_is", "name_en", "sort_order"],
    "items": ["item_id", "category_id", "name_is", "name_en"],
}
# Sheet của file bản dịch: chỉ bắt buộc cột khóa
TRANSLATION_REQUIRED = {"restaurant": ["key", "value"], "categories": ["category_id"], "items": ["item_id"]}
EXTRA_LANGS = ["zh", "pl", "vi"]  # ngôn ngữ thêm (tên món + mô tả) ngoài is/en


def text(value):
    return str(value).strip() if value is not None else ""


def norm(value):
    return text(value).lower()


def whole(value, where):
    if value in (None, ""):
        return None
    if not isinstance(value, (int, float)) or value != int(value) or value <= 0:
        sys.exit(f"Phải là số nguyên dương: {where} = {value!r}")
    return int(value)


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else BASE / "OlsenOlsen_menu.xlsx"
    target = sys.argv[2] if len(sys.argv) > 2 else BASE / "src" / "data" / "menu.json"
    if not Path(source).exists():
        sys.exit(f"Không thấy file Excel: {source}\n"
                 "-> Chạy script trong thư mục repo (nơi có OlsenOlsen_menu.xlsx), "
                 "hoặc chỉ đường dẫn: python3 excel_to_json.py /đường/dẫn/OlsenOlsen_menu.xlsx")
    wb = load_workbook(source, data_only=True)

    def rows(name, book=None, required=None):
        book = book or wb
        required = required or REQUIRED
        if name not in book.sheetnames:
            sys.exit(f"Không thấy sheet '{name}'. Các sheet hiện có: {book.sheetnames}")
        values = list(book[name].iter_rows(values_only=True))
        # Tìm dòng tiêu đề trong 10 dòng đầu: dòng chứa đủ các cột bắt buộc
        for index, row in enumerate(values[:10]):
            head = [norm(h) for h in row]
            if all(col in head for col in required[name]):
                break
        else:
            first = [h for h in values[0] if h not in (None, "")] if values else []
            missing = [c for c in required[name] if c not in [norm(h) for h in (values[0] if values else [])]]
            sys.exit(f"Sheet '{name}' thiếu cột {missing}. Tiêu đề ở dòng 1 đang là: {first}")
        return [dict(zip(head, r)) for r in values[index + 1:] if any(v not in (None, "") for v in r)]

    restaurant = {text(r["key"]): text(r["value"]) for r in rows("restaurant") if text(r["key"])}
    categories = [{"id": c["category_id"],
                   "name": {"is": c["name_is"], "en": c["name_en"], "vi": c.get("name_vi") or ""},
                   "sortOrder": int(c["sort_order"]), "items": []}
                  for c in rows("categories")]
    by_id = {c["id"]: c for c in categories}
    seen = set()
    for r in rows("items"):
        key = text(r["item_id"])
        if not key or key in seen:
            sys.exit(f"item_id trống hoặc trùng: {r['name_is']}")
        if r["category_id"] not in by_id:
            sys.exit(f"category_id không tồn tại: {key} -> {r['category_id']!r} (các nhóm: {list(by_id)})")
        seen.add(key)
        if not text(r["name_is"]) or not text(r["name_en"]):
            sys.exit(f"Thiếu tên tiếng Iceland hoặc tiếng Anh: {key}")
        if bool(text(r.get("description_is"))) != bool(text(r.get("description_en"))):
            sys.exit(f"Mô tả chỉ có một ngôn ngữ: {key}")
        prices = [{"size": size, "amount": whole(r.get(col), f"{key}.{col}")}
                  for col, size in SIZES.items() if r.get(col) not in (None, "")]
        if not prices:
            # Không dừng script: món mới có thể chưa chốt giá. Món vẫn hiện, chỉ không có số giá.
            print(f"CẢNH BÁO: món chưa có giá (vẫn hiển thị, không kèm giá): {key} -> điền cột price trong Excel")
        by_id[r["category_id"]]["items"].append({
            "id": key,
            "name": {"is": text(r["name_is"]), "en": text(r["name_en"])},
            "description": {"is": text(r.get("description_is")), "en": text(r.get("description_en"))},
            "weightGrams": whole(r.get("weight_g"), f"{key}.weight_g"),
            "pieces": whole(r.get("pieces"), f"{key}.pieces"),
            "prices": prices})
    # ---- Gộp bản dịch zh/pl (nếu có file) ----
    trans_file = Path(source).parent / "OlsenOlsen_translations.xlsx"  # cạnh file Excel chính
    if trans_file.exists():
        tb = load_workbook(trans_file, data_only=True)
        for r in rows("restaurant", tb, TRANSLATION_REQUIRED):
            if text(r["key"]):
                restaurant[text(r["key"])] = text(r["value"])
        for r in rows("categories", tb, TRANSLATION_REQUIRED):
            cat = by_id.get(text(r["category_id"]))
            if not cat:
                print(f"CẢNH BÁO: bản dịch có category_id không tồn tại: {r['category_id']!r}")
                continue
            for lg in EXTRA_LANGS:
                if text(r.get(f"name_{lg}")):
                    cat["name"][lg] = text(r[f"name_{lg}"])
        items_by_id = {it["id"]: it for c in categories for it in c["items"]}
        for r in rows("items", tb, TRANSLATION_REQUIRED):
            it = items_by_id.get(text(r["item_id"]))
            if not it:
                print(f"CẢNH BÁO: bản dịch có item_id không tồn tại (gõ sai hoặc món đã xóa): {r['item_id']!r}")
                continue
            # Tên món: ô trống = giữ tên gốc (tên thương hiệu như Sticky Fingers không cần dịch)
            for lg in EXTRA_LANGS:
                if text(r.get(f"name_{lg}")):
                    it["name"][lg] = text(r[f"name_{lg}"])
                if text(r.get(f"description_{lg}")):
                    it["description"][lg] = text(r[f"description_{lg}"])
        missing = [it["id"] for it in items_by_id.values()
                   if it["description"]["en"] and any(lg not in it["description"] for lg in EXTRA_LANGS)]
        if missing:
            print(f"Lưu ý: {len(missing)} món chưa dịch đủ mô tả {EXTRA_LANGS} (ngôn ngữ thiếu sẽ hiện tiếng Anh): {missing}")
    categories.sort(key=lambda c: c["sortOrder"])
    Path(target).parent.mkdir(parents=True, exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        json.dump({"restaurant": restaurant, "categories": categories}, f, ensure_ascii=False, indent=2)
    print(f"OK: {len(categories)} nhóm, {len(seen)} món")


if __name__ == "__main__":
    main()

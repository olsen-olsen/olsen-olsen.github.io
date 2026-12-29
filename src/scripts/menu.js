"use strict";

// ======================================================================
// menu.js - dùng chung cho cả 4 trang. Đọc src/data/menu.json rồi dựng:
//   * nút ở header (mọi trang)      * chân trang (mọi trang)
//   * thẻ nổi bật, thanh danh mục, các nhóm món (chỉ 2 trang thực đơn)
//   * scroll-spy cho thanh danh mục (chỉ 2 trang thực đơn)
// Dùng createElement + textContent (không innerHTML) để dữ liệu từ JSON
// không thể chèn mã vào trang.
// ======================================================================

// Chữ cố định trên giao diện. Dữ liệu món nằm trong menu.json.
const UI = {
  is: {
    since: "síðan 1995",
    sizes: { "6in": "6\"", "12in": "12\"", small: "Lítill", medium: "Mið", large: "Stór" },
    open: "Opið", daily: "open_days_is", visit: "Heimsækið okkur", contact: "Hafa samband",
    count: n => `${n} réttir`, directions: "Leiðarlýsingar", google: "Google umsagnir", tripadvisor: "Tripadvisor umsagnir",
    error: "Ekki tókst að hlaða matseðlinum. Reyndu að endurhlaða síðuna."
  },
  en: {
    since: "since 1995",
    sizes: { "6in": "6\"", "12in": "12\"", small: "Small", medium: "Medium", large: "Large" },
    open: "Open", daily: "open_days_en", visit: "Visit us", contact: "Contact us",
    count: n => `${n} ${n === 1 ? "item" : "items"}`, directions: "Directions", google: "Google reviews", tripadvisor: "Tripadvisor reviews",
    error: "The menu could not be loaded. Please reload the page."
  },
  zh: {
    since: "始于1995",
    sizes: { "6in": "6英寸", "12in": "12英寸", small: "小份", medium: "中份", large: "大份" },
    open: "营业时间", daily: "open_days_zh", visit: "到店地址", contact: "联系我们",
    count: n => `${n} 道菜`, directions: "路线导航", google: "谷歌评价", tripadvisor: "Tripadvisor 评价",
    error: "无法加载菜单，请刷新页面。"
  },
  pl: {
    since: "od 1995",
    sizes: { "6in": "6\"", "12in": "12\"", small: "Mała", medium: "Średnia", large: "Duża" },
    open: "Otwarte", daily: "open_days_pl", visit: "Odwiedź nas", contact: "Kontakt",
    // Polszczyzna ma 3 formy liczby mnogiej (1 pozycja / 2-4 pozycje / 5+ pozycji) - Intl.PluralRules chọn đúng dạng
    count: n => `${n} ${{ one: "pozycja", few: "pozycje" }[new Intl.PluralRules("pl").select(n)] || "pozycji"}`,
    directions: "Dojazd", google: "Opinie w Google", tripadvisor: "Opinie na Tripadvisor",
    error: "Nie udało się wczytać menu. Odśwież stronę."
  },
  vi: {
    since: "từ 1995",
    sizes: { "6in": "6\"", "12in": "12\"", small: "Nhỏ", medium: "Vừa", large: "Lớn" },
    open: "Mở cửa", daily: "open_days_vi", visit: "Ghé thăm chúng tôi", contact: "Liên hệ",
    count: n => `${n} món`, directions: "Chỉ đường", google: "Đánh giá Google", tripadvisor: "Đánh giá Tripadvisor",
    error: "Không tải được thực đơn. Vui lòng tải lại trang."
  }
};

// Ngôn ngữ lấy từ <html lang> (do #+LANGUAGE trong file .org quyết định).
// Lấy 2 ký tự đầu ("zh-Hans" -> "zh"); ngôn ngữ lạ thì mặc định tiếng Iceland.
const code = document.documentElement.lang.slice(0, 2);
const lang = UI[code] ? code : "is";
// Lấy chữ theo ngôn ngữ trang; thiếu bản dịch (vd. món mới chưa dịch sang zh/pl)
// thì lùi về tiếng Anh, rồi tiếng Iceland, để không bao giờ hiện ô trống.
const tr = obj => (obj && (obj[lang] || obj.en || obj.is)) || "";
const main = document.getElementById("menu"); // chỉ có ở hai trang thực đơn
// Đường dẫn tính từ vị trí của menu.js, nên trang HTML để đâu cũng đọc đúng.
const DATA_URL = new URL("../data/menu.json", document.currentScript.src);
const IMG_URL = new URL("../img/", DATA_URL);

// =====================================================================================
//  ẢNH TRÊN TRANG THỰC ĐƠN - TOÀN BỘ NẰM Ở ĐÂY (3 bảng bên dưới)
//  Muốn đổi ảnh: chép file ảnh vào src/img/, rồi sửa TÊN FILE trong bảng. Không cần chạy
//  Python, không cần sửa Excel hay menu.json. Một bảng dùng chung cho cả 5 ngôn ngữ.
//
//  Quy ước:
//  * Tên file viết thường, không dấu, không khoảng trắng (GitHub Pages phân biệt hoa/thường).
//  * Ghi tên KHÔNG có đuôi thì code tự thêm ".jpg"; ảnh PNG/WebP thì ghi đủ đuôi: "salat.png".
//  * Ảnh nhóm món hiển thị dạng hình đứng (tỉ lệ 4:5): nên dùng ảnh đứng ~900x1150px, dưới 250KB.
//  * Mỗi ảnh có thể ghi dạng chữ ("salat") hoặc dạng khối để chỉnh cách hiển thị:
//        { file: "nautasteikur", shape: "wide", focus: "70% 40%", zoom: 1.3 }
//      - shape: "auto" (mặc định) = ảnh đứng/vuông thì khung đứng cạnh danh sách; ảnh NGANG
//               (rộng hơn cao ~1.3 lần) tự chuyển sang khung ngang rộng phía trên danh sách
//               để thấy TRỌN ảnh. "tall" = luôn khung đứng (ảnh bị cắt hai bên).
//               "wide" = luôn khung ngang.
//      - focus: điểm giữ lại khi ảnh bị cắt, "x% y%" (0% = mép trái/trên, 100% = mép phải/dưới).
//               Món ăn nằm bên phải ảnh thì dùng "75% 50%". Mặc định "50% 50%" (giữa ảnh).
//      - zoom:  phóng to quanh điểm focus (1 = không phóng; 1.3 = phóng 30%).
//    Thẻ nổi bật (FEATURED) và ảnh giữa nhóm (BREAKS) cũng dùng được focus, zoom.
//  * Ghi tên file CHƯA tồn tại cũng không sao: ảnh bị bỏ qua, nhóm hiện không ảnh (trang không vỡ),
//    và Console (Cmd+Option+J) in dòng "Không tìm thấy ảnh: ..." để bạn biết sai ở đâu.
//  * XEM ẢNH NÀO Ở ĐÂU: mở trang với ?photos ở cuối địa chỉ, ví dụ
//    http://localhost:8000/matsedill.html?photos  -> mỗi ảnh có nhãn đen ghi tên file.
// =====================================================================================

// ---- Bảng 1: ảnh bên cạnh từng NHÓM MÓN (khóa = id nhóm trong Excel, sheet categories) ----
// Nhóm không có dòng nào ở đây (hoặc đặt null) -> hiện danh sách một cột, không ảnh.
const PHOTOS = {
  // 01 Hamborgarar (Burgers)
  hamborgarar: "hamborgari.webp",
  // 02 Stór hamborgarar (Big Burgers)
  "stor-hamborgarar": "countryhonk.webp",
  // 03 Bátar (Hoagies)
  batar: "hoagies",
  // 04 Steikur og Fiskur (Steak and Fish, gồm cả Phở)
  // Ảnh ngang (nautasteikur) -> tự dùng khung ngang để thấy trọn ảnh. Muốn khung đứng + phóng vào
  // phần ngon nhất thì đổi thành: { file: "nautasteikur", shape: "tall", focus: "65% 35%", zoom: 1.2 }
  "steikur-og-fiskur": "nautasteikur.webp",
  // 05 Samlokur (Sandwiches)        <- chép file src/img/samlokur.jpg
  samlokur: "samlokur.webp",
  // 06 Salat (Salads)               <- chép file src/img/salat.jpg
  salat: "salat.webp",
  // 07 Barnamatseðill (Kids menu)   <- chép file src/img/barnamatsedill.jpg
  barnamatsedill: "barnamatsedill",
  // 08 Meðlæti (Sides)              <- đã bỏ bao.jpg; chép file src/img/medlaeti.jpg
  medlaeti: "kjuklingalundir2.webp",
  // 09 Sósur (Sauces)               <- chép file src/img/sosur.jpg
  sosur: "beer",
  // 10 Eftirréttir (Desserts)       <- chép file src/img/eftirrett.jpg
  // Nhóm này chỉ hiện khi có món. Chưa có file ảnh thì nhóm vẫn hiện, chỉ không có ảnh.
  eftirrett: "eftirrett"
};

// ---- Bảng 3: ảnh NGANG chèn GIỮA hai nhóm (khóa = id nhóm đứng TRƯỚC ảnh). Để trống = không có ----
// Ví dụ bỏ dấu // ở dòng dưới để chèn ảnh salur.jpg ngay sau nhóm Hamborgarar:
const BREAKS = {
  // hamborgarar: "salur",
};
// (Bảng 2 là FEATURED - các thẻ "nổi bật" ở đầu trang, ngay bên dưới.)

// Tên file -> địa chỉ đầy đủ. Có đuôi (png, webp...) thì giữ nguyên, không thì thêm ".jpg".
const photoSrc = name => new URL(/\.\w{3,4}$/.test(name) ? name : name + ".jpg", IMG_URL).href;
// Chế độ xem ảnh nào ở đâu: thêm ?photos vào địa chỉ trang.
const SHOW_PHOTO_NAMES = new URLSearchParams(location.search).has("photos");
// Chuẩn hóa một mục trong bảng: "salat" -> { file: "salat" }; dạng khối giữ nguyên.
const asPhoto = v => (typeof v === "string" ? { file: v } : v);
// Áp focus/zoom lên thẻ <img> (object-position chọn phần giữ lại khi cắt; scale phóng quanh điểm đó).
function applyFraming(img, p) {
  if (p.focus) img.style.objectPosition = p.focus;
  if (p.zoom && p.zoom !== 1) {
    img.style.transform = `scale(${p.zoom})`;
    img.style.transformOrigin = p.focus || "50% 50%";
  }
}
// Gắn nhãn tên file lên khung ảnh (chỉ khi bật ?photos) và đặt data-photo để soi trong DevTools.
function tagPhoto(container, name, where) {
  container.dataset.photo = name;
  if (SHOW_PHOTO_NAMES) container.append(el("span", "photo-debug", `${where}: ${name}`));
}
// Ảnh không tải được (sai tên / chưa chép file): báo ở Console, rồi gọi cách xử lý của từng chỗ.
function onMissing(img, where, cleanup) {
  img.addEventListener("error", () => {
    console.warn(`Không tìm thấy ảnh: ${img.src} (${where}). Kiểm tra tên file trong src/img và bảng ảnh ở đầu menu.js`);
    cleanup();
  }, { once: true });
}

// ---- Bảng 2: thẻ "nổi bật" ở đầu trang: món nào (id món trong Excel) + ảnh nào. Chọn các món
// có ảnh thật khớp với món đó; thêm/bớt dòng thoải mái, lưới tự chia đều.
const FEATURED = [
  { id: "beikon-egg-borgari", photo: "beikoneggkrullu.webp" },
  { id: "nautanudlusupa", photo: "pho" }, // thêm món này trong Excel (sheet items) thì thẻ mới hiện
  { id: "olsen-hradlestin", photo: "batur" },
  { id: "djupsteiktur-fiskur", photo: "fiskur.webp" }
];

let data = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(href, text, className, external) {
  const a = el("a", className, text);
  a.href = href;
  if (external) { a.target = "_blank"; a.rel = "noopener"; }
  return a;
}

// 2030 -> "2.030 kr."
function money(amount) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr.";
}

// ---------------------------- Header & footer ----------------------------

// Dòng chữ nhỏ dưới logo: "Diner · síðan 1995 · Keflavík" - phần "síðan 1995" đổi theo
// ngôn ngữ trang. Logo ở header (header.org, dùng chung cho mọi trang) và ở chân trang đều
// lấy từ đây nên luôn giống nhau.
const tagline = () => `Diner · ${UI[lang].since} · Keflavík`;

// Đánh dấu trang hiện tại trong menu header (CSS sẽ tô màu + gạch chân).
function markCurrentPage() {
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".pages a").forEach(a => {
    if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  });
}

// Ba nút ở góc phải header. Đổ từ JSON để đổi link chỉ cần sửa Excel.
function renderActions(r) {
  const box = document.getElementById("actions");
  if (!box) return;
  const t = UI[lang];
  box.replaceChildren(
    link(r.google_maps, t.directions.toUpperCase() + " ↗", "solid-btn", true),
    link(r.google_maps, t.google.toUpperCase() + " ↗", "solid-btn", true),
    link(r.tripadvisor, t.tripadvisor.toUpperCase() + " ↗", "solid-btn", true)
  );
}

function renderInfo(r) {
  const t = UI[lang];
  const block = (label, ...children) => {
    const div = el("div");
    div.append(el("span", "footer-label", label), ...children);
    return div;
  };
  // Logo giống hệt header (cùng class .logo + cùng cấu trúc <b>/<span>)
  const brand = link("index.html", "", "logo");
  brand.append(el("b", "", "Olsen Olsen"), el("span", "", tagline()));

  const contact = el("p");
  contact.append(link("tel:" + r.phone.replace(/\s/g, ""), r.phone), el("br"), link("mailto:" + r.email, r.email));

  const links = el("div", "footer-links");
  links.append(
    link(r.google_maps, "Google Maps ↗", "", true),
    link(r.tripadvisor, "Tripadvisor ↗", "", true),
    link(r.facebook, "Facebook ↗", "", true)
  );

  document.getElementById("info").replaceChildren(
    brand,
    block(t.visit, el("p", "", `${r.address}, ${r.postal_code} ${r.city}, Iceland`)),
    block(`${t.open} ${r[t.daily] || r.open_days_en}`, el("p", "", `${r.open_time} — ${r.close_time}`)),
    block(t.contact, contact),
    links
  );
}

// ---------------------------- Thực đơn ----------------------------

// LÀM GÌ: giữ lại những nhóm có ít nhất một món.
// TẠI SAO: eftirrétt (tráng miệng) không phải lúc nào cũng bán. Lọc ngay từ dữ liệu thì tiêu đề,
// section và mục trên thanh danh mục đều không được tạo, và scroll-spy cũng không theo dõi nó.
// (?.length: nhóm thiếu hẳn danh sách "items" cũng được coi là trống, không làm trang bị lỗi.)
const withItems = categories => categories.filter(category => category.items?.length);

function renderItem(item) {
  const article = el("article", "menu-item" + (item.prices.length ? "" : " no-price"));
  article.id = item.id; // để thẻ nổi bật link thẳng tới món
  const copy = el("div", "item-copy");
  copy.append(el("h3", "", tr(item.name)));
  const description = tr(item.description);
  if (description) copy.append(el("p", "", description));

  const prices = el("div", "item-prices");
  for (const price of item.prices) {
    const span = el("span", "price");
    const label = UI[lang].sizes[price.size]; // "standard" không có nhãn
    if (label) span.append(el("small", "", label));
    span.append(money(price.amount));
    prices.append(span);
  }
  article.append(copy, prices);
  return article;
}

function renderFeatured() {
  const grid = document.getElementById("featured-grid");
  if (!grid) return;
  const items = new Map();
  for (const category of data.categories)
    for (const item of category.items) items.set(item.id, { item, category });

  // Bỏ qua id không còn trong JSON (vd. món đã bị xóa khỏi Excel) thay vì báo lỗi.
  const cards = FEATURED.filter(f => items.has(f.id)).map((f, index) => {
    const { item, category } = items.get(f.id);
    const card = link("#" + item.id, "", "feature-card");
    const img = el("img");
    img.src = photoSrc(f.photo);
    applyFraming(img, f);          // f.focus / f.zoom (tùy chọn) để giữ phần đẹp của ảnh khi bị cắt
    img.alt = tr(item.name);
    onMissing(img, `thẻ nổi bật "${f.id}"`, () => img.remove());
    tagPhoto(card, f.photo, "nổi bật");
    img.loading = index < 2 ? "eager" : "lazy"; // 2 thẻ đầu tải ngay, còn lại tải khi cuộn tới
    const text = el("span", "feature-text"); // gom tag + tên vào một khối để không đè nhau
    text.append(el("span", "feature-tag", tr(category.name)), el("span", "feature-title", tr(item.name)));
    card.append(img, el("span", "feature-shade"), text);
    return card;
  });
  grid.replaceChildren(...cards);
}

function render() {
  const nav = document.getElementById("nav");
  main.replaceChildren();
  data.categories.forEach((category, index) => {
    const a = el("a", "", tr(category.name));
    a.href = "#" + category.id;
    nav.append(a);

    const section = el("section", "menu-section");
    section.id = category.id;

    const heading = el("div", "section-heading");
    heading.append(
      el("span", "section-number", String(index + 1).padStart(2, "0")), // padStart: "01".."12", không thành "010"
      el("h2", "", tr(category.name)),
      el("span", "section-count", UI[lang].count(category.items.length))
    );

    const layout = el("div", "section-layout");
    if (index % 2 === 1) layout.classList.add("photo-left");        // ảnh đứng luân phiên: nhóm chẵn ảnh bên trái
    if (category.items.length > 14) layout.classList.add("many");    // nhiều món -> CSS chia danh sách 2 cột (màn rộng)
    const list = el("div", "items-list");
    list.append(...category.items.map(renderItem));
    layout.append(list);

    const cfg = PHOTOS[category.id];
    if (cfg) {
      const photo = asPhoto(cfg);
      const figure = el("figure", "section-photo");
      const img = el("img");
      img.alt = "";
      img.loading = "lazy";
      applyFraming(img, photo);
      // Chọn khung: "wide" = ngang rộng phía trên danh sách (thấy trọn ảnh ngang); "tall" = khung đứng.
      // "auto": đo tỉ lệ thật của ảnh sau khi tải xong rồi quyết định (listener gắn TRƯỚC khi gán src).
      // Ảnh ngang -> BANNER: gắn is-wide cho cả nhóm (section) lẫn khối món (layout), dời TIÊU ĐỀ nhóm vào
      // trong khung ảnh để nó nằm đè lên ảnh, và đặt tỉ lệ khung = tỉ lệ ảnh thật (--ar) để thấy trọn ảnh.
      // Chạy sau khi ảnh tải xong vì lúc đó mới biết kích thước thật (listener gắn TRƯỚC khi gán src).
      const shape = photo.shape || "auto";       // "auto" | "wide" | "tall"
      if (shape !== "tall") {
        img.addEventListener("load", () => {
          const ratio = img.naturalWidth / img.naturalHeight;
          if (shape !== "wide" && ratio <= 1.3) return;   // ảnh đứng/vuông: giữ khung đứng
          layout.classList.add("is-wide");
          section.classList.add("is-wide");
          heading.classList.add("on-photo");
          figure.append(heading);
          figure.style.setProperty("--ar", Math.min(2.4, Math.max(1.6, ratio)).toFixed(3));
        }, { once: true });
      }
      img.src = photoSrc(photo.file);
      // Thiếu file ảnh: gỡ khung ảnh và chuyển nhóm sang bố cục một cột thay vì để khung trống/ảnh vỡ
      onMissing(img, `nhóm "${category.id}"`, () => { figure.remove(); layout.classList.add("no-photo"); });
      figure.append(img, el("figcaption", "", "Olsen Olsen · " + tr(category.name)));
      tagPhoto(figure, photo.file, "nhóm " + category.id);
      layout.append(figure);
    } else {
      layout.classList.add("no-photo");
    }
    section.append(heading, layout);
    main.append(section);

    // Ảnh ngang giữa các nhóm (Bảng 3 ở đầu file)
    const breakCfg = BREAKS[category.id];
    if (breakCfg) {
      const breakPhoto = asPhoto(breakCfg);
      const figure = el("figure", "section-break");
      const img = el("img");
      img.src = photoSrc(breakPhoto.file);
      img.alt = "";
      img.loading = "lazy";
      applyFraming(img, breakPhoto);
      onMissing(img, `ảnh giữa, sau nhóm "${category.id}"`, () => figure.remove());
      figure.append(img);
      tagPhoto(figure, breakPhoto.file, "sau nhóm " + category.id);
      main.append(figure);
    }
  });
}

// ====================== Scroll-spy cho thanh danh mục ======================
// Mục tiêu: nhóm nào đang ở đầu màn hình thì mục tương ứng trên #nav đổi màu
// + gạch chân; bấm vào mục nào thì mục đó sáng ngay.
let spySections = [];   // [{ id, el }] các section danh mục
let activeId = null;    // id danh mục đang active
let spyLocked = false;  // true khi đang cuộn mượt do người dùng bấm vào nav
let spyLockTimer;
let spyTicking = false; // cờ throttle bằng requestAnimationFrame

// Đo chiều cao thật của thanh sticky rồi ghi vào biến CSS --nav-h. Chiều cao
// đổi theo font/cỡ màn hình; CSS (scroll-margin-top) và "đường mốc" bên dưới
// dùng chung một con số nên luôn khớp nhau.
function syncNavHeight() {
  document.documentElement.style.setProperty("--nav-h", document.getElementById("nav").offsetHeight + "px");
}

// Đánh dấu một mục là active (hoặc bỏ hết nếu id = null).
function setActive(id) {
  if (id === activeId) return; // không đổi thì khỏi làm gì
  activeId = id;
  let activeLink = null;
  document.querySelectorAll("#nav a").forEach(a => {
    const on = a.getAttribute("href") === "#" + id;
    a.classList.toggle("active", on);
    // aria-current báo cho trình đọc màn hình biết mục nào đang xem
    if (on) { a.setAttribute("aria-current", "true"); activeLink = a; }
    else a.removeAttribute("aria-current");
  });
  centerActiveLink(activeLink);
}

// Khi nav bị tràn (mobile/tablet), cuộn NGANG nav để mục active luôn hiện ra.
// Tự tính scrollLeft thay vì scrollIntoView(): scrollIntoView có thể kéo cả
// trang cuộn dọc theo, gây giật.
function centerActiveLink(a) {
  const nav = document.getElementById("nav");
  if (!a || nav.scrollWidth <= nav.clientWidth) return;
  const left = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  nav.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
}

// Section đang xem = section cuối cùng có mép trên đã đi qua "đường mốc"
// (ngay dưới thanh sticky). Đúng cho cả cuộn lên lẫn xuống.
function updateActiveFromScroll() {
  if (!spySections.length) return;
  const line = document.getElementById("nav").offsetHeight + 24;
  let current = null; // null = chưa tới nhóm nào (đang ở phần giới thiệu / món nổi bật)
  for (const s of spySections) {
    if (s.el.getBoundingClientRect().top <= line) current = s.id;
    else break;
  }
  // Chạm đáy trang: nhóm cuối có thể quá ngắn để vượt đường mốc, nên ép chọn
  // mục cuối để nút cuối không bao giờ "mất sáng".
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom) current = spySections[spySections.length - 1].id;
  setActive(current);
}

// Gắn listener MỘT lần, sau khi render xong.
function setupScrollSpy() {
  spySections = data.categories
    .map(c => ({ id: c.id, el: document.getElementById(c.id) }))
    .filter(s => s.el);
  syncNavHeight();
  updateActiveFromScroll();

  const unlock = () => { spyLocked = false; updateActiveFromScroll(); };

  window.addEventListener("scroll", () => {
    if (spyLocked) {
      // Đang cuộn mượt do bấm nav: không cập nhật theo scroll (nếu không, mục
      // active nhấp nháy qua từng section trung gian). 150ms không còn scroll
      // = đã tới nơi -> mở khóa.
      clearTimeout(spyLockTimer);
      spyLockTimer = setTimeout(unlock, 150);
      return;
    }
    // Throttle: tối đa 1 lần tính / khung hình để cuộn luôn mượt
    if (spyTicking) return;
    spyTicking = true;
    requestAnimationFrame(() => { spyTicking = false; updateActiveFromScroll(); });
  }, { passive: true }); // passive: báo trình duyệt rằng ta không chặn cuộn

  // Bấm vào nav: sáng mục đó NGAY (phản hồi tức thì) rồi khóa spy trong lúc cuộn.
  document.getElementById("nav").addEventListener("click", event => {
    const a = event.target.closest("a");
    if (!a) return;
    setActive(a.getAttribute("href").slice(1));
    spyLocked = true;
    clearTimeout(spyLockTimer);
    spyLockTimer = setTimeout(unlock, 1000); // dự phòng nếu không có cuộn nào (đã ở đúng vị trí)
  });

  // Xoay màn hình / đổi kích thước làm chiều cao nav thay đổi -> đo lại
  window.addEventListener("resize", () => { syncNavHeight(); updateActiveFromScroll(); });
  // Font Google tải xong có thể đổi chiều cao nav -> đo lại
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncNavHeight);
}

// ================= Giờ mở cửa ngày đặc biệt (BẮT ĐẦU) =================
// LÀM GÌ: thêm nút dưới giờ mở cửa ở chân trang; bấm vào thì hiện danh sách các ngày đặc biệt.
// Dữ liệu: src/data/hours.json (tạo bằng: python3 hours_to_json.py).
// TẠI SAO để riêng một file JSON: đổi giờ không phải tạo lại thực đơn.

const HOURS_TEXT = {
  is: { button: "Opnunartími á hátíðum", closed: "Lokað", none: "Engir sérstakir opnunartímar framundan.", exit: "Loka", locale: "is-IS" },
  en: { button: "Holiday opening hours", closed: "Closed", none: "No special opening hours coming up.", exit: "Close", locale: "en-GB" },
  zh: { button: "节假日营业时间", closed: "休息", none: "近期没有特殊营业时间。", exit: "关闭", locale: "zh-CN" },
  pl: { button: "Godziny w święta", closed: "Zamknięte", none: "Brak nadchodzących zmian godzin.", exit: "Zamknij", locale: "pl-PL" },
  vi: { button: "Giờ mở cửa ngày lễ", closed: "Đóng cửa", none: "Sắp tới không có giờ mở cửa đặc biệt.", exit: "Đóng", locale: "vi-VN" }
};

// Phần giao diện (.hours-btn, .hours-dialog) nằm trong file CSS của trang.

async function setupSpecialHours() {
  let days;
  try {
    const response = await fetch(new URL("hours.json", DATA_URL), { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    days = await response.json();
  } catch (error) {
    console.warn("Không đọc được hours.json:", error.message);
    return; // thiếu file thì chỉ không có nút, phần còn lại của trang vẫn chạy
  }

  const info = document.getElementById("info");
  const block = info && info.children[2]; // ô thứ 3 ở chân trang là ô giờ mở cửa
  if (!block) return;

  const t = HOURS_TEXT[lang];
  // Iceland dùng giờ UTC quanh năm, nên ngày UTC chính là ngày ở quán.
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = days.filter(day => day.date >= today); // ngày đã qua tự ẩn

  const dialog = el("dialog", "hours-dialog");
  const list = el("ul");
  for (const day of upcoming) {
    const date = new Date(day.date + "T00:00:00Z").toLocaleDateString(t.locale,
      { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const label = el("span", "", date);
    const name = tr(day.name);
    if (name) label.append(el("br"), el("small", "", name));
    const row = el("li");
    row.append(label, el("strong", "", day.closed ? t.closed : `${day.open} — ${day.close}`));
    list.append(row);
  }

  const exit = el("button", "hours-btn", t.exit);
  exit.type = "button";
  exit.addEventListener("click", () => dialog.close());
  dialog.append(el("h2", "", t.button), upcoming.length ? list : el("p", "", t.none), exit);
  // Bấm ra vùng tối bên ngoài cũng đóng hộp
  dialog.addEventListener("click", event => {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right ||
                    event.clientY < box.top || event.clientY > box.bottom;
    if (event.target === dialog && outside) dialog.close();
  });

  const button = el("button", "hours-btn", t.button);
  button.type = "button";
  button.addEventListener("click", () => dialog.showModal());

  block.append(button);
  document.body.append(dialog);
}
// ================= Giờ mở cửa ngày đặc biệt (KẾT THÚC) =================


async function start() {
  markCurrentPage();
  // Đổi chữ dưới logo header ngay, không cần chờ tải menu.json (header.org để sẵn bản tiếng Iceland cho trường hợp JS tắt)
  document.querySelectorAll("header .logo span").forEach(span => { span.textContent = tagline(); });
  try {
    const response = await fetch(DATA_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    data = await response.json();
    data.categories = withItems(data.categories); // phải lọc TRƯỚC mọi lệnh render
    renderActions(data.restaurant);
    renderInfo(data.restaurant);
    setupSpecialHours(); // phải gọi SAU renderInfo, vì renderInfo dựng lại chân trang
    if (!main) return; // index / um okkur: không có thực đơn
    renderFeatured();
    render();
    setupScrollSpy();
    // Mở trang với #món trên URL: nội dung dựng bằng JS nên phải cuộn thủ công
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  } catch (error) {
    console.error(error);
    const status = document.getElementById("status");
    if (status) {
      status.textContent = UI[lang].error;
      // Chạy thử trên máy (localhost / file://): kèm nguyên nhân thật + đường dẫn file đang đọc,
      // để biết ngay là thiếu menu.json, JSON hỏng hay mở trang không qua web server.
      // Trên website thật (tên miền khác) khách chỉ thấy câu thông báo thân thiện ở trên.
      if (["localhost", "127.0.0.1", ""].includes(location.hostname)) {
        status.append(el("br"), el("br"), el("small", "", `[dev] ${error.message} — ${DATA_URL.href}`));
        if (location.protocol === "file:") status.append(el("br"), el("small", "", "[dev] Mở bằng web server, vd: python3 -m http.server 8000"));
      }
    }
  }
}

start();

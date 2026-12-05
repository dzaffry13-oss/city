(() => {
  "use strict";
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
    try { tg.setHeaderColor("secondary_bg_color"); tg.setBackgroundColor("bg_color"); } catch (_) {}
  }

  const LEAD_URL = "https://city-leads.dzaffry13.workers.dev";
  const PHONE_TEXT = "+7 909 483-39-39";
  const PHONE = "+79094833939";
  const WHATSAPP = "https://wa.me/79094833939";
  const FAVORITES_KEY = "city_tg_favorites";
  const $ = id => document.getElementById(id);
  const grid = $("listings"), status = $("status"), count = $("results-count");
  const dialog = $("detail-dialog"), detail = $("detail-content");

  function readFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return new Set(Array.isArray(value) ? value.map(String) : []);
    } catch (_) { return new Set(); }
  }

  const state = {
    listings: [], category: "all", deal: "all", query: "",
    favoritesOnly: false, favorites: readFavorites()
  };
  const money = value => Number(value || 0).toLocaleString("ru-RU") + " ₽";
  const categoryName = value => ({kvartiry:"Квартира",doma:"Дом",uchastki:"Участок",kommerciya:"Коммерция"}[value] || "Недвижимость");
  const dealName = value => ({prodazha:"Продажа",arenda:"Аренда",posutochno:"Посуточно"}[value] || "Предложение");
  const areaText = (item, full) => {
    if (!item.area) return "";
    const value = String(item.area).replace(".", ",");
    return item.category === "uchastki" ? value + (full ? " соток" : " сот.") : value + " м²";
  };
  const imageUrl = path => !path ? "" : (/^https?:\/\//i.test(path) ? path : "/" + String(path).replace(/^\/+/, ""));

  function saveFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites])); }
    catch (error) { console.warn("CITY favorites could not be saved:", error); }
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function visibleListings() {
    const query = state.query.trim().toLocaleLowerCase("ru");
    return state.listings.filter(item => {
      if (item.hidden === true || item.demo === true) return false;
      if (item.city && item.city !== "Буйнакск") return false;
      if (state.category !== "all" && item.category !== state.category) return false;
      if (state.deal !== "all" && item.deal !== state.deal) return false;
      if (state.favoritesOnly && !state.favorites.has(String(item.id))) return false;
      const searchable = [item.title,item.location,item.description,item.category,item.deal].filter(Boolean).join(" ").toLocaleLowerCase("ru");
      return !query || searchable.includes(query);
    });
  }
  function makeCard(item) {
    const card = el("article", "listing-card");
    const wrap = el("div", "card-image-wrap");
    const img = el("img", "card-image");
    img.loading = "lazy"; img.alt = item.title || "Объект недвижимости CITY";
    img.src = imageUrl(item.image || (item.images && item.images[0]));
    img.onerror = () => { img.style.display = "none"; };
    wrap.append(img, el("span", "card-badge", dealName(item.deal)));
    const isFavorite = state.favorites.has(String(item.id));
    const fav = el("button", "favorite-button" + (isFavorite ? " is-favorite" : ""), isFavorite ? "♥" : "♡");
    fav.type = "button"; fav.dataset.favorite = String(item.id);
    fav.setAttribute("aria-label", isFavorite ? "Убрать из избранного" : "Добавить в избранное");
    wrap.append(fav);
    const body = el("div", "card-body");
    body.append(el("div", "card-price", money(item.price)), el("div", "card-title", item.title || categoryName(item.category)));
    const meta = [categoryName(item.category),areaText(item, false),item.rooms ? item.rooms + " комн." : ""].filter(Boolean).join(" · ");
    body.append(el("div", "card-meta", meta), el("div", "card-location", item.location || "Буйнакск"));
    card.append(wrap, body);
    card.addEventListener("click", event => {
      if (event.target.closest("[data-favorite]")) return;
      openDetails(item);
    });
    return card;
  }
  function render() {
    const items = visibleListings();
    grid.replaceChildren(...items.map(makeCard));
    count.textContent = items.length + " " + (items.length === 1 ? "объект" : items.length < 5 ? "объекта" : "объектов");
    status.textContent = items.length ? "" : "По вашему запросу ничего не найдено. Попробуйте изменить фильтры.";
    $("favorites-toggle").setAttribute("aria-pressed", String(state.favoritesOnly));
    $("favorites-toggle").textContent = state.favoritesOnly ? "♥ Избранное" : "♡ Избранное";
  }
  function closeDetails() {
    if (dialog.open) dialog.close();
    if (tg?.BackButton) { tg.BackButton.offClick(closeDetails); tg.BackButton.hide(); }
  }

  function makeLeadForm(item) {
    const form = el("form", "lead-form");
    form.noValidate = true;
    const title = el("div", "lead-title", "Оставить заявку");
    const note = el("p", "lead-note", "Перезвоним и расскажем про объект. Это бесплатно.");
    const nameLabel = el("label", "lead-field"); nameLabel.append(el("span", "", "Ваше имя"));
    const name = el("input"); name.name = "name"; name.type = "text"; name.autocomplete = "name"; name.maxLength = 80; name.required = true;
    const user = tg?.initDataUnsafe?.user;
    if (user?.first_name) name.value = user.first_name;
    nameLabel.append(name);
    const phoneLabel = el("label", "lead-field"); phoneLabel.append(el("span", "", "Телефон"));
    const phone = el("input"); phone.name = "phone"; phone.type = "tel"; phone.inputMode = "tel"; phone.autocomplete = "tel";
    phone.placeholder = "+7 ___ ___-__-__"; phone.maxLength = 30; phone.required = true;
    phoneLabel.append(phone);
    const trap = el("input", "lead-trap"); trap.name = "website"; trap.tabIndex = -1; trap.autocomplete = "off"; trap.setAttribute("aria-hidden", "true");
    const consentLabel = el("label", "lead-consent");
    const consent = el("input"); consent.type = "checkbox"; consent.name = "consent";
    const consentText = el("span", "", "Согласен(на) на ");
    const policy = el("a", "", "обработку персональных данных");
    policy.href = "https://city05.ru/privacy.html"; policy.target = "_blank"; policy.rel = "noopener";
    consentText.append(policy);
    consentLabel.append(consent, consentText);
    const send = el("button", "action-link", "Отправить заявку"); send.type = "submit";
    const msg = el("div", "lead-status"); msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite");
    form.append(title, note, nameLabel, phoneLabel, trap, consentLabel, send, msg);

    const showError = text => { msg.className = "lead-status is-error"; msg.textContent = text; };
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const digits = phone.value.replace(/\D/g, "");
      if (!name.value.trim()) return showError("Укажите имя."), name.focus();
      if (digits.length < 10 || digits.length > 15) return showError("Проверьте номер телефона."), phone.focus();
      if (!consent.checked) return showError("Нужно согласие на обработку персональных данных.");
      const tgLine = user ? "Из Telegram: " + [user.first_name, user.username ? "@" + user.username : ""].filter(Boolean).join(" ") + " (не проверено)" : "";
      const payload = {
        name: name.value.trim(), phone: phone.value.trim(), consent: true, website: trap.value,
        topic: ((item.title || categoryName(item.category)) + " · " + dealName(item.deal) + " · " + money(item.price)).slice(0, 120),
        message: tgLine, page: "Telegram Mini App · объект " + item.id
      };
      send.disabled = true; msg.className = "lead-status"; msg.textContent = "Отправляем…";
      try {
        const response = await fetch(LEAD_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (response.status === 429) { showError("Слишком много попыток. Подождите минуту и повторите."); return; }
        if (!response.ok) throw new Error("HTTP " + response.status);
        form.replaceChildren(el("div", "lead-title", "Заявка отправлена"), el("p", "lead-note", "Спасибо! Мы свяжемся с вами в ближайшее время."));
        form.classList.add("is-sent");
        try { tg?.HapticFeedback?.notificationOccurred("success"); } catch (_) {}
      } catch (error) {
        console.error("CITY lead:", error);
        showError("Не удалось отправить. Позвоните нам: " + PHONE_TEXT);
      } finally { send.disabled = false; }
    });
    return form;
  }

  function openDetails(item) {
    detail.replaceChildren();
    const images = Array.isArray(item.images) && item.images.length ? item.images : [item.image].filter(Boolean);
    if (images.length) {
      const gallery = el("div", "detail-gallery");
      images.forEach((src, index) => {
        const photo = el("img", "detail-image");
        photo.src = imageUrl(src);
        photo.alt = (item.title || "Объект недвижимости") + (images.length > 1 ? ", фото " + (index + 1) : "");
        if (index > 0) photo.loading = "lazy";
        photo.onerror = () => { photo.style.display = "none"; };
        gallery.append(photo);
      });
      detail.append(gallery);
      if (images.length > 1) detail.append(el("div", "detail-hint", "Листайте фото вбок · " + images.length + " шт."));
    }
    const body = el("div", "detail-body");
    body.append(el("div", "detail-price", money(item.price)),el("h2", "detail-title", item.title || categoryName(item.category)),el("div", "detail-location", item.location || "Буйнакск"));
    const facts = el("div", "detail-facts");
    const pairs = [
      ["Тип",categoryName(item.category)],["Сделка",dealName(item.deal)],
      ["Площадь",areaText(item, true)],
      ["Комнаты",item.rooms ? String(item.rooms) : ""],
      ["Этаж",item.floor ? item.floor + (item.floors ? " из " + item.floors : "") : ""],
      ["Земля",item.landType || item.landCategory || ""]
    ].filter(pair => pair[1]);
    pairs.forEach(([label,value]) => {
      const fact = el("div","fact");
      fact.append(el("div","fact-label",label),el("div","fact-value",value)); facts.append(fact);
    });
    body.append(facts);
    if (item.description) body.append(el("p","detail-description",item.description));
    const actions = el("div","detail-actions");
    const call = el("a","action-link","Позвонить"), whatsapp = el("a","action-link secondary","WhatsApp");
    call.href = "tel:" + PHONE; whatsapp.href = WHATSAPP; whatsapp.target = "_blank"; whatsapp.rel = "noopener";
    const leadButton = el("button", "action-link lead-open", "Оставить заявку");
    leadButton.type = "button";
    leadButton.addEventListener("click", () => {
      const form = makeLeadForm(item);
      leadButton.replaceWith(form);
      form.scrollIntoView({ block: "center", behavior: "smooth" });
      const first = form.querySelector("input[name=name]").value ? "phone" : "name";
      form.querySelector("input[name=" + first + "]").focus({ preventScroll: true });
    });
    actions.append(leadButton, call, whatsapp); body.append(actions); detail.append(body);
    if (tg?.BackButton) {
      tg.BackButton.offClick(closeDetails);
      tg.BackButton.onClick(closeDetails);
      tg.BackButton.show();
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.focus({ preventScroll: true });
  }

  $("detail-close").addEventListener("click", closeDetails);
  dialog.addEventListener("click", event => { if (event.target === dialog) closeDetails(); });
  dialog.addEventListener("close", () => {
    if (tg?.BackButton) { tg.BackButton.offClick(closeDetails); tg.BackButton.hide(); }
  });
  $("search").addEventListener("input", event => { state.query = event.target.value; render(); });
  $("category-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    $("category-filters").querySelectorAll(".filter-chip").forEach(node => node.classList.toggle("is-active", node === button));
    render();
  });
  $("deal-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-deal]");
    if (!button) return;
    state.deal = button.dataset.deal;
    $("deal-filters").querySelectorAll(".filter-chip").forEach(node => node.classList.toggle("is-active", node === button));
    render();
  });
  $("favorites-toggle").addEventListener("click", () => { state.favoritesOnly = !state.favoritesOnly; render(); });
  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    event.stopPropagation();
    const id = button.dataset.favorite;
    if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id);
    saveFavorites(); render();
  });

  async function load() {
    try {
      const response = await fetch("/listings.json", {cache:"no-store"});
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Некорректный формат каталога");
      state.listings = data; render();
    } catch (error) {
      console.error("CITY catalog:", error);
      status.textContent = "Не удалось загрузить каталог. Попробуйте открыть приложение позже.";
      count.textContent = "Каталог временно недоступен";
    }
  }
  load();

  /* Звонок: в Telegram Desktop и вебе ссылки tel: не открываются, поэтому показываем номер с кнопками. */
  const callSheet = el("dialog", "call-sheet");
  (() => {
    const body = el("div", "call-body");
    const dial = el("a", "action-link", "Набрать номер"); dial.href = "tel:" + PHONE;
    const copy = el("button", "action-link secondary", "Скопировать номер"); copy.type = "button";
    const wa = el("a", "action-link secondary", "Написать в WhatsApp"); wa.href = WHATSAPP; wa.dataset.external = "1";
    const tgChat = el("button", "action-link secondary", "Написать в Telegram"); tgChat.type = "button";
    const done = el("div", "call-copied"); done.setAttribute("role", "status");
    const close = el("button", "action-link secondary", "Закрыть"); close.type = "button";
    body.append(el("div", "call-title", "Позвонить в CITY"), el("div", "call-number", PHONE_TEXT),
      el("p", "call-note", "Звоним и отвечаем на вопросы по объектам."), dial, copy, wa, tgChat, done, close);
    callSheet.append(body);
    document.body.append(callSheet);
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(PHONE_TEXT); done.textContent = "Номер скопирован"; }
      catch (_) {
        const range = document.createRange(); range.selectNodeContents(body.querySelector(".call-number"));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
        done.textContent = "Номер выделен, скопируйте его";
      }
    });
    tgChat.addEventListener("click", () => {
      const url = "https://t.me/" + PHONE;
      if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, "_blank", "noopener");
    });
    close.addEventListener("click", () => callSheet.close());
    callSheet.addEventListener("click", event => { if (event.target === callSheet) callSheet.close(); });
    callSheet.addEventListener("close", () => { done.textContent = ""; });
  })();
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (href.startsWith("tel:") && !callSheet.contains(link)) {
      event.preventDefault();
      callSheet.showModal();
      return;
    }
    if (/^https?:\/\//i.test(href) && tg?.openLink) {
      event.preventDefault();
      tg.openLink(link.href);
    }
  });
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
})();
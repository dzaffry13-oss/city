(() => {
  "use strict";
  const tg = window.Telegram?.WebApp;
  if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor("secondary_bg_color"); tg.setBackgroundColor("bg_color"); } catch (_) {} }
  const PHONE = "+79094833939", WHATSAPP = "https://wa.me/79094833939";
  const state = { listings: [], category: "all", deal: "all", query: "", favoritesOnly: false, favorites: new Set(JSON.parse(localStorage.getItem("city_tg_favorites") || "[]")) };
  const $ = id => document.getElementById(id), grid = $("listings"), status = $("status"), count = $("results-count"), dialog = $("detail-dialog"), detail = $("detail-content");
  const money = value => Number(value || 0).toLocaleString("ru-RU") + " ₽";
  const categoryName = value => ({kvartiry:"Квартира",doma:"Дом",uchastki:"Участок",kommerciya:"Коммерция"}[value] || "Недвижимость");
  const dealName = value => ({prodazha:"Продажа",arenda:"Аренда",posutochno:"Посуточно"}[value] || "Предложение");
  const imageUrl = path => !path ? "" : (/^https?:\/\//i.test(path) ? path : "/" + String(path).replace(/^\/+/, ""));
  const saveFavorites = () => localStorage.setItem("city_tg_favorites", JSON.stringify([...state.favorites]));
  function el(tag, cls, text) { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n; }
  function visibleListings() {
    const q=state.query.trim().toLocaleLowerCase("ru");
    return state.listings.filter(item => {
      if(item.hidden===true || item.demo===true) return false;
      if(item.city && item.city!=="Буйнакск") return false;
      if(state.category!=="all" && item.category!==state.category) return false;
      if(state.deal!=="all" && item.deal!==state.deal) return false;
      if(state.favoritesOnly && !state.favorites.has(String(item.id))) return false;
      if(q && ![item.title,item.location,item.description,item.category,item.deal].filter(Boolean).join(" ").toLocaleLowerCase("ru").includes(q)) return false;
      return true;
    });
  }
  function makeCard(item) {
    const card=el("article","listing-card"); card.dataset.id=String(item.id);
    const wrap=el("div","card-image-wrap"), img=el("img","card-image"); img.loading="lazy"; img.alt=item.title||"Объект недвижимости CITY"; img.src=imageUrl(item.image||(item.images&&item.images[0])); img.onerror=()=>{img.style.display="none";}; wrap.append(img,el("span","card-badge",dealName(item.deal)));
    const fav=el("button","favorite-button"+(state.favorites.has(String(item.id))?" is-favorite":""),state.favorites.has(String(item.id))?"♥":"♡"); fav.type="button"; fav.dataset.favorite=String(item.id); fav.setAttribute("aria-label","Добавить в избранное"); wrap.append(fav);
    const body=el("div","card-body"); body.append(el("div","card-price",money(item.price)),el("div","card-title",item.title||categoryName(item.category)));
    const meta=[categoryName(item.category),item.area?`${String(item.area).replace(".",",")} м²`:"",item.rooms?`${item.rooms} комн.`:""].filter(Boolean).join(" · "); body.append(el("div","card-meta",meta),el("div","card-location",item.location||"Буйнакск")); card.append(wrap,body); card.addEventListener("click",()=>openDetails(item)); return card;
  }
  function render() {
    const items=visibleListings(); grid.replaceChildren(...items.map(makeCard));
    count.textContent=`${items.length} ${items.length===1?"объект":items.length<5?"объекта":"объектов"}`;
    status.textContent=items.length?"":"По вашему запросу ничего не найдено. Попробуйте изменить фильтры.";
    $("favorites-toggle").setAttribute("aria-pressed",String(state.favoritesOnly)); $("favorites-toggle").textContent=state.favoritesOnly?"♥ Избранное":"♡ Избранное";
  }
  function openDetails(item) {
    detail.replaceChildren(); const images=Array.isArray(item.images)&&item.images.length?item.images:[item.image].filter(Boolean);
    if(images.length){const hero=el("img","detail-image");hero.src=imageUrl(images[0]);hero.alt=item.title||"Объект недвижимости";hero.onerror=()=>{hero.style.display="none";};detail.append(hero);}
    const body=el("div","detail-body"); body.append(el("div","detail-price",money(item.price)),el("h2","detail-title",item.title||categoryName(item.category)),el("div","detail-location",item.location||"Буйнакск"));
    const facts=el("div","detail-facts"), pairs=[["Тип",categoryName(item.category)],["Сделка",dealName(item.deal)],["Площадь",item.area?`${String(item.area).replace(".",",")} м²`:""],["Комнаты",item.rooms?String(item.rooms):""],["Этаж",item.floor?`${item.floor}${item.floors?" из "+item.floors:""}`:""],["Земля",item.landType||item.landCategory||""]].filter(p=>p[1]);
    pairs.forEach(([label,value])=>{const f=el("div","fact");f.append(el("div","fact-label",label),el("div","fact-value",value));facts.append(f);}); body.append(facts);
    if(item.description)body.append(el("p","detail-description",item.description));
    const actions=el("div","detail-actions"),call=el("a","action-link","Позвонить"),wa=el("a","action-link secondary","WhatsApp");call.href=`tel:${PHONE}`;wa.href=WHATSAPP;wa.target="_blank";wa.rel="noopener";actions.append(call,wa);body.append(actions);detail.append(body);
    if(tg?.BackButton){tg.BackButton.show();tg.BackButton.onClick(closeDetails);} dialog.showModal();
  }
  function closeDetails(){if(dialog.open)dialog.close();if(tg?.BackButton){tg.BackButton.hide();tg.BackButton.offClick(closeDetails);}}
  $("detail-close").addEventListener("click",closeDetails); dialog.addEventListener("click",e=>{if(e.target===dialog)closeDetails();});
  $("search").addEventListener("input",e=>{state.query=e.target.value;render();});
  $("category-filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;state.category=b.dataset.category;$("category-filters").querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("is-active",x===b));render();});
  $("deal-filters").addEventListener("click",e=>{const b=e.target.closest("[data-deal]");if(!b)return;state.deal=b.dataset.deal;$("deal-filters").querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("is-active",x===b));render();});
  $("favorites-toggle").addEventListener("click",()=>{state.favoritesOnly=!state.favoritesOnly;render();});
  grid.addEventListener("click",e=>{const b=e.target.closest("[data-favorite]");if(!b)return;e.stopPropagation();const id=b.dataset.favorite;if(state.favorites.has(id))state.favorites.delete(id);else state.favorites.add(id);saveFavorites();render();});
  async function load(){try{const response=await fetch("/listings.json",{cache:"no-store"});if(!response.ok)throw new Error(`HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("Некорректный формат каталога");state.listings=data;render();}catch(error){console.error("CITY catalog:",error);status.textContent="Не удалось загрузить каталог. Попробуйте открыть приложение позже.";count.textContent="Каталог временно недоступен";}}
  load();
})();

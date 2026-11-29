(() => {
  "use strict";

  const API_URL = "https://api.mirrey.tv/bonushunt/bonuses";
  const REFRESH_INTERVAL_MS = 15_000;

  const listElement = document.querySelector("#bonus-list");
  const countElement = document.querySelector("#bonus-count");

  let renderedSignature = '';

  function createPlaceholder() {
    const placeholder = document.createElement("div");
    placeholder.className = "bonus-card__placeholder";
    placeholder.setAttribute("aria-label", "Slot sin miniatura");
    placeholder.innerHTML = `
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="8" y="7" width="28" height="34" rx="5" stroke="currentColor" stroke-width="3"/>
        <rect x="13" y="13" width="18" height="12" rx="2" stroke="currentColor" stroke-width="2.5"/>
        <path d="M18 19h8M14 34h16M40 13v11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        <circle cx="40" cy="28" r="3" fill="currentColor"/>
      </svg>`;
    return placeholder;
  }

  function createMedia(slot) {
    const media = document.createElement("div");
    media.className = "bonus-card__media";

    if (!slot.imageUrl) {
      media.append(createPlaceholder());
      return media;
    }

    const image = document.createElement("img");
    image.className = "bonus-card__image";
    image.src = slot.imageUrl;
    image.alt = `Miniatura de ${slot.name}`;
    image.loading = "eager";
    image.addEventListener("error", () => media.replaceChildren(createPlaceholder()), { once: true });
    media.append(image);
    return media;
  }

  function createCard(item, index) {
    const slot = item && typeof item.slot === "object" ? item.slot : {};
    const card = document.createElement("article");
    card.className = "bonus-card";
    card.style.animationDelay = `${Math.min(index * 45, 360)}ms`;

    const content = document.createElement("div");
    content.className = "bonus-card__content";

    const name = document.createElement("h2");
    name.className = "bonus-card__name";
    name.textContent = slot.name || "Slot sin nombre";

    const provider = document.createElement("p");
    provider.className = "bonus-card__provider";
    provider.textContent = slot.provider || "Bonus pendiente";

    const position = document.createElement("span");
    position.className = "bonus-card__position";
    position.textContent = String(index + 1).padStart(2, "0");
    position.setAttribute("aria-label", `Posición ${index + 1}`);

    content.append(name, provider);
    card.append(createMedia(slot), content, position);
    return card;
  }

  function renderBonuses(items) {
    const bonuses = Array.isArray(items) ? items : [];
    const signature = JSON.stringify(bonuses.map((item) => [
      item?.id,
      item?.slot?.id,
      item?.slot?.name,
      item?.slot?.provider,
      item?.slot?.imageUrl,
    ]));

    if (signature === renderedSignature) {
      listElement.setAttribute('aria-busy', 'false');
      return;
    }

    renderedSignature = signature;
    countElement.textContent = bonuses.length;
    listElement.replaceChildren();
    listElement.setAttribute("aria-busy", "false");

    if (bonuses.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bonus-status";
      empty.textContent = "No hay bonos pendientes por jugar.";
      listElement.append(empty);
      return;
    }

    const track = document.createElement('div');
    track.className = 'bonus-list__track';

    const createGroup = (isDuplicate = false) => {
      const group = document.createElement('div');
      group.className = 'bonus-list__group';
      if (isDuplicate) group.setAttribute('aria-hidden', 'true');
      bonuses.forEach((item, index) => group.append(createCard(item, index)));
      return group;
    };

    const firstGroup = createGroup();
    track.append(firstGroup);
    listElement.append(track);

    requestAnimationFrame(() => {
      const loopDistance = firstGroup.offsetHeight;
      while (track.scrollHeight < listElement.clientHeight + loopDistance) {
        track.append(createGroup(true));
      }

      const duration = Math.max(10, loopDistance / 32);
      track.style.setProperty('--scroll-distance', `-${loopDistance}px`);
      track.style.setProperty('--scroll-duration', `${duration}s`);
    });
  }

  function renderError() {
    if (listElement.querySelector(".bonus-card")) return;
    listElement.setAttribute("aria-busy", "false");
    const error = document.createElement("div");
    error.className = "bonus-status bonus-status--error";
    error.textContent = "No se pudo cargar la lista. Reintentando…";
    listElement.replaceChildren(error);
  }

  async function fetchBonuses() {
    try {
      const response = await fetch(API_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      renderBonuses(await response.json());
    } catch (error) {
      console.error("Error al cargar los bonos:", error);
      renderError();
    }
  }

  fetchBonuses();
  window.setInterval(fetchBonuses, REFRESH_INTERVAL_MS);
})();

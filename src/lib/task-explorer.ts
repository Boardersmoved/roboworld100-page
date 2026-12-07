import { filterKey } from "./filter-key";
import { withBase } from "./url";

const catalogPageSize = 12;
const modifiedClick = (event: MouseEvent) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

export function mountTaskExplorer(root: HTMLElement) {
  const isCatalog = root.dataset.taskExplorer === "catalog";
  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-category-key]")];
  const pills = [...root.querySelectorAll<HTMLButtonElement>("[data-platform-key]")];
  const cards = [...root.querySelectorAll<HTMLElement>("[data-task-card]")];
  const panel = root.querySelector<HTMLElement>(".explorer-panel")!;
  const grid = root.querySelector<HTMLElement>("[data-task-grid]")!;
  const summary = root.querySelector<HTMLOutputElement>("[data-explorer-summary]")!;
  const empty = root.querySelector<HTMLElement>("[data-explorer-empty]")!;
  const more = root.querySelector<HTMLAnchorElement | HTMLButtonElement>("[data-more-tasks]")!;
  const footer = root.querySelector<HTMLElement>("[data-explorer-footer]")!;
  const overview = root.querySelector<HTMLElement>("[data-category-overview]");
  const search = root.querySelector<HTMLFormElement>(".explorer-search");
  const input = search?.querySelector<HTMLInputElement>("[name=query]");
  const media = search?.elements.namedItem("media") as RadioNodeList | undefined;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let category = "";
  let platform = "";
  let limit = isCatalog ? catalogPageSize : 6;
  let flat = false;
  let matches = cards;
  let activeClip: HTMLVideoElement | undefined;
  let animation: Animation | undefined;
  let observedSearch = "";

  function resetPage() { limit = isCatalog ? catalogPageSize : 6; }

  function filterParams() {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (platform) params.set("platform", platform);
    return params;
  }

  function writeLocation(push: boolean, anchor?: string) {
    const url = new URL(location.href);
    for (const key of ["category", "platform"]) url.searchParams.delete(key);
    filterParams().forEach((value, key) => url.searchParams.set(key, value));
    if (anchor !== undefined) url.hash = anchor;
    if (url.href !== location.href) history[push ? "pushState" : "replaceState"](null, "", url);
    observedSearch = url.search;
  }

  function stopClip() {
    activeClip?.pause();
    activeClip = undefined;
  }

  function render(animate = false) {
    const group = category ? cards.filter(card => card.dataset.category === category) : cards;
    if (platform && !group.some(card => card.dataset.platform === platform)) platform = "";
    const selectedTab = tabs.find(tab => tab.dataset.categoryKey === category)!;
    tabs.forEach(tab => {
      tab.setAttribute("aria-selected", String(tab === selectedTab));
      tab.tabIndex = tab === selectedTab ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", selectedTab.id);
    pills.forEach(pill => {
      const key = pill.dataset.platformKey;
      const count = key ? group.filter(card => card.dataset.platform === key).length : group.length;
      pill.hidden = count === 0;
      pill.querySelector(".filter-count")!.textContent = String(count);
      pill.setAttribute("aria-pressed", String(key === platform));
    });
    const words = input?.value.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];
    const medium = media?.value || "all";
    matches = group.filter(card => (!platform || card.dataset.platform === platform) && (medium === "all" || card.dataset.media === medium) && words.every(word => card.dataset.query!.includes(word)));
    const grouped = Boolean(overview && !category && !platform && !flat && !words.length && medium === "all");
    if (overview) overview.hidden = !grouped;
    const shown = new Set(grouped ? [] : matches.slice(0, limit));
    cards.forEach(card => { card.hidden = !shown.has(card); });
    if (activeClip?.closest<HTMLElement>("[data-task-card]")?.hidden) stopClip();
    grid.hidden = grouped || !matches.length;
    empty.hidden = matches.length > 0;
    const platformLabel = pills.find(pill => pill.dataset.platformKey === platform)?.dataset.label;
    summary.textContent = `${selectedTab.dataset.label} / ${platformLabel} · ${matches.length} ${matches.length === 1 ? "setting" : "settings"}`;
    const remaining = matches.length - limit;
    footer.hidden = grouped || remaining <= 0;
    more.hidden = footer.hidden;
    if (more instanceof HTMLAnchorElement) {
      const params = filterParams().toString();
      more.href = `${withBase("tasks/")}${params ? `?${params}` : ""}`;
      more.textContent = `Show all ${matches.length} matching tasks ↗`;
    } else {
      more.textContent = `Show ${Math.min(remaining, catalogPageSize)} more · ${remaining} remaining ↓`;
    }
    animation?.cancel();
    if (animate && !reduceMotion.matches && matches.length) animation = (grouped ? overview : grid)?.animate([{ opacity: .5, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }], { duration: 175, easing: "ease-out" });
  }

  function readLocation() {
    observedSearch = location.search;
    const params = new URLSearchParams(location.search);
    const requestedCategory = filterKey(params.get("category") ?? "");
    const requestedPlatform = filterKey(params.get("platform") ?? "");
    category = tabs.find(tab => [tab.dataset.categoryKey, filterKey(tab.dataset.alias ?? "")].includes(requestedCategory))?.dataset.categoryKey ?? "";
    platform = pills.find(pill => pill.dataset.platformKey === requestedPlatform)?.dataset.platformKey ?? "";
    flat = false;
    resetPage();
    render();
  }

  function showTab(tab: HTMLButtonElement, focus = false) {
    if (category !== tab.dataset.categoryKey) {
      category = tab.dataset.categoryKey!;
      platform = "";
      flat = false;
      resetPage();
      stopClip();
      render(true);
      writeLocation(isCatalog);
    }
    if (focus) tab.focus({ preventScroll: true });
    tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => showTab(tab));
    tab.addEventListener("keydown", event => {
      const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showTab(tabs[next], true);
    });
  });
  pills.forEach(pill => pill.addEventListener("click", () => {
    platform = pill.dataset.platformKey!;
    flat = false;
    resetPage();
    stopClip();
    render(true);
    writeLocation(isCatalog);
  }));

  search?.addEventListener("submit", event => event.preventDefault());
  search?.addEventListener("input", () => { resetPage(); render(true); });
  more.addEventListener("click", () => {
    if (!isCatalog) return;
    const firstNew = matches[limit];
    limit += catalogPageSize;
    render();
    firstNew?.querySelector<HTMLAnchorElement>(".catalog-trigger")?.focus({ preventScroll: true });
  });
  root.querySelector("[data-show-flat]")?.addEventListener("click", () => {
    flat = true;
    render(true);
    grid.querySelector<HTMLAnchorElement>("article:not([hidden]) .catalog-trigger")?.focus();
  });
  root.querySelectorAll<HTMLAnchorElement>("[data-category-jump]").forEach(link => link.addEventListener("click", event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    const tab = tabs.find(tab => tab.dataset.categoryKey === link.dataset.categoryJump)!;
    showTab(tab, true);
  }));

  if (!isCatalog) {
    document.querySelectorAll<HTMLAnchorElement>("[data-explore-platform]").forEach(link => link.addEventListener("click", event => {
      if (modifiedClick(event)) return;
      event.preventDefault();
      category = "";
      platform = link.dataset.explorePlatform!;
      resetPage();
      stopClip();
      render(true);
      writeLocation(true, link.hash);
      document.getElementById(link.hash.slice(1))?.scrollIntoView({ behavior: reduceMotion.matches ? "instant" : "smooth" });
      pills.find(pill => pill.dataset.platformKey === platform)?.focus({ preventScroll: true });
    }));
    for (const video of root.querySelectorAll<HTMLVideoElement>("video[data-src]")) {
      const card = video.closest<HTMLElement>("[data-task-card]")!;
      const toggle = card.querySelector<HTMLButtonElement>(".clip-toggle")!;
      toggle.hidden = false;
      const update = () => {
        toggle.setAttribute("aria-pressed", String(!video.paused));
        toggle.setAttribute("aria-label", `${video.paused ? "Play" : "Pause"}: ${toggle.dataset.description}`);
      };
      toggle.addEventListener("click", () => {
        if (!video.paused) { stopClip(); return; }
        stopClip();
        activeClip = video;
        if (!video.hasAttribute("src")) video.src = video.dataset.src!;
        void video.play().catch(() => {
          if (activeClip === video) activeClip = undefined;
          update();
        });
      });
      video.addEventListener("playing", update);
      video.addEventListener("pause", update);
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopClip(); });
    window.addEventListener("pagehide", stopClip);
  }

  const dialog = root.querySelector<HTMLDialogElement>("[data-task-dialog]");
  function followHash() {
    const card = cards.find(card => card.id && `#${card.id}` === location.hash);
    if (card) showTask?.(card);
    else if (dialog?.open) dialog.close();
  }
  let showTask: ((card: HTMLElement) => void) | undefined;
  if (dialog) {
    const body = dialog.querySelector<HTMLElement>(".task-dialog-body")!;
    const position = dialog.querySelector<HTMLElement>(".dialog-position")!;
    const prev = dialog.querySelector<HTMLButtonElement>("[data-prev]")!;
    const next = dialog.querySelector<HTMLButtonElement>("[data-next]")!;
    let current: HTMLElement | undefined;
    let trigger: HTMLAnchorElement | undefined;
    let sequence = cards;

    showTask = card => {
      if (!dialog.open) sequence = matches.includes(card) ? matches : cards;
      if (current !== card) {
        body.querySelector("video")?.pause();
        body.replaceChildren(card.querySelector("template")!.content.cloneNode(true));
        current = card;
        dialog.scrollTop = 0;
      }
      const index = sequence.indexOf(card);
      prev.disabled = index === 0;
      next.disabled = index === sequence.length - 1;
      position.textContent = `${String(index + 1).padStart(3, "0")} / ${sequence.length}`;
      if (!dialog.open) dialog.showModal();
    };

    function browse(offset: number) {
      if (!current) return;
      const card = sequence[sequence.indexOf(current) + offset];
      if (!card) return;
      history.replaceState(history.state, "", `#${card.id}`);
      showTask?.(card);
      if (document.activeElement === next && next.disabled) prev.focus();
      if (document.activeElement === prev && prev.disabled) next.focus();
    }

    root.addEventListener("click", event => {
      if (!(event.target instanceof Element) || modifiedClick(event)) return;
      const link = event.target.closest<HTMLAnchorElement>(".catalog-trigger");
      if (!link) return;
      event.preventDefault();
      trigger = link;
      history.pushState({ catalogTask: true }, "", link.hash);
      followHash();
    });
    prev.addEventListener("click", () => browse(-1));
    next.addEventListener("click", () => browse(1));
    dialog.querySelector("[data-close]")?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) { dialog.close(); return; }
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("[data-camera-src]");
      if (!button) return;
      const group = button.closest(".camera-views")!;
      const image = group.querySelector("img")!;
      image.src = button.dataset.cameraSrc!;
      image.alt = `Task ${current?.dataset.taskCard} · ${button.textContent.trim()}`;
      group.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      body.querySelector("video")?.pause();
      body.replaceChildren();
      current = undefined;
      if (cards.some(card => `#${card.id}` === location.hash)) {
        if (history.state?.catalogTask) history.back();
        else history.replaceState(history.state, "", location.pathname + location.search);
      }
      if (trigger && !trigger.closest("[hidden]")) trigger.focus({ preventScroll: true });
      trigger = undefined;
    });
  }

  root.querySelectorAll<HTMLElement>("[data-explorer-controls], [data-explorer-platforms], [data-explorer-bar]").forEach(element => { element.hidden = false; });
  panel.setAttribute("role", "tabpanel");
  readLocation();
  followHash();
  window.addEventListener("popstate", () => { if (observedSearch !== location.search) readLocation(); followHash(); });
  window.addEventListener("hashchange", followHash);
}

const themeToggle = document.querySelector("#theme-toggle");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const themeKey = "johnaxer-theme";

function updateThemeButton() {
  const savedTheme = document.documentElement.dataset.theme;
  const dark = savedTheme ? savedTheme === "dark" : systemTheme.matches;
  themeToggle.setAttribute("aria-pressed", String(dark));
}

try {
  const savedTheme = localStorage.getItem(themeKey);
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  // The current page can still switch themes when storage is unavailable.
}
updateThemeButton();
themeToggle.hidden = false;
systemTheme.addEventListener("change", updateThemeButton);
themeToggle.addEventListener("click", () => {
  const theme = themeToggle.getAttribute("aria-pressed") === "true" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // The selection still applies for the current visit.
  }
  updateThemeButton();
});

function createElement(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function createCard(entry, category) {
  const listItem = createElement("li");
  const card = createElement("article", "", "data-card");
  const heading = createElement("h3");
  const url = new URL(entry.url, document.baseURI);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Unsupported link protocol");
  }

  const link = createElement("a", entry.title);
  link.href = url.href;
  heading.append(link);
  if (category) card.append(createElement("p", category, "category"));
  card.append(heading, createElement("p", entry.description));
  if (entry.source) card.append(createElement("p", entry.source, "source"));

  if (entry.tags?.length) {
    const tags = createElement("ul", "", "tags");
    for (const tag of entry.tags) tags.append(createElement("li", tag));
    card.append(tags);
  }
  listItem.append(card);
  return listItem;
}

async function fetchEntries(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const entries = await response.json();
  if (!Array.isArray(entries)) throw new Error("Expected a JSON array");
  return entries;
}

async function loadResources() {
  const list = document.querySelector("#resource-list");
  const filters = document.querySelector("#resource-filters");
  const status = document.querySelector("#resource-status");
  status.textContent = "正在載入教學資源…";
  try {
    const entries = await fetchEntries("./data/resources.json");
    const resources = entries.map((entry) => ({
      category: entry.category,
      card: createCard(entry, entry.category),
    }));
    if (!resources.length) {
      status.textContent = "目前沒有教學資源。";
      return;
    }

    const options = [null, ...new Set(resources.map(({ category }) => category))];
    function showCategory(selectedCategory) {
      let count = 0;
      for (const [index, button] of Array.from(filters.children).entries()) {
        button.setAttribute("aria-pressed", String(options[index] === selectedCategory));
      }
      for (const { category, card } of resources) {
        card.hidden = selectedCategory !== null && category !== selectedCategory;
        if (!card.hidden) count += 1;
      }
      status.textContent = `顯示 ${count} 筆教學資源`;
    }

    for (const category of options) {
      const button = createElement("button", category ?? "全部", "filter-button");
      button.type = "button";
      button.setAttribute("aria-controls", "resource-list");
      button.addEventListener("click", () => showCategory(category));
      filters.append(button);
    }
    list.replaceChildren(...resources.map(({ card }) => card));
    showCategory(null);
    filters.hidden = false;
  } catch {
    status.textContent = "無法載入教學資源。請透過網站網址或本機 HTTP 預覽重新開啟。";
  }
}

async function loadProjects() {
  const list = document.querySelector("#project-list");
  const status = document.querySelector("#project-status");
  status.textContent = "正在載入開發專案…";
  try {
    const entries = await fetchEntries("./data/projects.json");
    list.replaceChildren(...entries.map((entry) => createCard(entry)));
    status.textContent = entries.length ? "" : "目前沒有公開的開發專案。";
  } catch {
    status.textContent = "無法載入專案清單，可透過下方連結瀏覽公開儲存庫。";
  }
}

loadResources();
loadProjects();

// Temel ölçek: 1 cm = 4 px (zoom %100 iken)
const BASE_PX_PER_CM = 4;
const LEGACY_STORAGE_KEY = "panotasarim_autosave_v1";
const PROJECTS_KEY = "panotasarim_projects_v1";
const CUSTOM_ITEMS_KEY = "panotasarim_custom_items_v1";
const DARK_MODE_KEY = "panotasarim_dark_mode";

const state = {
  projectId: null,
  projectName: "Adsız Pano",
  boardWidth: 150,
  boardHeight: 100,
  theme: "cork",
  zoom: 1,
  panX: 80,
  panY: 60,
  snap: true,
  allowOutside: true,
  items: [], // { id, type, x, y, w, h, color, label, text, photo, drawing, z, locked }
  connections: [], // { id, fromId, toId }
  tasks: [], // { id, itemId, title, sub, owner, done }
  selectedIds: new Set(),
  nextZ: 1,
};

let clipboard = [];
const history = [];
const redoStack = [];
const MAX_HISTORY = 40;
const itemElements = new Map();

// DOM Elemanları
const homeTemplatesGrid = document.getElementById("homeTemplatesGrid");
const canvaQuickSection = document.getElementById("canvaQuickSection");
const canvaTemplatesSection = document.getElementById("canvaTemplatesSection");
const canvaProjectsSection = document.getElementById("canvaProjectsSection");
const canvaProjectsTitle = document.getElementById("canvaProjectsTitle");
const homeSearchInput = document.getElementById("homeSearchInput");
const createProjectModal = document.getElementById("createProjectModal");
const openCreateModalBtn = document.getElementById("openCreateModalBtn");
const closeCreateModalBtn = document.getElementById("closeCreateModalBtn");
const quickCustomSizeBtn = document.getElementById("quickCustomSizeBtn");
const projectsCountBadge = document.getElementById("projectsCountBadge");
const trashCountBadge = document.getElementById("trashCountBadge");
const emptyTrashBtn = document.getElementById("emptyTrashBtn");
const confirmModal = document.getElementById("confirmModal");
const confirmModalTitle = document.getElementById("confirmModalTitle");
const confirmModalText = document.getElementById("confirmModalText");
const confirmOkBtn = document.getElementById("confirmOkBtn");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const homeScreen = document.getElementById("homeScreen");
const editorScreen = document.getElementById("editorScreen");
const projectsGrid = document.getElementById("projectsGrid");
const backHomeBtn = document.getElementById("backHomeBtn");
const mobileSidebarBtn = document.getElementById("mobileSidebarBtn");
const mobileLayersBtn = document.getElementById("mobileLayersBtn");
const sidebarEl = document.querySelector(".sidebar");
const layersPanelEl = document.querySelector(".layers-panel");
const activeProjectNameInput = document.getElementById("activeProjectNameInput");
const homeDarkModeBtn = document.getElementById("homeDarkModeBtn");
const canvasArea = document.getElementById("canvasArea");
const alignBar = document.getElementById("alignBar");
const stageEl = document.getElementById("stage");
const boardEl = document.getElementById("board");
const marqueeBox = document.getElementById("marqueeBox");
const boardWidthInput = document.getElementById("boardWidthInput");
const boardHeightInput = document.getElementById("boardHeightInput");
const boardThemeSelect = document.getElementById("boardThemeSelect");
const boardDimensionsLabel = document.getElementById("boardDimensionsLabel");
const snapToggle = document.getElementById("snapToggle");
const allowOutsideToggle = document.getElementById("allowOutsideToggle");
const zoomLabel = document.getElementById("zoomLabel");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const darkModeBtn = document.getElementById("darkModeBtn");
const layersListEl = document.getElementById("layersList");
const layersCountEl = document.getElementById("layersCount");
const contextMenu = document.getElementById("contextMenu");
const hiddenColorPicker = document.getElementById("hiddenColorPicker");
const hiddenPhotoInput = document.getElementById("hiddenPhotoInput");
const toastEl = document.getElementById("toast");
const toastMsgEl = document.getElementById("toastMsg");
const toastUndoBtn = document.getElementById("toastUndoBtn");

// Modallar
const textModal = document.getElementById("textModal");
const itemTextInput = document.getElementById("itemTextInput");
const drawModal = document.getElementById("drawModal");
const drawCanvas = document.getElementById("drawCanvas");
const drawCtx = drawCanvas.getContext("2d");
const drawColor = document.getElementById("drawColor");
const drawSize = document.getElementById("drawSize");
const tasksModal = document.getElementById("tasksModal");
const tasksListEl = document.getElementById("tasksList");
const tasksProgressText = document.getElementById("tasksProgressText");
const tasksProgressFill = document.getElementById("tasksProgressFill");

let contextTargetId = null;
let textModalTargetId = null;
let drawModalTargetId = null;
let photoTargetId = null;
let colorTargetIds = [];
let pendingConnectFromId = null;
let spacePressed = false;
let pendingBoardSnap = null;
let homeView = "home"; // "home" | "projects" | "templates" | "trash"
let homeSearchQuery = "";
let pendingConfirmAction = null;
let customUndoAction = null;

// --- Hazır Okul Panosu Şablonları ---
const TEMPLATES = {
  ataturk: {
    boardWidth: 160,
    boardHeight: 100,
    theme: "dark",
    items: [
      { type: "banner", x: 35, y: 5, w: 90, h: 12, color: "#dc2626", label: "Başlık", text: "MUSTAFA KEMAL ATATÜRK" },
      { type: "paper", x: 10, y: 24, w: 29.7, h: 42, color: "#ffffff", label: "A3 Dikey", text: "İSTİKLAL MARŞI" },
      { type: "paper", x: 55, y: 22, w: 50, h: 46, color: "#fef2f2", label: "Portre", text: "Atatürk Portresi\n(Sağ tıkla fotoğraf yükle)" },
      { type: "paper", x: 120, y: 24, w: 29.7, h: 42, color: "#ffffff", label: "A3 Dikey", text: "GENÇLİĞE HİTABE" },
      { type: "banner", x: 40, y: 76, w: 80, h: 14, color: "#fef08a", label: "Söz", text: "\"Hayatta en hakiki mürşit ilimdir.\"" },
      { type: "star", x: 12, y: 4, w: 14, h: 14, color: "#ffffff", label: "Yıldız", text: "" },
      { type: "star", x: 134, y: 4, w: 14, h: 14, color: "#ffffff", label: "Yıldız", text: "" },
    ],
  },
  "belirli-gunler": {
    boardWidth: 150,
    boardHeight: 100,
    theme: "cork",
    items: [
      { type: "banner", x: 30, y: 5, w: 90, h: 12, color: "#fee2e2", label: "Başlık", text: "BELİRLİ GÜNLER VE HAFTALAR" },
      { type: "paper", x: 12, y: 23, w: 21, h: 29.7, color: "#ffffff", label: "A4", text: "Günün Anlamı" },
      { type: "paper", x: 41, y: 23, w: 21, h: 29.7, color: "#fef9c3", label: "A4", text: "Şiir" },
      { type: "paper", x: 70, y: 23, w: 21, h: 29.7, color: "#e0f2fe", label: "A4", text: "Tarihçe" },
      { type: "paper", x: 99, y: 23, w: 38, h: 29.7, color: "#dcfce7", label: "Görsel", text: "Etkinlik Fotoğrafları" },
      { type: "note", x: 15, y: 62, w: 25, h: 25, color: "#fce7f3", label: "Not", text: "Öğrenci Çalışması 1" },
      { type: "note", x: 50, y: 62, w: 25, h: 25, color: "#fef08a", label: "Not", text: "Öğrenci Çalışması 2" },
      { type: "note", x: 85, y: 62, w: 25, h: 25, color: "#e0f2fe", label: "Not", text: "Öğrenci Çalışması 3" },
      { type: "circle", x: 118, y: 64, w: 20, h: 20, color: "#dcfce7", label: "Daire", text: "Slogan" },
    ],
  },
  gazete: {
    boardWidth: 160,
    boardHeight: 110,
    theme: "blue",
    items: [
      { type: "banner", x: 20, y: 6, w: 120, h: 14, color: "#fef08a", label: "Manşet", text: "SINIF GAZETEMİZ — AYLIK BÜLTEN" },
      { type: "paper", x: 10, y: 26, w: 29.7, h: 42, color: "#ffffff", label: "A3", text: "AYIN KONUSU & RÖPORTAJ" },
      { type: "paper", x: 46, y: 26, w: 21, h: 29.7, color: "#e0f2fe", label: "A4", text: "Haberler" },
      { type: "paper", x: 72, y: 26, w: 21, h: 29.7, color: "#fef9c3", label: "A4", text: "Kitap Önerisi" },
      { type: "paper", x: 98, y: 26, w: 21, h: 29.7, color: "#dcfce7", label: "A4", text: "Bilmece & Bulmaca" },
      { type: "paper", x: 124, y: 26, w: 26, h: 29.7, color: "#fce7f3", label: "Karikatür", text: "Ayın Çizimi" },
      { type: "banner", x: 46, y: 62, w: 104, h: 36, color: "#ffffff", label: "Galeri", text: "Etkinliklerden Kareler" },
      { type: "note", x: 10, y: 74, w: 29.7, h: 24, color: "#fee2e2", label: "Duyuru", text: "Doğum Günleri" },
    ],
  },
  bilim: {
    boardWidth: 150,
    boardHeight: 100,
    theme: "green",
    items: [
      { type: "banner", x: 30, y: 5, w: 90, h: 12, color: "#e0f2fe", label: "Başlık", text: "BİLİM VE TEKNOLOJİ KÖŞESİ" },
      { type: "circle", x: 14, y: 25, w: 24, h: 24, color: "#fef08a", label: "Buluş", text: "Ayın\nBilim İnsanı" },
      { type: "paper", x: 44, y: 23, w: 29.7, h: 21, color: "#ffffff", label: "A4 Yatay", text: "Biliyor muydunuz?" },
      { type: "paper", x: 80, y: 23, w: 29.7, h: 21, color: "#dcfce7", label: "A4 Yatay", text: "Deney Köşesi" },
      { type: "paper", x: 116, y: 23, w: 21, h: 29.7, color: "#fef9c3", label: "A4 Dikey", text: "Uzay & Evren" },
      { type: "paper", x: 14, y: 56, w: 42, h: 29.7, color: "#ffffff", label: "A3 Yatay", text: "Proje Afişi / İnfografik" },
      { type: "paper", x: 64, y: 56, w: 42, h: 29.7, color: "#e0f2fe", label: "A3 Yatay", text: "Teknoloji Haberleri" },
      { type: "star", x: 118, y: 62, w: 20, h: 20, color: "#fef08a", label: "Yıldız", text: "Merak Et!" },
    ],
  },
};

// --- Başlatma & Ekran Geçişleri ---
async function init() {
  initDarkMode();
  migrateLegacyProject();
  renderCustomItemsPalette();
  bindEvents();
  updateHistoryButtons();

  const loadedFromHash = await loadFromUrlHash();
  if (loadedFromHash) {
    createProjectFromCurrentState("Paylaşılan Pano");
    showEditor();
  } else {
    showHome();
  }
}

function initDarkMode() {
  const saved = localStorage.getItem(DARK_MODE_KEY) === "1";
  document.body.classList.toggle("dark-mode", saved);
  const label = saved ? "Aydınlık Mod" : "Karanlık Mod";
  darkModeBtn.textContent = saved ? "Aydınlık" : "Karanlık";
  if (homeDarkModeBtn) homeDarkModeBtn.textContent = label;
}

function toggleDarkMode() {
  const isDark = document.body.classList.toggle("dark-mode");
  const label = isDark ? "Aydınlık Mod" : "Karanlık Mod";
  darkModeBtn.textContent = isDark ? "Aydınlık" : "Karanlık";
  if (homeDarkModeBtn) homeDarkModeBtn.textContent = label;
  localStorage.setItem(DARK_MODE_KEY, isDark ? "1" : "0");
}

function showHome() {
  if (state.projectId) saveToLocalStorage();
  editorScreen.hidden = true;
  homeScreen.hidden = false;
  renderHomeView();
}

function renderHomeView() {
  document.querySelectorAll(".canva-nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.homeView === homeView);
  });

  canvaQuickSection.hidden = homeView !== "home";
  canvaTemplatesSection.hidden = !(homeView === "home" || homeView === "templates");
  canvaProjectsSection.hidden = homeView === "templates";

  if (homeView === "trash") {
    canvaProjectsTitle.textContent = "Çöp Kutusu";
  } else if (homeView === "projects") {
    canvaProjectsTitle.textContent = "Tüm Projelerim";
  } else {
    canvaProjectsTitle.textContent = "Son Tasarımlar";
  }

  renderHomeTemplates();
  renderProjectsGrid();
}

function openConfirmModal(title, text, onConfirm, okLabel = "Evet, Sil") {
  confirmModalTitle.textContent = title;
  confirmModalText.textContent = text;
  confirmOkBtn.textContent = okLabel;
  pendingConfirmAction = onConfirm;
  confirmModal.hidden = false;
}

function buildMiniPreview(data) {
  const bw = data.boardWidth || 150;
  const bh = data.boardHeight || 100;
  const preview = document.createElement("div");
  preview.className = `mini-board-preview theme-${data.theme || "cork"}`;

  for (const it of data.items || []) {
    const el = document.createElement("div");
    el.className = "mini-board-item" + (it.type === "circle" ? " shape-circle" : "");
    el.style.left = `${Math.max(0, Math.min(100, (it.x / bw) * 100))}%`;
    el.style.top = `${Math.max(0, Math.min(100, (it.y / bh) * 100))}%`;
    el.style.width = `${Math.max(2, (it.w / bw) * 100)}%`;
    el.style.height = `${Math.max(2, (it.h / bh) * 100)}%`;
    el.style.backgroundColor = it.color || "#ffffff";
    preview.appendChild(el);
  }

  const sizeTag = document.createElement("span");
  sizeTag.className = "mini-board-size-tag";
  sizeTag.textContent = `${bw}×${bh} cm`;
  preview.appendChild(sizeTag);
  return preview;
}

function renderHomeTemplates() {
  if (!homeTemplatesGrid) return;
  const meta = {
    ataturk: { title: "Atatürk Köşesi", sub: "160 × 100 cm • Koyu Tema" },
    "belirli-gunler": { title: "Belirli Günler & Haftalar", sub: "150 × 100 cm • Mantar Pano" },
    gazete: { title: "Sınıf Gazetesi", sub: "160 × 110 cm • Mavi Kumaş" },
    bilim: { title: "Bilim & Teknoloji", sub: "150 × 100 cm • Yeşil Kumaş" },
  };
  homeTemplatesGrid.innerHTML = "";
  const q = homeSearchQuery.trim().toLowerCase();
  for (const [key, tpl] of Object.entries(TEMPLATES)) {
    if (q && !meta[key].title.toLowerCase().includes(q) && !meta[key].sub.toLowerCase().includes(q)) {
      continue;
    }
    const card = document.createElement("button");
    card.className = "home-template-card";
    card.appendChild(buildMiniPreview(tpl));

    const strong = document.createElement("strong");
    strong.textContent = meta[key].title;
    const small = document.createElement("small");
    small.textContent = meta[key].sub;
    card.append(strong, small);

    card.onclick = () => startFromTemplate(key, meta[key].title);
    homeTemplatesGrid.appendChild(card);
  }
}

function startFromTemplate(key, titleText) {
  const tpl = TEMPLATES[key];
  if (!tpl) return;
  history.length = 0;
  redoStack.length = 0;
  updateHistoryButtons();
  state.boardWidth = tpl.boardWidth;
  state.boardHeight = tpl.boardHeight;
  state.theme = tpl.theme;
  state.nextZ = 1;
  state.items = tpl.items.map((it) => ({
    ...it,
    id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    photo: null,
    drawing: null,
    z: state.nextZ++,
    locked: false,
  }));
  state.selectedIds.clear();
  boardWidthInput.value = state.boardWidth;
  boardHeightInput.value = state.boardHeight;
  boardThemeSelect.value = state.theme;
  createProjectFromCurrentState(titleText || "Şablon Pano");
  showEditor();
}

function showEditor() {
  homeScreen.hidden = true;
  editorScreen.hidden = false;
  activeProjectNameInput.value = state.projectName || "Adsız Pano";
  fitToScreen();
  renderBoard();
}

// --- Çoklu Proje Yönetimi (LocalStorage) ---
function getAllProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAllProjects(projects) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Kota aşımı olursa sessizce geç
  }
}

function migrateLegacyProject() {
  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacy) return;
    const data = JSON.parse(legacy);
    if (data && Array.isArray(data.items) && data.items.length > 0) {
      const projects = getAllProjects();
      projects.unshift({
        id: "proj_" + Date.now(),
        name: "Önceki Çalışmam",
        updatedAt: Date.now(),
        data,
      });
      saveAllProjects(projects);
    }
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Yoksay
  }
}

function createProjectFromCurrentState(name) {
  const projects = getAllProjects();
  const id = "proj_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
  state.projectId = id;
  state.projectName = name || "Adsız Pano";
  projects.unshift({
    id,
    name: state.projectName,
    updatedAt: Date.now(),
    data: getExportData(),
  });
  saveAllProjects(projects);
}

function openProject(projectId) {
  const projects = getAllProjects();
  const proj = projects.find((p) => p.id === projectId);
  if (!proj) return;
  history.length = 0;
  redoStack.length = 0;
  updateHistoryButtons();
  state.projectId = proj.id;
  state.projectName = proj.name || "Adsız Pano";
  applyImportedData(proj.data, false);
  showEditor();
}

function renderProjectsGrid() {
  const all = getAllProjects();
  const q = homeSearchQuery.trim().toLowerCase();
  const activeProjects = all
    .filter((p) => !p.deletedAt)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const trashProjects = all
    .filter((p) => p.deletedAt)
    .sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));

  projectsCountBadge.textContent = activeProjects.length;
  trashCountBadge.textContent = trashProjects.length;

  const isTrash = homeView === "trash";
  emptyTrashBtn.hidden = !(isTrash && trashProjects.length > 0);

  let listToShow = isTrash ? trashProjects : activeProjects;
  if (q) {
    listToShow = listToShow.filter((p) => (p.name || "").toLowerCase().includes(q));
  }

  if (listToShow.length === 0) {
    projectsGrid.innerHTML = isTrash
      ? '<div class="projects-empty">Çöp kutusu boş. Sildiğin projeler önce buraya taşınır.</div>'
      : '<div class="projects-empty">Henüz kayıtlı bir pano projen yok. Soldan <b>+ Tasarım oluştur</b> veya hızlı boyutlardan birini seçerek başla!</div>';
    return;
  }

  projectsGrid.innerHTML = "";
  for (const proj of listToShow) {
    const d = proj.data || {};
    const card = document.createElement("div");
    card.className = "project-card";

    const preview = buildMiniPreview(d);
    if (!isTrash) {
      preview.onclick = () => openProject(proj.id);
    }

    const title = document.createElement("div");
    title.className = "project-card-title";
    title.textContent = proj.name || "Adsız Pano";

    const meta = document.createElement("div");
    meta.className = "project-card-meta";
    const count = Array.isArray(d.items) ? d.items.length : 0;
    const ts = isTrash ? proj.deletedAt : proj.updatedAt;
    const dateStr = ts ? new Date(ts).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" }) : "";
    meta.textContent = `${count} öğe • ${dateStr}`;

    const actions = document.createElement("div");
    actions.className = "project-card-actions";

    if (!isTrash) {
      const openBtn = document.createElement("button");
      openBtn.className = "btn btn-primary";
      openBtn.style.flex = "1";
      openBtn.textContent = "Aç";
      openBtn.onclick = () => openProject(proj.id);

      const dupBtn = document.createElement("button");
      dupBtn.className = "btn btn-secondary";
      dupBtn.title = "Çoğalt";
      dupBtn.textContent = "📋";
      dupBtn.onclick = () => {
        const list = getAllProjects();
        list.unshift({
          id: "proj_" + Date.now(),
          name: `${proj.name} (Kopya)`,
          updatedAt: Date.now(),
          data: JSON.parse(JSON.stringify(proj.data)),
        });
        saveAllProjects(list);
        renderProjectsGrid();
      };

      const trashBtn = document.createElement("button");
      trashBtn.className = "btn btn-danger";
      trashBtn.title = "Çöp Kutusuna Taşı";
      trashBtn.textContent = "🗑️";
      trashBtn.onclick = () => {
        openConfirmModal(
          "Projeyi Çöp Kutusuna Taşı",
          `"${proj.name}" çöp kutusuna taşınacak. İstediğin zaman Çöp Kutusu sekmesinden geri yükleyebilirsin.`,
          () => {
            const list = getAllProjects();
            const target = list.find((p) => p.id === proj.id);
            if (target) target.deletedAt = Date.now();
            saveAllProjects(list);
            if (state.projectId === proj.id) state.projectId = null;
            renderProjectsGrid();
            showToast(`"${proj.name}" çöp kutusuna taşındı.`, () => {
              const restoredList = getAllProjects();
              const item = restoredList.find((p) => p.id === proj.id);
              if (item) delete item.deletedAt;
              saveAllProjects(restoredList);
              renderProjectsGrid();
            });
          },
          "Çöp Kutusuna Taşı"
        );
      };

      actions.append(openBtn, dupBtn, trashBtn);
    } else {
      const restoreBtn = document.createElement("button");
      restoreBtn.className = "btn btn-primary";
      restoreBtn.style.flex = "1";
      restoreBtn.textContent = "♻️ Geri Yükle";
      restoreBtn.onclick = () => {
        const list = getAllProjects();
        const target = list.find((p) => p.id === proj.id);
        if (target) delete target.deletedAt;
        saveAllProjects(list);
        renderProjectsGrid();
        showToast(`"${proj.name}" geri yüklendi.`);
      };

      const permDelBtn = document.createElement("button");
      permDelBtn.className = "btn btn-danger";
      permDelBtn.textContent = "Kalıcı Sil";
      permDelBtn.onclick = () => {
        openConfirmModal(
          "Projeyi Kalıcı Sil",
          `"${proj.name}" kalıcı olarak silinecek ve bir daha geri getirilemeyecek. Emin misin?`,
          () => {
            const list = getAllProjects().filter((p) => p.id !== proj.id);
            saveAllProjects(list);
            renderProjectsGrid();
            showToast("Proje kalıcı olarak silindi.");
          }
        );
      };

      actions.append(restoreBtn, permDelBtn);
    }

    card.append(preview, title, meta, actions);
    projectsGrid.appendChild(card);
  }
}

function fitToScreen() {
  const areaRect = canvasArea.getBoundingClientRect();
  if (!areaRect.width || !areaRect.height) return;
  const pad = 80;
  const bw = state.boardWidth * BASE_PX_PER_CM;
  const bh = state.boardHeight * BASE_PX_PER_CM;
  const zoomX = (areaRect.width - pad) / bw;
  const zoomY = (areaRect.height - pad) / bh;
  state.zoom = Math.min(1.5, Math.max(0.25, Number(Math.min(zoomX, zoomY).toFixed(2))));
  centerBoard();
  applyTransform();
}

function centerBoard() {
  const areaRect = canvasArea.getBoundingClientRect();
  const bw = state.boardWidth * BASE_PX_PER_CM * state.zoom;
  const bh = state.boardHeight * BASE_PX_PER_CM * state.zoom;
  state.panX = Math.round((areaRect.width - bw) / 2);
  state.panY = Math.round((areaRect.height - bh) / 2);
}

function showToast(msg, undoOption = false) {
  toastMsgEl.textContent = msg;
  if (typeof undoOption === "function") {
    customUndoAction = undoOption;
    toastUndoBtn.hidden = false;
  } else if (undoOption === true) {
    customUndoAction = null;
    toastUndoBtn.hidden = false;
  } else {
    customUndoAction = null;
    toastUndoBtn.hidden = true;
  }
  toastEl.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toastEl.hidden = true;
  }, undoOption ? 4500 : 2600);
}

toastUndoBtn.onclick = () => {
  toastEl.hidden = true;
  if (customUndoAction) {
    const fn = customUndoAction;
    customUndoAction = null;
    fn();
  } else {
    undo();
  }
};

// --- LocalStorage Oto-Kayıt ---
function saveToLocalStorage() {
  if (!state.projectId) return;
  const projects = getAllProjects();
  const idx = projects.findIndex((p) => p.id === state.projectId);
  const entry = {
    id: state.projectId,
    name: state.projectName || "Adsız Pano",
    updatedAt: Date.now(),
    data: getExportData(),
  };
  if (idx >= 0) projects[idx] = entry;
  else projects.unshift(entry);
  saveAllProjects(projects);
}

// --- Undo / Redo ---
function snapshot() {
  return JSON.stringify({
    boardWidth: state.boardWidth,
    boardHeight: state.boardHeight,
    theme: state.theme,
    nextZ: state.nextZ,
    selectedIds: Array.from(state.selectedIds),
    items: state.items,
  });
}

function pushHistory(customSnap = null) {
  history.push(customSnap || snapshot());
  if (history.length > MAX_HISTORY) history.shift();
  redoStack.length = 0;
  updateHistoryButtons();
  saveToLocalStorage();
}

function restoreSnapshot(snapStr) {
  const data = JSON.parse(snapStr);
  state.boardWidth = data.boardWidth;
  state.boardHeight = data.boardHeight;
  state.theme = data.theme;
  state.nextZ = data.nextZ || 1;
  state.items = data.items;
  state.selectedIds = new Set(data.selectedIds || []);
  boardWidthInput.value = state.boardWidth;
  boardHeightInput.value = state.boardHeight;
  boardThemeSelect.value = state.theme;
  renderBoard();
  saveToLocalStorage();
}

function undo() {
  if (history.length === 0) return;
  redoStack.push(snapshot());
  restoreSnapshot(history.pop());
  updateHistoryButtons();
}

function redo() {
  if (redoStack.length === 0) return;
  history.push(snapshot());
  restoreSnapshot(redoStack.pop());
  updateHistoryButtons();
}

function updateHistoryButtons() {
  undoBtn.disabled = history.length === 0;
  redoBtn.disabled = redoStack.length === 0;
}

// --- Clamp Yardımcıları ---
function clampItem(item) {
  item.x = Math.max(0, Math.min(Math.max(0, state.boardWidth - item.w), item.x));
  item.y = Math.max(0, Math.min(Math.max(0, state.boardHeight - item.h), item.y));
}

function clampAllItems() {
  if (state.allowOutside) return;
  for (const item of state.items) {
    clampItem(item);
  }
}

// --- Hizalama Kılavuzları (Smart Guides) ---
function clearGuides() {
  boardEl.querySelectorAll(".guide-line").forEach((g) => g.remove());
}

function drawGuides(vLines, hLines) {
  clearGuides();
  for (const xCm of vLines) {
    const line = document.createElement("div");
    line.className = "guide-line vertical";
    line.style.left = `${xCm * BASE_PX_PER_CM}px`;
    boardEl.appendChild(line);
  }
  for (const yCm of hLines) {
    const line = document.createElement("div");
    line.className = "guide-line horizontal";
    line.style.top = `${yCm * BASE_PX_PER_CM}px`;
    boardEl.appendChild(line);
  }
}

function computeSnapWithGuides(activeItem, rawX, rawY) {
  const threshold = 1.5; // cm
  const vLines = [];
  const hLines = [];

  // Aday X ve Y çizgileri (pano kenarları + pano merkezi + diğer öğeler)
  const xTargets = [0, state.boardWidth / 2, state.boardWidth];
  const yTargets = [0, state.boardHeight / 2, state.boardHeight];

  for (const other of state.items) {
    if (state.selectedIds.has(other.id)) continue;
    xTargets.push(other.x, other.x + other.w / 2, other.x + other.w);
    yTargets.push(other.y, other.y + other.h / 2, other.y + other.h);
  }

  let bestX = rawX;
  let minDx = threshold;
  const activeXPoints = [
    { offset: 0 },
    { offset: activeItem.w / 2 },
    { offset: activeItem.w },
  ];

  for (const pt of activeXPoints) {
    for (const target of xTargets) {
      const diff = target - (rawX + pt.offset);
      if (Math.abs(diff) < minDx) {
        minDx = Math.abs(diff);
        bestX = rawX + diff;
      }
    }
  }
  for (const pt of activeXPoints) {
    if (xTargets.some((t) => Math.abs(t - (bestX + pt.offset)) < 0.05)) {
      vLines.push(bestX + pt.offset);
    }
  }

  let bestY = rawY;
  let minDy = threshold;
  const activeYPoints = [
    { offset: 0 },
    { offset: activeItem.h / 2 },
    { offset: activeItem.h },
  ];

  for (const pt of activeYPoints) {
    for (const target of yTargets) {
      const diff = target - (rawY + pt.offset);
      if (Math.abs(diff) < minDy) {
        minDy = Math.abs(diff);
        bestY = rawY + diff;
      }
    }
  }
  for (const pt of activeYPoints) {
    if (yTargets.some((t) => Math.abs(t - (bestY + pt.offset)) < 0.05)) {
      hLines.push(bestY + pt.offset);
    }
  }

  if (vLines.length === 0) bestX = Math.round(rawX);
  if (hLines.length === 0) bestY = Math.round(rawY);

  return { x: Number(bestX.toFixed(1)), y: Number(bestY.toFixed(1)), vLines, hLines };
}

// --- Render & Hızlı Güncelleme ---
function applyTransform() {
  stageEl.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
}

function syncSelectionClasses() {
  for (const [id, el] of itemElements.entries()) {
    el.classList.toggle("selected", state.selectedIds.has(id));
  }
  if (alignBar) alignBar.hidden = state.selectedIds.size < 2;
  renderLayers();
  renderConnections();
}

function syncItemRect(item) {
  const el = itemElements.get(item.id);
  if (!el) return;
  el.style.left = `${item.x * BASE_PX_PER_CM}px`;
  el.style.top = `${item.y * BASE_PX_PER_CM}px`;
  el.style.width = `${item.w * BASE_PX_PER_CM}px`;
  el.style.height = `${item.h * BASE_PX_PER_CM}px`;
  el.style.transform = `rotate(${item.angle || 0}deg)`;
  const dynamicFont = Math.max(9, Math.min(28, Math.min(item.w, item.h) * BASE_PX_PER_CM * 0.16));
  el.style.fontSize = `${dynamicFont.toFixed(1)}px`;
  const sizeTag = el.querySelector(".board-item-size");
  if (sizeTag) sizeTag.textContent = `${item.w}×${item.h}`;
  renderConnections();
}

function renderConnections() {
  const svg = document.getElementById("connectionsLayer");
  if (!svg) return;
  svg.innerHTML = `
    <defs>
      <marker id="connArrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
        <polygon points="0 0, 10 3.5, 0 7" fill="#2563eb" />
      </marker>
    </defs>
  `;
  for (const conn of state.connections) {
    const a = state.items.find((i) => i.id === conn.fromId);
    const b = state.items.find((i) => i.id === conn.toId);
    if (!a || !b) continue;
    const x1 = (a.x + a.w / 2) * BASE_PX_PER_CM;
    const y1 = (a.y + a.h / 2) * BASE_PX_PER_CM;
    const x2 = (b.x + b.w / 2) * BASE_PX_PER_CM;
    const y2 = (b.y + b.h / 2) * BASE_PX_PER_CM;

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("class", "connection-line");
    line.setAttribute("marker-end", "url(#connArrow)");
    line.title = "Bağlantıyı silmek için tıkla";
    line.onclick = (e) => {
      e.stopPropagation();
      pushHistory();
      state.connections = state.connections.filter((c) => c.id !== conn.id);
      renderConnections();
      saveToLocalStorage();
      showToast("Bağlantı silindi.");
    };
    svg.appendChild(line);
  }
}

function createLayerRow(item) {
  const row = document.createElement("div");
  row.className = "layer-row" + (state.selectedIds.has(item.id) ? " selected" : "");
  row.dataset.id = item.id;

  const dot = document.createElement("span");
  dot.className = "layer-color-dot";
  dot.style.backgroundColor = item.color;

  const name = document.createElement("span");
  name.className = "layer-name";
  name.textContent = item.text ? item.text.split("\n")[0] : item.label || `${item.w}×${item.h}`;

  const actions = document.createElement("div");
  actions.className = "layer-actions";

  const upBtn = document.createElement("button");
  upBtn.title = "Öne Al";
  upBtn.textContent = "▲";
  upBtn.onclick = (e) => {
    e.stopPropagation();
    pushHistory();
    item.z = state.nextZ++;
    renderBoard();
    saveToLocalStorage();
  };

  const lockBtn = document.createElement("button");
  lockBtn.title = item.locked ? "Kilidi Aç" : "Kilitle";
  lockBtn.textContent = item.locked ? "🔒" : "🔓";
  lockBtn.onclick = (e) => {
    e.stopPropagation();
    pushHistory();
    item.locked = !item.locked;
    renderBoard();
    saveToLocalStorage();
  };

  const delBtn = document.createElement("button");
  delBtn.title = "Sil";
  delBtn.textContent = "✕";
  delBtn.onclick = (e) => {
    e.stopPropagation();
    pushHistory();
    state.items = state.items.filter((i) => i.id !== item.id);
    state.selectedIds.delete(item.id);
    renderBoard();
    saveToLocalStorage();
  };

  actions.append(upBtn, lockBtn, delBtn);
  row.append(dot, name, actions);

  row.onclick = (e) => {
    if (e.shiftKey) {
      if (state.selectedIds.has(item.id)) state.selectedIds.delete(item.id);
      else state.selectedIds.add(item.id);
    } else {
      state.selectedIds = new Set([item.id]);
    }
    syncSelectionClasses();
  };
  row.oncontextmenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openLayerContextMenu(e.clientX, e.clientY, item.id);
  };
  return row;
}

const layerContextMenu = document.getElementById("layerContextMenu");
let layerContextTargetId = null;

function openLayerContextMenu(x, y, itemId) {
  layerContextTargetId = itemId;
  layerContextMenu.style.left = `${x}px`;
  layerContextMenu.style.top = `${y}px`;
  layerContextMenu.hidden = false;
}

window.addEventListener("click", (e) => {
  if (!e.target.closest("#layerContextMenu")) {
    layerContextMenu.hidden = true;
  }
});

function focusItemOnBoard(item) {
  if (!item) return;
  state.selectedIds = new Set([item.id]);
  const areaRect = canvasArea.getBoundingClientRect();
  const cxCm = item.x + item.w / 2;
  const cyCm = item.y + item.h / 2;
  state.panX = Math.round(areaRect.width / 2 - cxCm * BASE_PX_PER_CM * state.zoom);
  state.panY = Math.round(areaRect.height / 2 - cyCm * BASE_PX_PER_CM * state.zoom);
  applyTransform();
  syncSelectionClasses();
}

document.getElementById("layerFindBtn").onclick = () => {
  layerContextMenu.hidden = true;
  const item = state.items.find((i) => i.id === layerContextTargetId);
  focusItemOnBoard(item);
};
document.getElementById("layerBringFrontBtn").onclick = () => {
  layerContextMenu.hidden = true;
  const item = state.items.find((i) => i.id === layerContextTargetId);
  if (!item) return;
  pushHistory();
  item.z = state.nextZ++;
  renderBoard();
  saveToLocalStorage();
};
document.getElementById("layerToggleLockBtn").onclick = () => {
  layerContextMenu.hidden = true;
  const item = state.items.find((i) => i.id === layerContextTargetId);
  if (!item) return;
  pushHistory();
  item.locked = !item.locked;
  renderBoard();
  saveToLocalStorage();
};
document.getElementById("layerDeleteBtn").onclick = () => {
  layerContextMenu.hidden = true;
  const item = state.items.find((i) => i.id === layerContextTargetId);
  if (!item) return;
  pushHistory();
  state.items = state.items.filter((i) => i.id !== item.id);
  state.selectedIds.delete(item.id);
  renderBoard();
  saveToLocalStorage();
};

function renderLayers() {
  layersCountEl.textContent = state.items.length;
  if (state.items.length === 0) {
    layersListEl.innerHTML = '<div class="layers-empty">Henüz öğe eklenmedi.</div>';
    return;
  }

  const sorted = [...state.items].sort((a, b) => (b.z || 1) - (a.z || 1));
  layersListEl.innerHTML = "";
  const renderedGroups = new Set();

  for (const item of sorted) {
    if (item.groupId) {
      if (renderedGroups.has(item.groupId)) continue;
      renderedGroups.add(item.groupId);

      const groupItems = sorted.filter((i) => i.groupId === item.groupId);
      const box = document.createElement("div");
      box.className = "layer-group-box";

      const header = document.createElement("div");
      header.className = "layer-group-header";
      header.innerHTML = `<span>📦 Grup (${groupItems.length})</span>`;
      header.onclick = () => {
        state.selectedIds = new Set(groupItems.map((i) => i.id));
        syncSelectionClasses();
      };

      const ungroupBtn = document.createElement("button");
      ungroupBtn.className = "task-del-btn";
      ungroupBtn.title = "Grubu Çöz";
      ungroupBtn.textContent = "📂";
      ungroupBtn.onclick = (e) => {
        e.stopPropagation();
        pushHistory();
        groupItems.forEach((i) => delete i.groupId);
        renderBoard();
        saveToLocalStorage();
        showToast("Grup çözüldü.");
      };
      header.appendChild(ungroupBtn);

      const listWrap = document.createElement("div");
      listWrap.className = "layer-group-items";
      groupItems.forEach((gi) => listWrap.appendChild(createLayerRow(gi)));

      box.append(header, listWrap);
      layersListEl.appendChild(box);
    } else {
      layersListEl.appendChild(createLayerRow(item));
    }
  }
}

const SHAPE_TYPES = new Set(["circle", "star", "heart", "speech", "arrow", "hexagon", "triangle", "pennant"]);
const SHAPE_POLYGONS = {
  star: [[0.5, 0], [0.61, 0.35], [0.98, 0.35], [0.68, 0.57], [0.79, 0.91], [0.5, 0.7], [0.21, 0.91], [0.32, 0.57], [0.02, 0.35], [0.39, 0.35]],
  heart: [[0.5, 0.92], [0.1, 0.55], [0.04, 0.34], [0.12, 0.14], [0.3, 0.08], [0.5, 0.24], [0.7, 0.08], [0.88, 0.14], [0.96, 0.34], [0.9, 0.55]],
  speech: [[0, 0], [1, 0], [1, 0.78], [0.42, 0.78], [0.22, 1], [0.26, 0.78], [0, 0.78]],
  arrow: [[0, 0.25], [0.65, 0.25], [0.65, 0], [1, 0.5], [0.65, 1], [0.65, 0.75], [0, 0.75]],
  hexagon: [[0.25, 0.04], [0.75, 0.04], [0.98, 0.5], [0.75, 0.96], [0.25, 0.96], [0.02, 0.5]],
  triangle: [[0.5, 0.04], [0.96, 0.96], [0.04, 0.96]],
  pennant: [[0, 0], [1, 0], [1, 1], [0.5, 0.75], [0, 1]],
};

function renderBoard() {
  boardEl.style.width = `${state.boardWidth * BASE_PX_PER_CM}px`;
  boardEl.style.height = `${state.boardHeight * BASE_PX_PER_CM}px`;
  boardEl.className = `board theme-${state.theme}` + (state.allowOutside ? "" : " clip-items");
  boardDimensionsLabel.textContent = `${state.boardWidth} × ${state.boardHeight} cm`;
  applyTransform();

  const svgKeep = document.getElementById("connectionsLayer");
  boardEl.innerHTML = "";
  if (svgKeep) boardEl.appendChild(svgKeep);
  itemElements.clear();
  if (alignBar) alignBar.hidden = state.selectedIds.size < 2;

  for (const item of state.items) {
    const el = document.createElement("div");
    el.className = "board-item";
    if (SHAPE_TYPES.has(item.type)) el.classList.add(`shape-${item.type}`);
    if (item.locked) el.classList.add("locked");
    if (state.selectedIds.has(item.id)) el.classList.add("selected");

    el.dataset.id = item.id;
    el.style.left = `${item.x * BASE_PX_PER_CM}px`;
    el.style.top = `${item.y * BASE_PX_PER_CM}px`;
    el.style.width = `${item.w * BASE_PX_PER_CM}px`;
    el.style.height = `${item.h * BASE_PX_PER_CM}px`;
    el.style.backgroundColor = item.color;
    el.style.zIndex = item.z || 1;
    el.style.transform = `rotate(${item.angle || 0}deg)`;

    const dynamicFont = Math.max(9, Math.min(28, Math.min(item.w, item.h) * BASE_PX_PER_CM * 0.16));
    el.style.fontSize = `${dynamicFont.toFixed(1)}px`;

    if (item.photo) {
      const img = document.createElement("img");
      img.className = "board-item-img";
      img.src = item.photo;
      el.appendChild(img);
    }

    if (item.drawing) {
      const drawImg = document.createElement("img");
      drawImg.className = "board-item-drawing";
      drawImg.src = item.drawing;
      el.appendChild(drawImg);
    }

    if (item.locked) {
      const lockBadge = document.createElement("span");
      lockBadge.className = "board-item-lock-badge";
      lockBadge.textContent = "🔒";
      el.appendChild(lockBadge);
    }

    const content = document.createElement("div");
    content.className = "board-item-content";
    content.textContent = item.text || item.label || "";
    el.appendChild(content);

    const sizeTag = document.createElement("span");
    sizeTag.className = "board-item-size";
    sizeTag.textContent = `${item.w}×${item.h}`;
    el.appendChild(sizeTag);

    const resizeHandle = document.createElement("div");
    resizeHandle.className = "resize-handle";
    resizeHandle.title = "Boyutlandırmak için sürükle";
    el.appendChild(resizeHandle);

    const rotateHandle = document.createElement("div");
    rotateHandle.className = "rotate-handle";
    rotateHandle.textContent = "↻";
    rotateHandle.title = "Döndürmek için sürükle (Shift: 15° adım)";
    el.appendChild(rotateHandle);

    boardEl.appendChild(el);
    itemElements.set(item.id, el);
  }

  renderLayers();
  renderConnections();
}

// --- Öğe İşlemleri ---
function addItem({ type, w, h, label, color }) {
  pushHistory();
  const x = Math.max(0, Math.round((state.boardWidth - w) / 2));
  const y = Math.max(0, Math.round((state.boardHeight - h) / 2));
  const item = {
    id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    type,
    x,
    y,
    w,
    h,
    color: color || "#ffffff",
    label: label || "",
    text: "",
    photo: null,
    drawing: null,
    z: state.nextZ++,
    locked: false,
  };
  state.items.push(item);
  state.selectedIds = new Set([item.id]);
  renderBoard();
  saveToLocalStorage();
}

function getSelectedItems() {
  return state.items.filter((i) => state.selectedIds.has(i.id));
}

function deleteSelected() {
  const unlocked = getSelectedItems().filter((i) => !i.locked);
  if (unlocked.length === 0) return;
  const idsToDel = new Set(unlocked.map((i) => i.id));
  pushHistory();
  state.items = state.items.filter((i) => !idsToDel.has(i.id));
  idsToDel.forEach((id) => state.selectedIds.delete(id));
  renderBoard();
  saveToLocalStorage();
  showToast(`${idsToDel.size} öğe silindi.`, true);
}

function rotateSelected() {
  const items = getSelectedItems().filter((i) => !i.locked);
  if (items.length === 0) return;
  pushHistory();
  for (const item of items) {
    const tmp = item.w;
    item.w = item.h;
    item.h = tmp;
    if (!state.allowOutside) clampItem(item);
  }
  renderBoard();
  saveToLocalStorage();
}

function toggleLockSelected() {
  const items = getSelectedItems();
  if (items.length === 0) return;
  pushHistory();
  const anyUnlocked = items.some((i) => !i.locked);
  for (const item of items) {
    item.locked = anyUnlocked;
  }
  renderBoard();
  saveToLocalStorage();
  showToast(anyUnlocked ? "Seçili öğeler kilitlendi." : "Kilit açıldı.");
}

function duplicateItems(sourceItems, offsetCm = 3) {
  if (sourceItems.length === 0) return;
  pushHistory();
  const newIds = new Set();
  for (const item of sourceItems) {
    const copy = {
      ...item,
      id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      x: item.x + offsetCm,
      y: item.y + offsetCm,
      z: state.nextZ++,
      locked: false,
    };
    if (!state.allowOutside) clampItem(copy);
    state.items.push(copy);
    newIds.add(copy.id);
  }
  state.selectedIds = newIds;
  renderBoard();
  saveToLocalStorage();
}

function moveSelectedBy(dxCm, dyCm) {
  const items = getSelectedItems().filter((i) => !i.locked);
  if (items.length === 0) return;
  pushHistory();
  for (const item of items) {
    item.x = Number((item.x + dxCm).toFixed(1));
    item.y = Number((item.y + dyCm).toFixed(1));
    if (!state.allowOutside) clampItem(item);
    syncItemRect(item);
  }
  saveToLocalStorage();
}

function alignSelected(mode) {
  const items = getSelectedItems().filter((i) => !i.locked);
  if (items.length < 2) return;
  if ((mode === "distX" || mode === "distY") && items.length < 3) {
    showToast("Eşit dağıtmak için en az 3 kilitsiz öğe seçmelisin.");
    return;
  }
  pushHistory();

  const minX = Math.min(...items.map((i) => i.x));
  const maxX = Math.max(...items.map((i) => i.x + i.w));
  const minY = Math.min(...items.map((i) => i.y));
  const maxY = Math.max(...items.map((i) => i.y + i.h));
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  if (mode === "left") {
    items.forEach((i) => (i.x = minX));
  } else if (mode === "right") {
    items.forEach((i) => (i.x = Number((maxX - i.w).toFixed(1))));
  } else if (mode === "centerX") {
    items.forEach((i) => (i.x = Number((midX - i.w / 2).toFixed(1))));
  } else if (mode === "top") {
    items.forEach((i) => (i.y = minY));
  } else if (mode === "bottom") {
    items.forEach((i) => (i.y = Number((maxY - i.h).toFixed(1))));
  } else if (mode === "centerY") {
    items.forEach((i) => (i.y = Number((midY - i.h / 2).toFixed(1))));
  } else if (mode === "boardCenter") {
    const groupW = maxX - minX;
    const groupH = maxY - minY;
    const targetX = (state.boardWidth - groupW) / 2;
    const targetY = (state.boardHeight - groupH) / 2;
    const dx = targetX - minX;
    const dy = targetY - minY;
    items.forEach((i) => {
      i.x = Number((i.x + dx).toFixed(1));
      i.y = Number((i.y + dy).toFixed(1));
    });
  } else if (mode === "distX" && items.length >= 3) {
    const sorted = [...items].sort((a, b) => a.x - b.x);
    const totalW = sorted.reduce((s, i) => s + i.w, 0);
    const span = maxX - minX;
    const gap = (span - totalW) / (sorted.length - 1);
    let curX = minX;
    for (const it of sorted) {
      it.x = Number(curX.toFixed(1));
      curX += it.w + gap;
    }
  } else if (mode === "distY" && items.length >= 3) {
    const sorted = [...items].sort((a, b) => a.y - b.y);
    const totalH = sorted.reduce((s, i) => s + i.h, 0);
    const span = maxY - minY;
    const gap = (span - totalH) / (sorted.length - 1);
    let curY = minY;
    for (const it of sorted) {
      it.y = Number(curY.toFixed(1));
      curY += it.h + gap;
    }
  }

  for (const it of items) {
    if (!state.allowOutside) clampItem(it);
    syncItemRect(it);
  }
  saveToLocalStorage();
}

function groupSelected() {
  const items = getSelectedItems();
  if (items.length < 2) {
    showToast("Gruplamak için en az 2 öğe seçmelisin.");
    return;
  }
  pushHistory();
  const gid = "grp_" + Date.now();
  items.forEach((i) => (i.groupId = gid));
  renderLayers();
  saveToLocalStorage();
  showToast(`${items.length} öğe gruplandı.`);
}

function ungroupSelected() {
  const items = getSelectedItems().filter((i) => i.groupId);
  if (items.length === 0) return;
  pushHistory();
  const gids = new Set(items.map((i) => i.groupId));
  state.items.forEach((i) => {
    if (gids.has(i.groupId)) delete i.groupId;
  });
  renderLayers();
  saveToLocalStorage();
  showToast("Grup çözüldü.");
}

// --- Özel Öğe Oluşturma (Çiz & localStorage'a Kaydet) ---
const customItemsGrid = document.getElementById("customItemsGrid");
const customItemModal = document.getElementById("customItemModal");
const customDrawCanvas = document.getElementById("customDrawCanvas");
const customDrawCtx = customDrawCanvas.getContext("2d");
const customDrawColor = document.getElementById("customDrawColor");
const customDrawSize = document.getElementById("customDrawSize");

function getCustomItems() {
  try {
    const raw = localStorage.getItem(CUSTOM_ITEMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomItems(list) {
  try {
    localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(list));
  } catch {
    showToast("Depolama alanı dolu!");
  }
}

function renderCustomItemsPalette() {
  if (!customItemsGrid) return;
  const list = getCustomItems();
  customItemsGrid.innerHTML = "";
  if (list.length === 0) {
    customItemsGrid.innerHTML = '<small style="grid-column:1/-1;color:var(--text-muted);font-size:11px;">Henüz özel çizim yok.</small>';
    return;
  }

  for (const ci of list) {
    const btn = document.createElement("button");
    btn.className = "palette-btn custom-palette-item";
    btn.title = `${ci.name} (${ci.w}×${ci.h} cm)`;

    const img = document.createElement("img");
    img.src = ci.drawing;

    const title = document.createElement("span");
    title.textContent = ci.name;
    title.style.fontSize = "11px";

    const del = document.createElement("span");
    del.className = "custom-palette-del";
    del.textContent = "✕";
    del.title = "Özel öğeyi sil";
    del.onclick = (e) => {
      e.stopPropagation();
      saveCustomItems(getCustomItems().filter((x) => x.id !== ci.id));
      renderCustomItemsPalette();
    };

    btn.append(img, title, del);
    btn.onclick = () => {
      pushHistory();
      const cw = Number(ci.w) || 20;
      const ch = Number(ci.h) || 20;
      const x = Math.max(0, Math.round((state.boardWidth - cw) / 2));
      const y = Math.max(0, Math.round((state.boardHeight - ch) / 2));
      const item = {
        id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        type: "paper",
        x,
        y,
        w: cw,
        h: ch,
        color: "transparent",
        label: ci.name || "Özel",
        text: "",
        photo: null,
        drawing: ci.drawing,
        z: state.nextZ++,
        locked: false,
      };
      state.items.push(item);
      state.selectedIds = new Set([item.id]);
      renderBoard();
      saveToLocalStorage();
    };
    customItemsGrid.appendChild(btn);
  }
}

let isCustomDrawing = false;
customDrawCanvas.addEventListener("pointerdown", (e) => {
  isCustomDrawing = true;
  customDrawCtx.beginPath();
  customDrawCtx.moveTo(e.offsetX, e.offsetY);
});
customDrawCanvas.addEventListener("pointermove", (e) => {
  if (!isCustomDrawing) return;
  customDrawCtx.strokeStyle = customDrawColor.value;
  customDrawCtx.lineWidth = Number(customDrawSize.value);
  customDrawCtx.lineCap = "round";
  customDrawCtx.lineTo(e.offsetX, e.offsetY);
  customDrawCtx.stroke();
});
window.addEventListener("pointerup", () => {
  isCustomDrawing = false;
});

document.getElementById("openCustomItemModalBtn").onclick = () => {
  customDrawCtx.clearRect(0, 0, customDrawCanvas.width, customDrawCanvas.height);
  document.getElementById("customItemName").value = "";
  customItemModal.hidden = false;
};
document.getElementById("closeCustomItemModalBtn").onclick = () => {
  customItemModal.hidden = true;
};
document.getElementById("clearCustomDrawBtn").onclick = () => {
  customDrawCtx.clearRect(0, 0, customDrawCanvas.width, customDrawCanvas.height);
};
document.getElementById("saveCustomItemBtn").onclick = () => {
  const name = document.getElementById("customItemName").value.trim() || "Özel Şekil";
  const w = Math.max(3, Number(document.getElementById("customItemW").value) || 20);
  const h = Math.max(3, Number(document.getElementById("customItemH").value) || 20);
  const drawing = customDrawCanvas.toDataURL("image/png");
  const list = getCustomItems();
  list.unshift({ id: "ci_" + Date.now(), name, w, h, drawing });
  saveCustomItems(list);
  renderCustomItemsPalette();
  customItemModal.hidden = true;
  showToast(`"${name}" özel öğelere kaydedildi!`);
};

// --- Fare & Dokunmatik (Pointer Events + Pinch-to-Zoom) ---
let interaction = null;
const activePointers = new Map();
let pinchState = null;

function getPinchMetrics() {
  const pts = Array.from(activePointers.values());
  const dx = pts[1].x - pts[0].x;
  const dy = pts[1].y - pts[0].y;
  return {
    dist: Math.hypot(dx, dy),
    cx: (pts[0].x + pts[1].x) / 2,
    cy: (pts[0].y + pts[1].y) / 2,
  };
}

canvasArea.addEventListener("pointerdown", (e) => {
  hideContextMenu();
  if (e.target.closest("#alignBar") || e.target.closest(".board-dimensions")) return;

  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    interaction = null;
    marqueeBox.hidden = true;
    const m = getPinchMetrics();
    pinchState = {
      startDist: m.dist,
      startZoom: state.zoom,
      startPanX: state.panX,
      startPanY: state.panY,
      startCx: m.cx,
      startCy: m.cy,
    };
    return;
  }

  if (e.button === 1 || (e.button === 0 && spacePressed)) {
    e.preventDefault();
    interaction = {
      mode: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origPanX: state.panX,
      origPanY: state.panY,
    };
    return;
  }

  if (e.button !== 0) return;

  // Sol Üst Döndürme Tutamacı
  const rotateEl = e.target.closest(".rotate-handle");
  if (rotateEl) {
    const itemEl = rotateEl.closest(".board-item");
    const item = state.items.find((i) => i.id === itemEl?.dataset.id);
    if (item && !item.locked) {
      const targets = getSelectedItems().filter((i) => !i.locked);
      const list = targets.length > 0 ? targets : [item];
      const minX = Math.min(...list.map((i) => i.x));
      const maxX = Math.max(...list.map((i) => i.x + i.w));
      const minY = Math.min(...list.map((i) => i.y));
      const maxY = Math.max(...list.map((i) => i.y + i.h));
      const groupCx = (minX + maxX) / 2;
      const groupCy = (minY + maxY) / 2;

      const boardRect = boardEl.getBoundingClientRect();
      const scale = BASE_PX_PER_CM * state.zoom;
      const screenCx = boardRect.left + groupCx * scale;
      const screenCy = boardRect.top + groupCy * scale;
      const startPointerAngle = (Math.atan2(e.clientY - screenCy, e.clientX - screenCx) * 180) / Math.PI;

      const origStates = list.map((it) => ({
        item: it,
        cx: it.x + it.w / 2,
        cy: it.y + it.h / 2,
        angle: it.angle || 0,
      }));

      interaction = {
        mode: "rotate",
        groupCx,
        groupCy,
        screenCx,
        screenCy,
        startPointerAngle,
        origStates,
        preSnap: snapshot(),
        moved: false,
      };
    }
    return;
  }

  // Köşe Resize Tutamacı
  const handleEl = e.target.closest(".resize-handle");
  if (handleEl) {
    const itemEl = handleEl.closest(".board-item");
    const item = state.items.find((i) => i.id === itemEl?.dataset.id);
    if (item && !item.locked) {
      interaction = {
        mode: "resize",
        item,
        startX: e.clientX,
        startY: e.clientY,
        origW: item.w,
        origH: item.h,
        preSnap: snapshot(),
        moved: false,
      };
    }
    return;
  }

  const itemEl = e.target.closest(".board-item");
  if (itemEl) {
    const id = itemEl.dataset.id;
    if (pendingConnectFromId) {
      if (pendingConnectFromId !== id) {
        pushHistory();
        state.connections.push({
          id: "conn_" + Date.now(),
          fromId: pendingConnectFromId,
          toId: id,
        });
        renderConnections();
        saveToLocalStorage();
        showToast("Öğeler bağlandı! (Silmek için çizgiye tıkla)");
      }
      pendingConnectFromId = null;
      return;
    }
    const clickedItem = state.items.find((i) => i.id === id);
    const groupIds = clickedItem?.groupId
      ? state.items.filter((i) => i.groupId === clickedItem.groupId).map((i) => i.id)
      : [id];

    if (e.shiftKey) {
      const allIn = groupIds.every((gid) => state.selectedIds.has(gid));
      groupIds.forEach((gid) => (allIn ? state.selectedIds.delete(gid) : state.selectedIds.add(gid)));
    } else if (!state.selectedIds.has(id)) {
      state.selectedIds = new Set(groupIds);
    }
    syncSelectionClasses();

    const draggableItems = getSelectedItems().filter((i) => !i.locked);
    if (draggableItems.length > 0) {
      const origPositions = new Map();
      for (const item of draggableItems) {
        origPositions.set(item.id, { x: item.x, y: item.y });
      }
      interaction = {
        mode: "drag",
        primaryItem: draggableItems.find((i) => i.id === id) || draggableItems[0],
        startX: e.clientX,
        startY: e.clientY,
        origPositions,
        preDragSnap: snapshot(),
        moved: false,
      };
    }
  } else {
    if (!e.shiftKey) {
      state.selectedIds.clear();
      syncSelectionClasses();
    }
    interaction = {
      mode: "marquee",
      startX: e.clientX,
      startY: e.clientY,
      additive: e.shiftKey,
      initialSelection: new Set(state.selectedIds),
    };
    marqueeBox.style.left = `${e.clientX}px`;
    marqueeBox.style.top = `${e.clientY}px`;
    marqueeBox.style.width = "0px";
    marqueeBox.style.height = "0px";
    marqueeBox.hidden = false;
  }
});

boardEl.addEventListener("dblclick", (e) => {
  const itemEl = e.target.closest(".board-item");
  if (!itemEl) return;
  const item = state.items.find((i) => i.id === itemEl.dataset.id);
  if (item) openTextModal(item);
});

window.addEventListener("pointermove", (e) => {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  if (pinchState && activePointers.size === 2) {
    const m = getPinchMetrics();
    const rect = canvasArea.getBoundingClientRect();
    const newZoom = Math.min(3, Math.max(0.25, pinchState.startZoom * (m.dist / Math.max(1, pinchState.startDist))));
    const worldX = (pinchState.startCx - rect.left - pinchState.startPanX) / pinchState.startZoom;
    const worldY = (pinchState.startCy - rect.top - pinchState.startPanY) / pinchState.startZoom;
    state.zoom = Number(newZoom.toFixed(3));
    state.panX = m.cx - rect.left - worldX * state.zoom;
    state.panY = m.cy - rect.top - worldY * state.zoom;
    applyTransform();
    return;
  }
  if (!interaction) return;

  if (interaction.mode === "pan") {
    state.panX = interaction.origPanX + (e.clientX - interaction.startX);
    state.panY = interaction.origPanY + (e.clientY - interaction.startY);
    applyTransform();
    return;
  }

  if (interaction.mode === "rotate") {
    interaction.moved = true;
    const curAngle = (Math.atan2(e.clientY - interaction.screenCy, e.clientX - interaction.screenCx) * 180) / Math.PI;
    let deltaDeg = curAngle - interaction.startPointerAngle;
    if (e.shiftKey) {
      deltaDeg = Math.round(deltaDeg / 15) * 15;
    } else {
      deltaDeg = Math.round(deltaDeg);
    }
    const rad = (deltaDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    for (const orig of interaction.origStates) {
      const dx = orig.cx - interaction.groupCx;
      const dy = orig.cy - interaction.groupCy;
      const newCx = interaction.groupCx + dx * cos - dy * sin;
      const newCy = interaction.groupCy + dx * sin + dy * cos;
      orig.item.x = Number((newCx - orig.item.w / 2).toFixed(1));
      orig.item.y = Number((newCy - orig.item.h / 2).toFixed(1));
      orig.item.angle = (((orig.angle + deltaDeg) % 360) + 360) % 360;
      if (!state.allowOutside) clampItem(orig.item);
      syncItemRect(orig.item);
    }
    return;
  }

  if (interaction.mode === "resize") {
    const dxPx = e.clientX - interaction.startX;
    const dyPx = e.clientY - interaction.startY;
    if (!interaction.moved && (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2)) {
      interaction.moved = true;
    }
    if (!interaction.moved) return;

    const scale = BASE_PX_PER_CM * state.zoom;
    let nw = interaction.origW + dxPx / scale;
    let nh = interaction.origH + dyPx / scale;

    if (state.snap) {
      nw = Math.round(nw);
      nh = Math.round(nh);
    }
    interaction.item.w = Math.max(4, Number(nw.toFixed(1)));
    interaction.item.h = Math.max(4, Number(nh.toFixed(1)));
    if (!state.allowOutside) clampItem(interaction.item);
    syncItemRect(interaction.item);
    return;
  }

  if (interaction.mode === "drag") {
    const dxPx = e.clientX - interaction.startX;
    const dyPx = e.clientY - interaction.startY;
    if (!interaction.moved && (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2)) {
      interaction.moved = true;
    }
    if (!interaction.moved) return;

    const scale = BASE_PX_PER_CM * state.zoom;
    const dxCm = dxPx / scale;
    const dyCm = dyPx / scale;

    const pOrig = interaction.origPositions.get(interaction.primaryItem.id);
    let finalDx = dxCm;
    let finalDy = dyCm;

    if (state.snap && pOrig) {
      const snapped = computeSnapWithGuides(interaction.primaryItem, pOrig.x + dxCm, pOrig.y + dyCm);
      finalDx = snapped.x - pOrig.x;
      finalDy = snapped.y - pOrig.y;
      drawGuides(snapped.vLines, snapped.hLines);
    } else {
      clearGuides();
    }

    for (const [id, orig] of interaction.origPositions.entries()) {
      const item = state.items.find((i) => i.id === id);
      if (!item) continue;
      item.x = Number((orig.x + finalDx).toFixed(1));
      item.y = Number((orig.y + finalDy).toFixed(1));
      if (!state.allowOutside) clampItem(item);
      syncItemRect(item);
    }
    return;
  }

  if (interaction.mode === "marquee") {
    const x1 = Math.min(interaction.startX, e.clientX);
    const y1 = Math.min(interaction.startY, e.clientY);
    const x2 = Math.max(interaction.startX, e.clientX);
    const y2 = Math.max(interaction.startY, e.clientY);

    marqueeBox.style.left = `${x1}px`;
    marqueeBox.style.top = `${y1}px`;
    marqueeBox.style.width = `${x2 - x1}px`;
    marqueeBox.style.height = `${y2 - y1}px`;

    const nextSelection = interaction.additive ? new Set(interaction.initialSelection) : new Set();
    for (const [id, el] of itemElements.entries()) {
      const r = el.getBoundingClientRect();
      const intersects = !(r.right < x1 || r.left > x2 || r.bottom < y1 || r.top > y2);
      if (intersects) nextSelection.add(id);
    }
    state.selectedIds = nextSelection;
    syncSelectionClasses();
  }
});

function finishPointerInteraction(e) {
  if (e && activePointers.has(e.pointerId)) {
    activePointers.delete(e.pointerId);
  }
  if (activePointers.size < 2) {
    pinchState = null;
  }
  clearGuides();
  if (interaction?.mode === "drag" && interaction.moved) {
    pushHistory(interaction.preDragSnap);
  }
  if (interaction?.mode === "resize" && interaction.moved) {
    pushHistory(interaction.preSnap);
    renderLayers();
  }
  if (interaction?.mode === "rotate" && interaction.moved) {
    pushHistory(interaction.preSnap);
  }
  if (interaction?.mode === "marquee") {
    marqueeBox.hidden = true;
  }
  interaction = null;
}

window.addEventListener("pointerup", finishPointerInteraction);
window.addEventListener("pointercancel", finishPointerInteraction);

// --- Ctrl + Mouse Wheel ile Zoom ---
canvasArea.addEventListener(
  "wheel",
  (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();

    const rect = canvasArea.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const oldZoom = state.zoom;
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = Math.min(3, Math.max(0.25, Number((oldZoom * factor).toFixed(3))));
    if (newZoom === oldZoom) return;

    const worldX = (mouseX - state.panX) / oldZoom;
    const worldY = (mouseY - state.panY) / oldZoom;

    state.zoom = newZoom;
    state.panX = mouseX - worldX * newZoom;
    state.panY = mouseY - worldY * newZoom;
    applyTransform();
  },
  { passive: false }
);

// --- Sağ Tık Menüsü ---
boardEl.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  const itemEl = e.target.closest(".board-item");
  if (!itemEl) {
    hideContextMenu();
    return;
  }
  contextTargetId = itemEl.dataset.id;
  if (!state.selectedIds.has(contextTargetId)) {
    state.selectedIds = new Set([contextTargetId]);
    syncSelectionClasses();
  }

  const isMulti = state.selectedIds.size > 1;
  contextMenu.querySelectorAll(".single-only").forEach((btn) => {
    btn.style.display = isMulti ? "none" : "block";
  });

  contextMenu.style.left = `${e.clientX}px`;
  contextMenu.style.top = `${e.clientY}px`;
  contextMenu.hidden = false;
});

function hideContextMenu() {
  contextMenu.hidden = true;
}

window.addEventListener("click", (e) => {
  if (!e.target.closest("#contextMenu")) {
    hideContextMenu();
  }
});

contextMenu.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || !contextTargetId) return;
  const action = btn.dataset.action;
  const item = state.items.find((i) => i.id === contextTargetId);
  if (!item) return;

  hideContextMenu();

  if (action === "edit-text") {
    openTextModal(item);
  } else if (action === "draw") {
    openDrawModal(item);
  } else if (action === "upload-photo") {
    photoTargetId = item.id;
    hiddenPhotoInput.value = "";
    hiddenPhotoInput.click();
  } else if (action === "change-color") {
    colorTargetIds = Array.from(state.selectedIds);
    hiddenColorPicker.value = item.color;
    hiddenColorPicker.click();
  } else if (action === "toggle-lock") {
    toggleLockSelected();
  } else if (action === "connect-item") {
    pendingConnectFromId = item.id;
    showToast("Şimdi bağlamak istediğin ikinci öğeye tıkla...");
  } else if (action === "group") {
    groupSelected();
  } else if (action === "ungroup") {
    ungroupSelected();
  } else if (action === "rotate") {
    rotateSelected();
  } else if (action === "bring-front") {
    pushHistory();
    for (const sel of getSelectedItems()) {
      sel.z = state.nextZ++;
    }
    renderBoard();
    saveToLocalStorage();
  } else if (action === "duplicate") {
    duplicateItems(getSelectedItems(), 3);
  } else if (action === "delete") {
    deleteSelected();
  }
});

// --- Yazı Modalı ---
function openTextModal(item) {
  textModalTargetId = item.id;
  itemTextInput.value = item.text || "";
  textModal.hidden = false;
  itemTextInput.focus();
}

document.getElementById("closeTextModal").onclick = () => {
  textModalTargetId = null;
  textModal.hidden = true;
};

document.getElementById("saveTextBtn").onclick = () => {
  const item = state.items.find((i) => i.id === textModalTargetId);
  if (item) {
    pushHistory();
    item.text = itemTextInput.value;
    renderBoard();
    saveToLocalStorage();
  }
  textModalTargetId = null;
  textModal.hidden = true;
};

// --- Renk ve Fotoğraf ---
hiddenColorPicker.addEventListener("change", (e) => {
  const targets = state.items.filter((i) => colorTargetIds.includes(i.id));
  if (targets.length === 0) return;
  pushHistory();
  for (const item of targets) item.color = e.target.value;
  renderBoard();
  saveToLocalStorage();
});

hiddenPhotoInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const targetId = photoTargetId;
  const reader = new FileReader();
  reader.onload = () => {
    const item = state.items.find((i) => i.id === targetId);
    if (item) {
      pushHistory();
      item.photo = reader.result;
      renderBoard();
      saveToLocalStorage();
    }
  };
  reader.readAsDataURL(file);
});

// --- Çizim Modalı ---
let isDrawing = false;

function openDrawModal(item) {
  drawModalTargetId = item.id;
  const maxW = 430;
  const maxH = 340;
  const ratio = item.w / item.h;

  let cw = maxW;
  let ch = Math.round(cw / ratio);
  if (ch > maxH) {
    ch = maxH;
    cw = Math.round(ch * ratio);
  }
  drawCanvas.width = Math.max(120, cw);
  drawCanvas.height = Math.max(120, ch);

  drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  if (item.drawing) {
    const img = new Image();
    img.onload = () => drawCtx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
    img.src = item.drawing;
  }
  drawModal.hidden = false;
}

drawCanvas.addEventListener("pointerdown", (e) => {
  isDrawing = true;
  drawCtx.beginPath();
  drawCtx.moveTo(e.offsetX, e.offsetY);
});

drawCanvas.addEventListener("pointermove", (e) => {
  if (!isDrawing) return;
  drawCtx.strokeStyle = drawColor.value;
  drawCtx.lineWidth = Number(drawSize.value);
  drawCtx.lineCap = "round";
  drawCtx.lineTo(e.offsetX, e.offsetY);
  drawCtx.stroke();
});

window.addEventListener("pointerup", () => {
  isDrawing = false;
});

document.getElementById("clearDrawBtn").onclick = () => {
  drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
};

document.getElementById("closeDrawModal").onclick = () => {
  drawModalTargetId = null;
  drawModal.hidden = true;
};

document.getElementById("saveDrawBtn").onclick = () => {
  const item = state.items.find((i) => i.id === drawModalTargetId);
  if (item) {
    pushHistory();
    item.drawing = drawCanvas.toDataURL("image/png");
    renderBoard();
    saveToLocalStorage();
  }
  drawModalTargetId = null;
  drawModal.hidden = true;
};

// --- Klavye Kısayolları ---
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

  if (e.code === "Space" && !isTyping) {
    e.preventDefault();
    spacePressed = true;
    canvasArea.classList.add("panning");
    return;
  }

  if (isTyping) {
    if (e.key === "Escape") {
      textModal.hidden = true;
      drawModal.hidden = true;
      document.activeElement.blur();
    }
    return;
  }

  const ctrl = e.ctrlKey || e.metaKey;

  if (ctrl && e.key.toLowerCase() === "z") {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (ctrl && e.key.toLowerCase() === "y") {
    e.preventDefault();
    redo();
  } else if (ctrl && e.key.toLowerCase() === "a") {
    e.preventDefault();
    state.selectedIds = new Set(state.items.map((i) => i.id));
    syncSelectionClasses();
  } else if (ctrl && e.key.toLowerCase() === "c") {
    const sel = getSelectedItems();
    if (sel.length > 0) {
      clipboard = sel.map((i) => ({ ...i }));
      showToast(`${clipboard.length} öğe kopyalandı.`);
    }
  } else if (ctrl && e.key.toLowerCase() === "v") {
    if (clipboard.length > 0) {
      e.preventDefault();
      duplicateItems(clipboard, 4);
    }
  } else if (ctrl && e.key.toLowerCase() === "d") {
    e.preventDefault();
    duplicateItems(getSelectedItems(), 3);
  } else if (ctrl && e.key.toLowerCase() === "g") {
    e.preventDefault();
    if (e.shiftKey) ungroupSelected();
    else groupSelected();
  } else if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    deleteSelected();
  } else if (e.key.toLowerCase() === "r" && !ctrl) {
    rotateSelected();
  } else if (e.key.toLowerCase() === "l" && !ctrl) {
    toggleLockSelected();
  } else if (e.key === "Escape") {
    state.selectedIds.clear();
    hideContextMenu();
    textModal.hidden = true;
    drawModal.hidden = true;
    syncSelectionClasses();
  } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    if (state.selectedIds.size === 0) return;
    e.preventDefault();
    const step = e.shiftKey ? 5 : 1;
    if (e.key === "ArrowUp") moveSelectedBy(0, -step);
    if (e.key === "ArrowDown") moveSelectedBy(0, step);
    if (e.key === "ArrowLeft") moveSelectedBy(-step, 0);
    if (e.key === "ArrowRight") moveSelectedBy(step, 0);
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    spacePressed = false;
    canvasArea.classList.remove("panning");
  }
});

// --- JSON & Link Paylaşımı ---
function getExportData() {
  return {
    boardWidth: state.boardWidth,
    boardHeight: state.boardHeight,
    theme: state.theme,
    nextZ: state.nextZ,
    items: state.items,
    connections: state.connections,
    tasks: state.tasks,
  };
}

function applyImportedData(data, shouldRender = true) {
  if (!data || !Array.isArray(data.items)) return;
  state.boardWidth = Number(data.boardWidth) || 150;
  state.boardHeight = Number(data.boardHeight) || 100;
  state.theme = data.theme || "cork";
  state.nextZ = Number(data.nextZ) || data.items.length + 1;
  state.items = data.items;
  state.connections = Array.isArray(data.connections) ? data.connections : [];
  state.tasks = Array.isArray(data.tasks) ? data.tasks : [];
  state.selectedIds.clear();
  boardWidthInput.value = state.boardWidth;
  boardHeightInput.value = state.boardHeight;
  boardThemeSelect.value = state.theme;
  if (shouldRender) renderBoard();
}

// --- PNG Olarak Dışa Aktarma ---
function loadImageAsync(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function exportBoardAsPng(marginMode = "0") {
  const scale = 8; // 1 cm = 8 px (yüksek çözünürlük)
  const border = 16;

  let minXCm = 0;
  let minYCm = 0;
  let maxXCm = state.boardWidth;
  let maxYCm = state.boardHeight;

  if (marginMode === "auto" && state.items.length > 0) {
    minXCm = Math.min(0, ...state.items.map((i) => i.x - 5));
    minYCm = Math.min(0, ...state.items.map((i) => i.y - 5));
    maxXCm = Math.max(state.boardWidth, ...state.items.map((i) => i.x + i.w + 5));
    maxYCm = Math.max(state.boardHeight, ...state.items.map((i) => i.y + i.h + 5));
  } else {
    const m = Number(marginMode) || 0;
    minXCm = -m;
    minYCm = -m;
    maxXCm = state.boardWidth + m;
    maxYCm = state.boardHeight + m;
  }

  const totalW = maxXCm - minXCm;
  const totalH = maxYCm - minYCm;
  const cw = Math.round(totalW * scale + border * 2);
  const ch = Math.round(totalH * scale + border * 2);
  const originX = border - minXCm * scale;
  const originY = border - minYCm * scale;

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");

  const themeBg = {
    cork: "#d4a373",
    green: "#15803d",
    blue: "#1d4ed8",
    white: "#ffffff",
    dark: "#1e293b",
  };
  const borderCol = state.theme === "white" ? "#94a3b8" : state.theme === "dark" ? "#0f172a" : "#78350f";

  // Dış arka plan
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, cw, ch);

  // Pano çerçeve ve zemini
  ctx.fillStyle = borderCol;
  ctx.fillRect(originX - border, originY - border, state.boardWidth * scale + border * 2, state.boardHeight * scale + border * 2);
  ctx.fillStyle = themeBg[state.theme] || "#d4a373";
  ctx.fillRect(originX, originY, state.boardWidth * scale, state.boardHeight * scale);

  // Öğeleri z-index sırasıyla çiz
  const sorted = [...state.items].sort((a, b) => (a.z || 1) - (b.z || 1));
  for (const item of sorted) {
    const x = originX + item.x * scale;
    const y = originY + item.y * scale;
    const w = item.w * scale;
    const h = item.h * scale;

    const traceShapePath = () => {
      ctx.beginPath();
      if (item.type === "circle") {
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        return true;
      }
      const poly = SHAPE_POLYGONS[item.type];
      if (poly) {
        poly.forEach(([px, py], idx) => {
          const cx = x + px * w;
          const cy = y + py * h;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.closePath();
        return true;
      }
      return false;
    };

    ctx.save();
    if (item.angle) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((item.angle * Math.PI) / 180);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
    if (traceShapePath()) {
      ctx.clip();
    }

    ctx.fillStyle = item.color || "#ffffff";
    ctx.fillRect(x, y, w, h);

    if (item.photo) {
      const img = await loadImageAsync(item.photo);
      if (img) ctx.drawImage(img, x, y, w, h);
    }
    if (item.drawing) {
      const dImg = await loadImageAsync(item.drawing);
      if (dImg) ctx.drawImage(dImg, x, y, w, h);
    }

    // Yazı
    const labelText = item.text || item.label || "";
    if (labelText) {
      const fontSize = Math.max(14, Math.min(48, Math.min(item.w, item.h) * scale * 0.14));
      ctx.fillStyle = "#0f172a";
      ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = labelText.split("\n");
      const lineH = fontSize * 1.25;
      const startY = y + h / 2 - ((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, x + w / 2, startY + idx * lineH, w - 16);
      });
    }

    // Ölçü etiketi
    ctx.fillStyle = "rgba(15,23,42,0.55)";
    ctx.font = "500 16px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${item.w}×${item.h} cm`, x + w - 8, y + h - 6);

    ctx.restore();

    // Kenarlık
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    ctx.lineWidth = 2;
    if (traceShapePath()) {
      ctx.stroke();
    } else {
      ctx.strokeRect(x, y, w, h);
    }
  }

  // Bağlantı çizgilerini PNG'ye çiz
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 4;
  for (const conn of state.connections) {
    const a = state.items.find((i) => i.id === conn.fromId);
    const b = state.items.find((i) => i.id === conn.toId);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(originX + (a.x + a.w / 2) * scale, originY + (a.y + a.h / 2) * scale);
    ctx.lineTo(originX + (b.x + b.w / 2) * scale, originY + (b.y + b.h / 2) * scale);
    ctx.stroke();
  }

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${(state.projectName || "pano-plani").replace(/\s+/g, "-")}-${state.boardWidth}x${state.boardHeight}.png`;
  a.click();
  showToast("PNG görüntüsü indirildi!");
}

const exportPngModal = document.getElementById("exportPngModal");
document.getElementById("exportPngBtn").onclick = () => {
  exportPngModal.hidden = false;
};
document.getElementById("closeExportPngModalBtn").onclick = () => {
  exportPngModal.hidden = true;
};
document.getElementById("confirmExportPngBtn").onclick = () => {
  const mode = document.getElementById("pngMarginMode").value;
  exportPngModal.hidden = true;
  exportBoardAsPng(mode);
};

// --- Görev Dağılımı / To-Do List Modülü ---
function syncTasksFromBoard() {
  const existingByItemId = new Map();
  for (const t of state.tasks) {
    if (t.itemId) existingByItemId.set(t.itemId, t);
  }

  const nextTasks = [];
  for (const item of state.items) {
    const title = item.text ? item.text.split("\n")[0] : item.label || "Pano Öğesi";
    const sub = `${item.w}×${item.h} cm`;
    const existing = existingByItemId.get(item.id);
    if (existing) {
      existing.title = title;
      existing.sub = sub;
      nextTasks.push(existing);
    } else {
      nextTasks.push({
        id: "task_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
        itemId: item.id,
        title,
        sub,
        owner: "",
        done: false,
      });
    }
  }

  // Manuel eklenen (itemId'si olmayan) görevleri koru
  for (const t of state.tasks) {
    if (!t.itemId) nextTasks.push(t);
  }

  state.tasks = nextTasks;
  saveToLocalStorage();
}

function renderTasksList() {
  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.done).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  tasksProgressText.textContent = `${doneCount} / ${total} görev tamamlandı (%${pct})`;
  tasksProgressFill.style.width = `${pct}%`;

  if (total === 0) {
    tasksListEl.innerHTML =
      '<div class="layers-empty">Henüz görev yok. Panoya öğe ekle veya yukarıdan ekstra görev yaz!</div>';
    return;
  }

  tasksListEl.innerHTML = "";
  for (const task of state.tasks) {
    const row = document.createElement("div");
    row.className = "task-row" + (task.done ? " done" : "");

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(task.done);
    cb.onchange = () => {
      task.done = cb.checked;
      saveToLocalStorage();
      renderTasksList();
    };

    const titleWrap = document.createElement("div");
    titleWrap.className = "task-title-wrap";
    const titleEl = document.createElement("span");
    titleEl.className = "task-title";
    titleEl.textContent = task.title;
    const subEl = document.createElement("span");
    subEl.className = "task-sub";
    subEl.textContent = task.sub || "Ekstra Görev";
    titleWrap.append(titleEl, subEl);

    const ownerInput = document.createElement("input");
    ownerInput.type = "text";
    ownerInput.className = "task-owner-input";
    ownerInput.placeholder = "Kim yapacak?";
    ownerInput.value = task.owner || "";
    ownerInput.oninput = () => {
      task.owner = ownerInput.value;
      saveToLocalStorage();
    };

    const delBtn = document.createElement("button");
    delBtn.className = "task-del-btn";
    delBtn.title = "Görevi sil";
    delBtn.textContent = "✕";
    delBtn.onclick = () => {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      saveToLocalStorage();
      renderTasksList();
    };

    row.append(cb, titleWrap, ownerInput, delBtn);
    tasksListEl.appendChild(row);
  }
}

document.getElementById("tasksModalBtn").onclick = () => {
  syncTasksFromBoard();
  renderTasksList();
  tasksModal.hidden = false;
};

document.getElementById("closeTasksModalBtn").onclick = () => {
  tasksModal.hidden = true;
};

document.getElementById("syncTasksFromBoardBtn").onclick = () => {
  syncTasksFromBoard();
  renderTasksList();
  showToast("Görev listesi panoyla güncellendi.");
};

document.getElementById("addCustomTaskBtn").onclick = () => {
  const titleInput = document.getElementById("customTaskTitleInput");
  const ownerInput = document.getElementById("customTaskOwnerInput");
  const title = titleInput.value.trim();
  if (!title) return;
  state.tasks.push({
    id: "task_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
    itemId: null,
    title,
    sub: "Ekstra Görev",
    owner: ownerInput.value.trim(),
    done: false,
  });
  titleInput.value = "";
  ownerInput.value = "";
  saveToLocalStorage();
  renderTasksList();
};

document.getElementById("copyTasksWhatsappBtn").onclick = async () => {
  if (state.tasks.length === 0) {
    showToast("Kopyalanacak görev yok.");
    return;
  }
  const lines = [`📌 *${state.projectName || "Pano"} — Görev Dağılımı* (${state.boardWidth}×${state.boardHeight} cm)`, ""];
  for (const t of state.tasks) {
    const icon = t.done ? "✅" : "⬜";
    const size = t.sub && t.sub !== "Ekstra Görev" ? ` (${t.sub})` : "";
    const owner = t.owner ? ` → *${t.owner}*` : "";
    lines.push(`${icon} ${t.title}${size}${owner}`);
  }
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    showToast("Görev listesi WhatsApp için kopyalandı!");
  } catch {
    showToast("Panoya kopyalanamadı.");
  }
};

document.getElementById("exportJsonBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(getExportData(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pano-plani-${state.boardWidth}x${state.boardHeight}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("JSON dosyası indirildi.");
};

document.getElementById("importJsonInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      pushHistory();
      applyImportedData(JSON.parse(reader.result));
      fitToScreen();
      saveToLocalStorage();
      showToast("Pano planı yüklendi.");
    } catch {
      showToast("Geçersiz JSON dosyası!");
    }
  };
  reader.readAsText(file);
});

// --- Kompakt Sıkıştırma (URL-Safe Deflate) ---
function toUrlSafeBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromUrlSafeBase64(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function compressString(str) {
  if (typeof CompressionStream === "undefined") {
    return btoa(unescape(encodeURIComponent(str)));
  }
  const stream = new Blob([str]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  return toUrlSafeBase64(new Uint8Array(buf));
}

async function decompressString(encoded) {
  if (typeof DecompressionStream === "undefined") {
    return decodeURIComponent(escape(atob(encoded)));
  }
  const bytes = fromUrlSafeBase64(encoded);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return await new Response(stream).text();
}

function toCompactPayload(opts = {}) {
  let skippedPhotos = false;
  const items = state.items.map((it) => {
    if (it.photo) skippedPhotos = true;
    const obj = {
      t: it.type,
      x: it.x,
      y: it.y,
      w: it.w,
      h: it.h,
    };
    if (it.color && it.color !== "#ffffff") obj.c = it.color;
    if (!opts.skipTexts && it.label) obj.l = it.label;
    if (!opts.skipTexts && it.text) obj.tx = it.text;
    if (!opts.skipDrawings && it.drawing) obj.d = it.drawing;
    if (it.z && it.z !== 1) obj.z = it.z;
    if (it.locked) obj.lk = 1;
    if (it.angle) obj.a = it.angle;
    return obj;
  });
  const payload = {
    w: state.boardWidth,
    h: state.boardHeight,
    th: state.theme,
    nz: state.nextZ,
    it: items,
  };
  if (!opts.skipTasks && state.tasks.length > 0) {
    payload.tk = state.tasks;
  }
  return { skippedPhotos, data: payload };
}

function fromCompactPayload(d) {
  return {
    boardWidth: d.w,
    boardHeight: d.h,
    theme: d.th,
    nextZ: d.nz,
    tasks: Array.isArray(d.tk) ? d.tk : [],
    items: (d.it || []).map((it, idx) => ({
      id: "item_" + Date.now() + "_" + idx,
      type: it.t || "paper",
      x: it.x,
      y: it.y,
      w: it.w,
      h: it.h,
      color: it.c || "#ffffff",
      label: it.l || "",
      text: it.tx || "",
      photo: null,
      drawing: it.d || null,
      z: it.z || 1,
      locked: Boolean(it.lk),
      angle: it.a || 0,
    })),
  };
}

const shareLinkModal = document.getElementById("shareLinkModal");
const shareSkipDrawings = document.getElementById("shareSkipDrawings");
const shareSkipTexts = document.getElementById("shareSkipTexts");
const shareSkipTasks = document.getElementById("shareSkipTasks");
const shareLinkSizeInfo = document.getElementById("shareLinkSizeInfo");

async function buildShareUrl() {
  const opts = {
    skipDrawings: shareSkipDrawings.checked,
    skipTexts: shareSkipTexts.checked,
    skipTasks: shareSkipTasks.checked,
  };
  const { skippedPhotos, data } = toCompactPayload(opts);
  const encoded = await compressString(JSON.stringify(data));
  const prefix = typeof CompressionStream !== "undefined" ? "#z=" : "#data=";
  return {
    skippedPhotos,
    url: `${location.origin}${location.pathname}${prefix}${encoded}`,
  };
}

async function updateShareLinkPreview() {
  const { url } = await buildShareUrl();
  const len = url.length;
  const tag = len < 800 ? "Çok Kısa" : len < 2500 ? "Orta" : len < 32000 ? "Uzun" : "Limit Aşıldı (JSON kullan)";
  shareLinkSizeInfo.textContent = `Tahmini link uzunluğu: ${len} karakter (${tag})`;
}

[shareSkipDrawings, shareSkipTexts, shareSkipTasks].forEach((cb) => {
  cb.addEventListener("change", updateShareLinkPreview);
});

document.getElementById("shareLinkBtn").onclick = () => {
  shareLinkModal.hidden = false;
  updateShareLinkPreview();
};

document.getElementById("closeShareLinkModalBtn").onclick = () => {
  shareLinkModal.hidden = true;
};

document.getElementById("confirmShareLinkBtn").onclick = async () => {
  const { skippedPhotos, url } = await buildShareUrl();
  if (url.length > 32000) {
    showToast("Link çok uzun! Seçeneklerden çizimleri kapat veya JSON indir.");
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    shareLinkModal.hidden = true;
    showToast(
      skippedPhotos
        ? "Kısa link kopyalandı! (Fotoğraflar hariç tutuldu)"
        : "Paylaşım linki panoya kopyalandı!"
    );
  } catch {
    showToast("Tarayıcı panoya erişemedi, JSON indirerek paylaşabilirsin.");
  }
};

async function loadFromUrlHash() {
  if (location.hash.startsWith("#z=")) {
    try {
      const encoded = location.hash.slice(3);
      const json = await decompressString(encoded);
      applyImportedData(fromCompactPayload(JSON.parse(json)), true);
      fitToScreen();
      showToast("Paylaşılan pano yüklendi.");
      return true;
    } catch {
      showToast("Linkteki pano verisi okunamadı.");
      return false;
    }
  }
  if (location.hash.startsWith("#data=")) {
    try {
      const encoded = location.hash.slice(6);
      const json = decodeURIComponent(escape(atob(encoded)));
      applyImportedData(JSON.parse(json), false);
      showToast("Paylaşılan pano yüklendi.");
      return true;
    } catch {
      showToast("Linkteki pano verisi okunamadı.");
      return false;
    }
  }
  return false;
}

// --- Şablon Yükleme ---
function loadTemplate(key) {
  const tpl = TEMPLATES[key];
  if (!tpl) return;
  pushHistory();
  state.boardWidth = tpl.boardWidth;
  state.boardHeight = tpl.boardHeight;
  state.theme = tpl.theme;
  state.nextZ = 1;
  state.items = tpl.items.map((it) => ({
    ...it,
    id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    photo: null,
    drawing: null,
    z: state.nextZ++,
    locked: false,
  }));
  state.selectedIds.clear();
  boardWidthInput.value = state.boardWidth;
  boardHeightInput.value = state.boardHeight;
  boardThemeSelect.value = state.theme;
  fitToScreen();
  renderBoard();
  saveToLocalStorage();
  showToast("Şablon yüklendi.", true);
}

// --- Diğer Kontroller ---
function bindEvents() {
  [boardWidthInput, boardHeightInput].forEach((input) => {
    input.addEventListener("focus", () => {
      pendingBoardSnap = snapshot();
    });
    input.addEventListener("input", () => {
      state.boardWidth = Math.max(30, Number(boardWidthInput.value) || 150);
      state.boardHeight = Math.max(30, Number(boardHeightInput.value) || 100);
      clampAllItems();
      renderBoard();
    });
    input.addEventListener("change", () => {
      if (pendingBoardSnap) {
        pushHistory(pendingBoardSnap);
        pendingBoardSnap = null;
      }
    });
  });

  boardThemeSelect.addEventListener("change", () => {
    pushHistory();
    state.theme = boardThemeSelect.value;
    renderBoard();
    saveToLocalStorage();
  });

  snapToggle.addEventListener("change", () => {
    state.snap = snapToggle.checked;
  });

  allowOutsideToggle.addEventListener("change", () => {
    const prev = snapshot();
    state.allowOutside = allowOutsideToggle.checked;
    if (!state.allowOutside) {
      clampAllItems();
      pushHistory(prev);
    }
    renderBoard();
  });

  const shareMenuBtn = document.getElementById("shareMenuBtn");
  const shareDropdown = document.getElementById("shareDropdown");
  if (shareMenuBtn && shareDropdown) {
    shareMenuBtn.onclick = (e) => {
      e.stopPropagation();
      shareDropdown.hidden = !shareDropdown.hidden;
    };
    window.addEventListener("click", (e) => {
      if (!e.target.closest(".share-dropdown-wrap")) {
        shareDropdown.hidden = true;
      }
    });
    shareDropdown.addEventListener("click", () => {
      shareDropdown.hidden = true;
    });
  }

  darkModeBtn.onclick = toggleDarkMode;
  if (homeDarkModeBtn) homeDarkModeBtn.onclick = toggleDarkMode;

  backHomeBtn.onclick = showHome;

  if (mobileSidebarBtn && sidebarEl) {
    mobileSidebarBtn.onclick = () => {
      sidebarEl.classList.toggle("mobile-open");
      if (layersPanelEl) layersPanelEl.classList.remove("mobile-open");
    };
  }
  if (mobileLayersBtn && layersPanelEl) {
    mobileLayersBtn.onclick = () => {
      layersPanelEl.classList.toggle("mobile-open");
      if (sidebarEl) sidebarEl.classList.remove("mobile-open");
    };
  }
  canvasArea.addEventListener("pointerdown", () => {
    if (sidebarEl) sidebarEl.classList.remove("mobile-open");
    if (layersPanelEl) layersPanelEl.classList.remove("mobile-open");
  });

  activeProjectNameInput.addEventListener("input", () => {
    state.projectName = activeProjectNameInput.value.trim() || "Adsız Pano";
    saveToLocalStorage();
  });

  function startBlankProject(name, w, h) {
    history.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    state.boardWidth = w;
    state.boardHeight = h;
    state.theme = "cork";
    state.items = [];
    state.nextZ = 1;
    state.selectedIds.clear();
    boardWidthInput.value = w;
    boardHeightInput.value = h;
    boardThemeSelect.value = "cork";
    createProjectFromCurrentState(name);
    showEditor();
  }

  document.getElementById("createNewProjectBtn").onclick = () => {
    const name = document.getElementById("newProjectName").value.trim() || "Yeni Pano";
    const w = Math.max(30, Number(document.getElementById("newProjectW").value) || 150);
    const h = Math.max(30, Number(document.getElementById("newProjectH").value) || 100);
    createProjectModal.hidden = true;
    startBlankProject(name, w, h);
  };

  openCreateModalBtn.onclick = () => {
    document.getElementById("newProjectName").value = "";
    createProjectModal.hidden = false;
    document.getElementById("newProjectName").focus();
  };
  quickCustomSizeBtn.onclick = () => {
    document.getElementById("newProjectName").value = "";
    createProjectModal.hidden = false;
    document.getElementById("newProjectW").focus();
  };
  closeCreateModalBtn.onclick = () => {
    createProjectModal.hidden = true;
  };

  document.querySelectorAll("[data-quick-w]").forEach((btn) => {
    btn.addEventListener("click", () => {
      startBlankProject(
        btn.dataset.quickName || "Yeni Pano",
        Number(btn.dataset.quickW),
        Number(btn.dataset.quickH)
      );
    });
  });

  document.querySelectorAll(".canva-nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      homeView = btn.dataset.homeView;
      renderHomeView();
    });
  });

  homeSearchInput.addEventListener("input", () => {
    homeSearchQuery = homeSearchInput.value;
    renderHomeView();
  });
  emptyTrashBtn.onclick = () => {
    openConfirmModal(
      "Çöp Kutusunu Boşalt",
      "Çöp kutusundaki tüm projeler kalıcı olarak silinecek. Bu işlem geri alınamaz.",
      () => {
        const activeOnly = getAllProjects().filter((p) => !p.deletedAt);
        saveAllProjects(activeOnly);
        renderProjectsGrid();
        showToast("Çöp kutusu boşaltıldı.");
      }
    );
  };
  confirmCancelBtn.onclick = () => {
    pendingConfirmAction = null;
    confirmModal.hidden = true;
  };
  confirmOkBtn.onclick = () => {
    if (pendingConfirmAction) pendingConfirmAction();
    pendingConfirmAction = null;
    confirmModal.hidden = true;
  };

  document.getElementById("homeImportJsonInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        history.length = 0;
        redoStack.length = 0;
        updateHistoryButtons();
        applyImportedData(parsed, false);
        createProjectFromCurrentState(file.name.replace(/\.json$/i, "") || "İçe Aktarılan Pano");
        showEditor();
        showToast("JSON projesi açıldı.");
      } catch {
        showToast("Geçersiz JSON dosyası!");
      }
    };
    reader.readAsText(file);
  });

  undoBtn.onclick = undo;
  redoBtn.onclick = redo;

  if (alignBar) {
    alignBar.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn?.dataset.align) alignSelected(btn.dataset.align);
    });
  }

  document.getElementById("zoomInBtn").onclick = () => {
    state.zoom = Math.min(3, Number((state.zoom + 0.15).toFixed(2)));
    applyTransform();
  };
  document.getElementById("zoomOutBtn").onclick = () => {
    state.zoom = Math.max(0.25, Number((state.zoom - 0.15).toFixed(2)));
    applyTransform();
  };
  document.getElementById("fitScreenBtn").onclick = fitToScreen;
  zoomLabel.onclick = () => {
    state.zoom = 1;
    centerBoard();
    applyTransform();
  };

  document.querySelectorAll(".template-btn").forEach((btn) => {
    btn.addEventListener("click", () => loadTemplate(btn.dataset.template));
  });

  document.querySelectorAll(".palette-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      addItem({
        type: btn.dataset.type,
        w: Number(btn.dataset.w),
        h: Number(btn.dataset.h),
        label: btn.dataset.label,
        color: btn.dataset.color,
      });
    });
  });

  document.getElementById("addCustomBtn").onclick = () => {
    const w = Math.max(2, Number(document.getElementById("customW").value) || 20);
    const h = Math.max(2, Number(document.getElementById("customH").value) || 20);
    addItem({ type: "paper", w, h, label: `${w}×${h} cm`, color: "#ffffff" });
  };

  document.getElementById("clearBoardBtn").onclick = () => {
    if (state.items.length === 0) return;
    openConfirmModal(
      "Panoyu Temizle",
      "Panodaki tüm öğeler silinecek. (İstersen Geri Al ile geri getirebilirsin.)",
      () => {
        pushHistory();
        state.items = [];
        state.selectedIds.clear();
        renderBoard();
        saveToLocalStorage();
        showToast("Pano temizlendi.", true);
      },
      "Panoyu Temizle"
    );
  };
}

init();

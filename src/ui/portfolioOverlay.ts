import {
  PORTFOLIO_DATA,
  type PortfolioStageId,
  type SkillCategoryId,
  type SkillItem,
} from '../data/portfolioData';

export interface PortfolioOverlayCallbacks {
  onSelectStage: (stageId: PortfolioStageId, progress: number) => void;
}

export interface PortfolioOverlayHandle {
  update: (scrollProgress: number, freeCamera: boolean) => void;
  setActiveStageForFreeCam: (stageId: PortfolioStageId) => void;
  isModalOpen: () => boolean;
}

const DRAG_GRIP_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="4" r="1.2"/><circle cx="10.5" cy="4" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12" r="1.2"/><circle cx="10.5" cy="12" r="1.2"/></svg>`;
const RESET_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;
const CLOSE_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
// Bold geometric external-link icon matching user's Image 1 (open square frame + diagonal upper-right arrow)
const EXTERNAL_LINK_SVG = `<svg class="pf-ext-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 2h7.5v3.2H5.2v13.6h13.6v-4.3H22V22H2V2Zm10.4 0H22v9.6l-3.4-3.4-5.7 5.7-2.8-2.8 5.7-5.7L12.4 2Z"/></svg>`;
const COPY_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

interface CardState {
  stageId: PortfolioStageId;
  stageProgress: number;
  el: HTMLElement;
  resetBtn: HTMLButtonElement | null;
  pinned: boolean; // once dragged or resized, explicitly pinned with left/top for bug-free PC window behavior
  left: number;
  top: number;
  width: number | null;
  height: number | null;
}

export function createPortfolioOverlay(
  callbacks: PortfolioOverlayCallbacks
): PortfolioOverlayHandle {
  const app = document.getElementById('app') ?? document.body;
  const data = PORTFOLIO_DATA;

  // 1. Top Navigation Map (Image 1 style: horizontal line + 6 labeled nodes with enlarged active dot)
  const nav = document.createElement('nav');
  nav.className = 'pf-nav';
  nav.setAttribute('aria-label', 'Portfolio sections');
  nav.innerHTML = `
    <div class="pf-nav-inner">
      <div class="pf-nav-track">
        <div class="pf-nav-fill" id="pf-nav-fill"></div>
      </div>
      <div class="pf-nav-nodes">
        ${data.stages
          .map(
            (st, idx) => `
          <button
            type="button"
            class="pf-nav-node${idx === 0 ? ' is-active' : ''}"
            data-stage="${st.id}"
            data-progress="${st.progress}"
            aria-label="${st.label}"
          >
            <span class="pf-nav-label">${st.label}</span>
            <span class="pf-nav-dot"></span>
          </button>`
          )
          .join('')}
      </div>
    </div>
  `;
  app.appendChild(nav);

  const navFill = nav.querySelector<HTMLDivElement>('#pf-nav-fill')!;
  const navBtns = Array.from(nav.querySelectorAll<HTMLButtonElement>('.pf-nav-node'));

  nav.addEventListener('pointerdown', (e) => e.stopPropagation());

  // 2. Stage Layer Container (holds all clip-revealed, draggable portfolio section cards)
  const layer = document.createElement('div');
  layer.className = 'pf-stage-layer';
  app.appendChild(layer);

  // Intro minimal hero cue (Stage 1)
  const introEl = document.createElement('div');
  introEl.className = 'pf-intro-hero';
  introEl.innerHTML = `
    <div class="pf-intro-name">${data.ownerName}</div>
    <div class="pf-intro-sub">${data.tagline}</div>
    <div class="pf-scroll-cue">
      <span>Scroll to explore</span>
      <span class="pf-scroll-arrow" aria-hidden="true">↓</span>
    </div>
  `;
  layer.appendChild(introEl);

  const cards: CardState[] = [];

  const registerDraggableCard = (
    stageId: PortfolioStageId,
    stageProgress: number,
    anchorClass: string,
    title: string,
    badge: string,
    bodyHtml: string
  ): HTMLElement => {
    const card = document.createElement('section');
    card.className = `pf-card ${anchorClass}`;
    card.dataset.stage = stageId;
    card.setAttribute('aria-label', title);
    card.innerHTML = `
      <header class="pf-card-header" title="Drag to reposition">
        <div class="pf-card-title-group">
          <span class="pf-drag-grip">${DRAG_GRIP_SVG}</span>
          <span class="pf-card-badge">${badge}</span>
          <h2 class="pf-card-title">${title}</h2>
        </div>
        <button type="button" class="pf-reset-pos-btn" title="Reset card position" aria-label="Reset card position">
          ${RESET_SVG}
        </button>
      </header>
      <div class="pf-card-body">
        ${bodyHtml}
      </div>
      <div class="pf-resize-handle pf-resize-n" data-resize="n" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-s" data-resize="s" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-e" data-resize="e" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-w" data-resize="w" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-ne" data-resize="ne" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-nw" data-resize="nw" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-se" data-resize="se" aria-hidden="true"></div>
      <div class="pf-resize-handle pf-resize-sw" data-resize="sw" aria-hidden="true"></div>
    `;
    layer.appendChild(card);

    const header = card.querySelector<HTMLElement>('.pf-card-header')!;
    const resetBtn = card.querySelector<HTMLButtonElement>('.pf-reset-pos-btn')!;
    const resizeHandles = Array.from(card.querySelectorAll<HTMLElement>('.pf-resize-handle'));

    const state: CardState = {
      stageId,
      stageProgress,
      el: card,
      resetBtn,
      pinned: false,
      left: 0,
      top: 0,
      width: null,
      height: null,
    };
    cards.push(state);

    const updateResetVisibility = () => {
      resetBtn.classList.toggle('is-visible', state.pinned);
    };

    /**
     * Converts any CSS-anchored card (right/bottom/center) into explicit left/top pixel coordinates
     * matching Experience's rock-solid top-left window coordinate space before dragging or resizing.
     */
    const ensurePinnedTopLeft = () => {
      if (state.pinned) return;
      const rect = card.getBoundingClientRect();
      state.pinned = true;
      state.left = rect.left;
      state.top = rect.top;
      state.width = rect.width;
      state.height = rect.height;

      card.classList.add('is-pinned');
      card.style.left = `${Math.round(rect.left)}px`;
      card.style.top = `${Math.round(rect.top)}px`;
      card.style.right = 'auto';
      card.style.bottom = 'auto';
      card.style.margin = '0';
      card.style.width = `${Math.round(rect.width)}px`;
      card.style.height = `${Math.round(rect.height)}px`;
      updateResetVisibility();
    };

    // Stop pointerdown from orbiting the 3D canvas; NEVER stop wheel so scrolling always drives camera!
    card.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });

    // Enable smooth manual dragging from the card header (or non-button background)
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOriginLeft = 0;
    let dragOriginTop = 0;

    // Enable PC-browser-style 8-direction window resizing (width & height, identical behavior on ALL cards)
    let resizingDir: string | null = null;
    let resizeStartX = 0;
    let resizeStartY = 0;
    let resizeStartLeft = 0;
    let resizeStartTop = 0;
    let resizeStartW = 0;
    let resizeStartH = 0;

    const beginDrag = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, label, .pf-resize-handle, .pf-filter-menu')) return;
      ensurePinnedTopLeft();
      dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOriginLeft = state.left;
      dragOriginTop = state.top;
      card.classList.add('is-dragging');
      header.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    };

    header.addEventListener('pointerdown', beginDrag);
    card.addEventListener('pointerdown', (e) => {
      if (!(e.target as HTMLElement | null)?.closest('button, a, input, label, .pf-resize-handle, .pf-filter-menu')) {
        beginDrag(e);
      }
    });

    resizeHandles.forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        ensurePinnedTopLeft();
        resizingDir = handle.dataset.resize ?? 'se';
        resizeStartX = e.clientX;
        resizeStartY = e.clientY;
        resizeStartLeft = state.left;
        resizeStartTop = state.top;
        resizeStartW = state.width ?? card.getBoundingClientRect().width;
        resizeStartH = state.height ?? card.getBoundingClientRect().height;
        card.classList.add('is-resizing');
        handle.setPointerCapture?.(e.pointerId);
      });
    });

    window.addEventListener('pointermove', (e) => {
      if (resizingDir) {
        const dx = e.clientX - resizeStartX;
        const dy = e.clientY - resizeStartY;
        const pad = 12;
        const minW = 280;
        const minH = 170;

        let nextLeft = resizeStartLeft;
        let nextTop = resizeStartTop;
        let nextW = resizeStartW;
        let nextH = resizeStartH;

        if (resizingDir.includes('e')) {
          const maxW = Math.max(minW, window.innerWidth - resizeStartLeft - pad);
          nextW = Math.max(minW, Math.min(maxW, resizeStartW + dx));
        }
        if (resizingDir.includes('w')) {
          const rightEdge = resizeStartLeft + resizeStartW;
          const maxW = Math.max(minW, rightEdge - pad);
          nextW = Math.max(minW, Math.min(maxW, resizeStartW - dx));
          nextLeft = rightEdge - nextW;
        }
        if (resizingDir.includes('s')) {
          const maxH = Math.max(minH, window.innerHeight - resizeStartTop - pad);
          nextH = Math.max(minH, Math.min(maxH, resizeStartH + dy));
        }
        if (resizingDir.includes('n')) {
          const bottomEdge = resizeStartTop + resizeStartH;
          const maxH = Math.max(minH, bottomEdge - 74); // stay clear of top navigation map
          nextH = Math.max(minH, Math.min(maxH, resizeStartH - dy));
          nextTop = bottomEdge - nextH;
        }

        state.left = nextLeft;
        state.top = nextTop;
        state.width = nextW;
        state.height = nextH;

        card.style.left = `${Math.round(nextLeft)}px`;
        card.style.top = `${Math.round(nextTop)}px`;
        card.style.width = `${Math.round(nextW)}px`;
        card.style.height = `${Math.round(nextH)}px`;
        updateResetVisibility();
        return;
      }

      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      const w = state.width ?? card.getBoundingClientRect().width;
      const h = state.height ?? card.getBoundingClientRect().height;
      const pad = 12;
      state.left = Math.max(pad, Math.min(window.innerWidth - w - pad, dragOriginLeft + dx));
      state.top = Math.max(72, Math.min(window.innerHeight - h - pad, dragOriginTop + dy));
      card.style.left = `${Math.round(state.left)}px`;
      card.style.top = `${Math.round(state.top)}px`;
      updateResetVisibility();
    });

    window.addEventListener('pointerup', () => {
      if (dragging) {
        dragging = false;
        card.classList.remove('is-dragging');
      }
      if (resizingDir) {
        resizingDir = null;
        card.classList.remove('is-resizing');
      }
    });

    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.pinned = false;
      state.left = 0;
      state.top = 0;
      state.width = null;
      state.height = null;
      card.classList.remove('is-pinned');
      card.style.left = '';
      card.style.top = '';
      card.style.right = '';
      card.style.bottom = '';
      card.style.margin = '';
      card.style.width = '';
      card.style.height = '';
      updateResetVisibility();
    });

    return card;
  };

  // --- Stage 2: About Me (real bio + clickable GitHub/LinkedIn links + Copy-to-Clipboard Email row) ---
  const aboutCard = registerDraggableCard(
    'about',
    0.2,
    'pf-card--about',
    data.about.heading,
    '02',
    `<p class="pf-about-bio">${data.about.bio}</p>
     <div class="pf-contact-list" aria-label="Contact links">
       ${data.about.contacts
         .map((c) => {
           if (c.id === 'email') {
             return `
               <div class="pf-contact-row">
                 <div class="pf-contact-row-left">
                   <span class="pf-contact-icon">${c.iconSvg}</span>
                   <span class="pf-contact-text">${c.label}</span>
                 </div>
                 <button
                   type="button"
                   class="pf-copy-btn"
                   data-copy-text="${c.label}"
                   aria-label="Copy email address"
                 >
                   ${COPY_SVG}
                   <span class="pf-copy-label">Copy</span>
                 </button>
               </div>`;
           }
           return `
             <a
               class="pf-contact-link"
               href="${c.href}"
               target="_blank"
               rel="noopener noreferrer"
             >
               <span class="pf-contact-icon">${c.iconSvg}</span>
               <span class="pf-contact-text">${c.label}</span>
             </a>`;
         })
         .join('')}
     </div>`
  );

  aboutCard.addEventListener('click', async (e) => {
    const copyBtn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.pf-copy-btn');
    if (!copyBtn) return;
    e.stopPropagation();
    const text = copyBtn.dataset.copyText ?? '';
    if (!text) return;

    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    const labelEl = copyBtn.querySelector<HTMLSpanElement>('.pf-copy-label');
    copyBtn.classList.add('is-copied');
    if (labelEl) labelEl.textContent = 'Copied!';
    window.setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (labelEl) labelEl.textContent = 'Copy';
    }, 1800);
  });

  // --- Stage 3: Experience (on LEFT while yellow bird is on RIGHT) ---
  let expIndex = 0;
  const renderExperienceBody = () => {
    const item = data.experiences[expIndex];
    const tabsHtml =
      data.experiences.length > 1
        ? `<div class="pf-item-tabs" role="tablist" aria-label="Experience items">
            ${data.experiences
              .map(
                (ex, idx) => `
              <button type="button" class="pf-item-tab${idx === expIndex ? ' is-active' : ''}" data-exp-idx="${idx}">
                ${ex.year}
              </button>`
              )
              .join('')}
          </div>`
        : '';
    return `
      ${tabsHtml}
      <div class="pf-entry">
        <div class="pf-entry-meta">${item.year} · ${item.location}</div>
        <h3 class="pf-entry-heading">${item.company}</h3>
        <div class="pf-entry-role">${item.role}</div>
        <div class="pf-field">
          <span class="pf-field-label">Responsibilities</span>
          <p>${item.responsibilities}</p>
        </div>
        <div class="pf-field">
          <span class="pf-field-label">Key Contributions</span>
          <p>${item.contributions}</p>
        </div>
      </div>
    `;
  };

  const expCard = registerDraggableCard(
    'experience',
    0.4,
    'pf-card--experience',
    'Experience',
    '03',
    renderExperienceBody()
  );
  const expBody = expCard.querySelector<HTMLElement>('.pf-card-body')!;
  expBody.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-exp-idx]');
    if (!btn) return;
    expIndex = Number(btn.dataset.expIdx ?? 0);
    expBody.innerHTML = renderExperienceBody();
  });

  // --- Stage 4: Projects (Image 2 pagination bar + Image 1 external-link icons + summary-first + bulleted Problem/Solution) ---
  let projIndex = 0;

  const renderProjectPagination = (currentIdx: number, total: number): string => {
    const pages: (number | 'ellipsis')[] = [];
    if (total <= 5) {
      for (let i = 0; i < total; i++) pages.push(i);
    } else if (currentIdx <= 2) {
      pages.push(0, 1, 2, 3, 'ellipsis', total - 1);
    } else if (currentIdx >= total - 3) {
      pages.push(0, 'ellipsis', total - 4, total - 3, total - 2, total - 1);
    } else {
      pages.push(0, 'ellipsis', currentIdx - 1, currentIdx, currentIdx + 1, 'ellipsis', total - 1);
    }

    const isFirst = currentIdx === 0;
    const isLast = currentIdx === total - 1;

    return `
      <nav class="pf-pagination" aria-label="Projects pagination">
        <button type="button" class="pf-page-btn pf-page-nav" data-proj-idx="0" ${isFirst ? 'disabled' : ''}>« First</button>
        <button type="button" class="pf-page-btn pf-page-nav" data-proj-idx="${Math.max(0, currentIdx - 1)}" ${isFirst ? 'disabled' : ''}>‹ Back</button>
        ${pages
          .map((p) => {
            if (p === 'ellipsis') {
              return `<span class="pf-page-ellipsis" aria-hidden="true">…</span>`;
            }
            const title = data.projects[p]?.title ?? `Project ${p + 1}`;
            return `<button type="button" class="pf-page-btn pf-page-num${p === currentIdx ? ' is-active' : ''}" data-proj-idx="${p}" title="${title}" aria-current="${p === currentIdx ? 'page' : 'false'}">${p + 1}</button>`;
          })
          .join('')}
        <button type="button" class="pf-page-btn pf-page-nav" data-proj-idx="${Math.min(total - 1, currentIdx + 1)}" ${isLast ? 'disabled' : ''}>Next ›</button>
        <button type="button" class="pf-page-btn pf-page-nav" data-proj-idx="${total - 1}" ${isLast ? 'disabled' : ''}>Last »</button>
      </nav>
    `;
  };

  const renderProjectsBody = () => {
    const item = data.projects[projIndex];
    return `
      ${renderProjectPagination(projIndex, data.projects.length)}
      <div class="pf-entry">
        <div class="pf-entry-header-row">
          <span class="pf-entry-meta">${item.year}</span>
          <div class="pf-project-links">
            ${item.links
              .map(
                (lk) =>
                  `<a class="pf-project-link" href="${lk.url}" target="_blank" rel="noopener noreferrer"><span>${lk.label}</span>${EXTERNAL_LINK_SVG}</a>`
              )
              .join('')}
          </div>
        </div>
        <h3 class="pf-entry-heading">${item.title}</h3>
        <p class="pf-project-summary">${item.summary}</p>
        <div class="pf-field">
          <span class="pf-field-label">Problem</span>
          <ul class="pf-bullet-list">
            ${item.problem.map((pt) => `<li>${pt}</li>`).join('')}
          </ul>
        </div>
        <div class="pf-field">
          <span class="pf-field-label">Solution</span>
          <ul class="pf-bullet-list">
            ${item.solution.map((pt) => `<li>${pt}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  };

  const projCard = registerDraggableCard(
    'projects',
    0.6,
    'pf-card--projects',
    'Projects',
    '04',
    renderProjectsBody()
  );
  const projBody = projCard.querySelector<HTMLElement>('.pf-card-body')!;
  projBody.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-proj-idx]');
    if (!btn) return;
    projIndex = Number(btn.dataset.projIdx ?? 0);
    projBody.innerHTML = renderProjectsBody();
  });

  // --- Stage 5: Education (climbing the trunk, with institutional logos) ---
  let eduIndex = 0;
  const renderEducationBody = () => {
    const item = data.education[eduIndex];
    return `
      <div class="pf-item-tabs" role="tablist" aria-label="Education items">
        ${data.education
          .map(
            (ed, idx) => `
          <button type="button" class="pf-item-tab${idx === eduIndex ? ' is-active' : ''}" data-edu-idx="${idx}">
            ${ed.startYear}–${ed.endYear}
          </button>`
          )
          .join('')}
      </div>
      <div class="pf-entry">
        <div class="pf-edu-hero">
          <div class="pf-edu-logo-wrap">
            <img class="pf-edu-logo" src="${item.logo}" alt="${item.logoAlt}" />
          </div>
          <div class="pf-edu-hero-text">
            <div class="pf-entry-meta">${item.startYear} – ${item.endYear}</div>
            <h3 class="pf-entry-heading">${item.institution}</h3>
          </div>
        </div>
        <div class="pf-edu-grid">
          ${
            item.faculty
              ? `<div class="pf-field">
                  <span class="pf-field-label">Faculty</span>
                  <p>${item.faculty}</p>
                </div>`
              : ''
          }
          <div class="pf-field">
            <span class="pf-field-label">Degree / Program</span>
            <p>${item.degree}</p>
          </div>
          <div class="pf-field">
            <span class="pf-field-label">Academic Standing</span>
            <p>${item.expectedGraduation ? `Expected Graduation: ${item.expectedGraduation} · ` : ''}GPAX: ${item.gpax}</p>
          </div>
        </div>
      </div>
    `;
  };

  const eduCard = registerDraggableCard(
    'education',
    0.8,
    'pf-card--education',
    'Education',
    '05',
    renderEducationBody()
  );
  const eduBody = eduCard.querySelector<HTMLElement>('.pf-card-body')!;
  eduBody.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-edu-idx]');
    if (!btn) return;
    eduIndex = Number(btn.dataset.eduIdx ?? 0);
    eduBody.innerHTML = renderEducationBody();
  });

  // --- Stage 6: Skills (bird's-eye view, default All Categories, strictly cropped inside card + portal filter menu) ---
  const selectedSkillCategories = new Set<SkillCategoryId>(data.defaultSkillCategories);
  let filterDropdownOpen = false;

  const getFilterSummaryText = (): string => {
    if (selectedSkillCategories.size === 0) return 'None selected';
    if (selectedSkillCategories.size === data.skillCategories.length) return 'All Categories';
    if (selectedSkillCategories.size === 1) {
      const onlyId = Array.from(selectedSkillCategories)[0];
      return data.skillCategories.find((c) => c.id === onlyId)?.label ?? '1 selected';
    }
    return `${selectedSkillCategories.size} Categories`;
  };

  // Mount filter dropdown menu on #app (portal) so .pf-card--skills can strictly crop overflowing logos with overflow:hidden
  const filterMenuPortal = document.createElement('div');
  filterMenuPortal.className = 'pf-filter-menu';
  filterMenuPortal.id = 'pf-skill-filter-menu';
  filterMenuPortal.setAttribute('role', 'menu');
  filterMenuPortal.setAttribute('aria-label', 'Filter skills by category');
  app.appendChild(filterMenuPortal);

  filterMenuPortal.addEventListener('pointerdown', (e) => e.stopPropagation());
  filterMenuPortal.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

  const renderFilterPortal = () => {
    filterMenuPortal.classList.toggle('is-open', filterDropdownOpen);
    filterMenuPortal.innerHTML = `
      <div class="pf-filter-actions">
        <button type="button" class="pf-filter-mini-btn" data-filter-action="all">Select All</button>
        <button type="button" class="pf-filter-mini-btn" data-filter-action="none">Clear</button>
      </div>
      ${data.skillCategories
        .map((cat) => {
          const checked = selectedSkillCategories.has(cat.id);
          const count = data.skills.filter((s) => s.category === cat.id).length;
          return `
            <label class="pf-filter-option">
              <input
                type="checkbox"
                class="pf-filter-check"
                data-cat-id="${cat.id}"
                ${checked ? 'checked' : ''}
              />
              <span class="pf-filter-opt-text">${cat.label}</span>
              <span class="pf-filter-opt-count">${count}</span>
            </label>`;
        })
        .join('')}
    `;
  };

  const positionFilterPortal = () => {
    if (!filterDropdownOpen) return;
    const trigger = skillsBody.querySelector<HTMLButtonElement>('#pf-skill-filter-btn');
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuW = 248;
    const menuH = Math.min(340, filterMenuPortal.offsetHeight || 290);
    const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.left));
    // Open upward if near bottom edge, otherwise directly below button
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top = spaceBelow >= menuH ? rect.bottom + 6 : Math.max(72, rect.top - menuH - 6);
    filterMenuPortal.style.left = `${Math.round(left)}px`;
    filterMenuPortal.style.top = `${Math.round(top)}px`;
  };

  const renderSkillsBody = () => {
    const filteredSkills = data.skills.filter((sk) => selectedSkillCategories.has(sk.category));
    return `
      <div class="pf-skills-toolbar">
        <button
          type="button"
          class="pf-filter-trigger${filterDropdownOpen ? ' is-open' : ''}"
          id="pf-skill-filter-btn"
          aria-haspopup="true"
          aria-expanded="${filterDropdownOpen}"
        >
          <span class="pf-filter-trigger-label">Filter: <strong>${getFilterSummaryText()}</strong></span>
          <span class="pf-filter-caret" aria-hidden="true">▾</span>
        </button>
        <span class="pf-skills-count">${filteredSkills.length} shown</span>
      </div>
      <div class="pf-skills-viewport">
        ${
          filteredSkills.length === 0
            ? `<p class="pf-skills-empty">Select at least one category in Filter to view skills.</p>`
            : `<div class="pf-skills-grid">
                ${filteredSkills
                  .map(
                    (sk) => `
                  <button
                    type="button"
                    class="pf-skill-icon-btn"
                    data-skill-id="${sk.id}"
                    title="${sk.name}"
                    aria-label="Inspect ${sk.name} skill"
                  >
                    <span class="pf-skill-svg">${sk.iconSvg}</span>
                    <span class="pf-skill-short">${sk.name}</span>
                  </button>`
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;
  };

  const skillsCard = registerDraggableCard(
    'skills',
    1.0,
    'pf-card--skills',
    'Skills',
    '06',
    renderSkillsBody()
  );
  const skillsBody = skillsCard.querySelector<HTMLElement>('.pf-card-body')!;

  const rerenderSkills = () => {
    skillsBody.innerHTML = renderSkillsBody();
    renderFilterPortal();
    positionFilterPortal();
  };

  renderFilterPortal();

  skillsBody.addEventListener('click', (e) => {
    const trigger = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('#pf-skill-filter-btn');
    if (trigger) {
      e.stopPropagation();
      filterDropdownOpen = !filterDropdownOpen;
      rerenderSkills();
      return;
    }
  });

  filterMenuPortal.addEventListener('click', (e) => {
    const actionBtn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-filter-action]');
    if (!actionBtn) return;
    if (actionBtn.dataset.filterAction === 'all') {
      data.skillCategories.forEach((c) => selectedSkillCategories.add(c.id));
    } else {
      selectedSkillCategories.clear();
    }
    rerenderSkills();
  });

  filterMenuPortal.addEventListener('change', (e) => {
    const input = (e.target as HTMLElement | null)?.closest<HTMLInputElement>('.pf-filter-check');
    if (!input) return;
    const catId = input.dataset.catId as SkillCategoryId | undefined;
    if (!catId) return;
    if (input.checked) {
      selectedSkillCategories.add(catId);
    } else {
      selectedSkillCategories.delete(catId);
    }
    rerenderSkills();
  });

  // Close the skills dropdown when clicking outside of it
  window.addEventListener('pointerdown', (e) => {
    if (!filterDropdownOpen) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest('#pf-skill-filter-btn') && !target?.closest('#pf-skill-filter-menu')) {
      filterDropdownOpen = false;
      rerenderSkills();
    }
  });

  // 3. Full-Screen Skill Expansion Modal
  const modal = document.createElement('div');
  modal.className = 'pf-skill-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
    <div class="pf-skill-modal-backdrop"></div>
    <div class="pf-skill-modal-sheet">
      <button type="button" class="pf-skill-modal-close" aria-label="Close skill details">
        ${CLOSE_SVG}
      </button>
      <div class="pf-skill-modal-icon" id="pf-modal-icon"></div>
      <h2 class="pf-skill-modal-title" id="pf-modal-title"></h2>
      <div class="pf-skill-modal-pills">
        <span class="pf-skill-pill" id="pf-modal-duration"></span>
        <span class="pf-skill-pill pf-skill-pill--muted" id="pf-modal-first"></span>
      </div>
      <p class="pf-skill-modal-desc" id="pf-modal-desc"></p>
    </div>
  `;
  app.appendChild(modal);

  const modalIconEl = modal.querySelector<HTMLElement>('#pf-modal-icon')!;
  const modalTitleEl = modal.querySelector<HTMLElement>('#pf-modal-title')!;
  const modalDurationEl = modal.querySelector<HTMLElement>('#pf-modal-duration')!;
  const modalFirstEl = modal.querySelector<HTMLElement>('#pf-modal-first')!;
  const modalDescEl = modal.querySelector<HTMLElement>('#pf-modal-desc')!;
  const modalCloseBtn = modal.querySelector<HTMLButtonElement>('.pf-skill-modal-close')!;
  const modalBackdrop = modal.querySelector<HTMLElement>('.pf-skill-modal-backdrop')!;

  let modalOpen = false;

  const openSkillModal = (skill: SkillItem) => {
    modalIconEl.innerHTML = skill.iconSvg;
    modalIconEl.style.setProperty('--skill-accent', skill.color);
    modalTitleEl.textContent = skill.name;
    modalDurationEl.textContent = skill.experienceDuration;
    modalFirstEl.textContent = skill.firstEncountered;
    modalDescEl.textContent = skill.description;
    modalOpen = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modalCloseBtn.focus();
  };

  const closeSkillModal = () => {
    if (!modalOpen) return;
    modalOpen = false;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  };

  modal.addEventListener('pointerdown', (e) => e.stopPropagation());
  modal.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  modalCloseBtn.addEventListener('click', closeSkillModal);
  modalBackdrop.addEventListener('click', closeSkillModal);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOpen) closeSkillModal();
  });

  skillsCard.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-skill-id]');
    if (!btn) return;
    const skill = data.skills.find((s) => s.id === btn.dataset.skillId);
    if (skill) openSkillModal(skill);
  });

  // Top nav click wiring
  let freeCamStage: PortfolioStageId = 'intro';

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const stageId = btn.dataset.stage as PortfolioStageId;
      const progress = Number(btn.dataset.progress ?? 0);
      freeCamStage = stageId;
      callbacks.onSelectStage(stageId, progress);
    });
  });

  const getNearestStage = (progress: number): PortfolioStageId => {
    let nearest = data.stages[0];
    let minDist = Infinity;
    for (const st of data.stages) {
      const d = Math.abs(progress - st.progress);
      if (d < minDist) {
        minDist = d;
        nearest = st;
      }
    }
    return nearest.id;
  };

  return {
    isModalOpen: () => modalOpen,
    setActiveStageForFreeCam(stageId: PortfolioStageId) {
      freeCamStage = stageId;
    },
    update(scrollProgress: number, freeCamera: boolean) {
      const activeStageId = freeCamera ? freeCamStage : getNearestStage(scrollProgress);
      const activeStageMeta =
        data.stages.find((s) => s.id === activeStageId) ?? data.stages[0];

      // Update top navigation map progress bar & enlarged active station dot
      const fillPct = freeCamera
        ? activeStageMeta.progress * 100
        : Math.max(0, Math.min(100, scrollProgress * 100));
      navFill.style.width = `${fillPct.toFixed(2)}%`;

      navBtns.forEach((btn) => {
        const stId = btn.dataset.stage as PortfolioStageId;
        const stProg = Number(btn.dataset.progress ?? 0);
        btn.classList.toggle('is-active', stId === activeStageId);
        btn.classList.toggle(
          'is-passed',
          (freeCamera ? activeStageMeta.progress : scrollProgress) >= stProg - 0.015
        );
      });

      // Stage 1 intro welcome cue (visible near t=0 in Scroll Mode or when Overview selected)
      const introVis = freeCamera
        ? activeStageId === 'intro'
          ? 0.85
          : 0
        : Math.max(0, 1 - scrollProgress / 0.11);
      introEl.style.opacity = introVis.toFixed(3);
      introEl.style.transform = `translate(-50%, ${((1 - introVis) * 14).toFixed(1)}px)`;
      introEl.style.pointerEvents = introVis > 0.2 ? 'auto' : 'none';

      // Update every portfolio section card with smooth frame-clipped progressive reveal
      for (const card of cards) {
        let vis = 0;
        if (freeCamera) {
          vis = activeStageId === card.stageId ? 1 : 0;
        } else {
          // Gradual reveal as user scrolls closer to this stage stop, peaking cleanly in the center window
          const dist = Math.abs(scrollProgress - card.stageProgress);
          const fullRadius = 0.048;
          const fadeRadius = 0.115;
          if (dist <= fullRadius) {
            vis = 1;
          } else if (dist < fadeRadius) {
            const t = 1 - (dist - fullRadius) / (fadeRadius - fullRadius);
            vis = t * t * (3 - 2 * t); // smoothstep
          } else {
            vis = 0;
          }
        }

        const isInteractive = vis > 0.25;
        // Clip card progressively from bottom edge into full frame as the camera approaches;
        // clear clipPath once fully open so dropdown menus can extend cleanly if needed.
        const clipBottom = ((1 - vis) * 100).toFixed(1);
        card.el.style.clipPath =
          vis >= 0.995 ? 'none' : `inset(0% 0% ${clipBottom}% 0% round 20px)`;
        card.el.style.opacity = vis.toFixed(3);
        card.el.style.setProperty('--reveal-y', `${((1 - vis) * 18).toFixed(1)}px`);
        card.el.style.setProperty('--reveal-scale', (0.96 + vis * 0.04).toFixed(4));
        card.el.classList.toggle('is-interactive', isInteractive);
        if (card.stageId === 'skills' && filterDropdownOpen) {
          if (!isInteractive) {
            filterDropdownOpen = false;
            renderFilterPortal();
          } else {
            positionFilterPortal();
          }
        }
      }
    },
  };
}

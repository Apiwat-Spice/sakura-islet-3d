export interface ControlPanelCallbacks {
  onTimeChange: (timeHours: number) => void;
  onAzimuthChange: (azimuthDeg: number) => void;
  onPresetSelect: (targetTimeHours: number) => void;
  onAutoCycleToggle: (enabled: boolean) => void;
  onFreeCameraChange: (enabled: boolean) => void;
}

export interface ControlPanelHandle {
  sync: (
    timeHours: number,
    azimuthDeg: number,
    nightFactor: number,
    autoCycle: boolean,
    freeCamera: boolean
  ) => void;
}

const SUN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
const PLAY_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>`;
const PAUSE_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;

const PRESETS: { id: string; label: string; time: number }[] = [
  { id: 'dawn', label: 'Dawn', time: 6.25 },
  { id: 'day', label: 'Day', time: 10.75 },
  { id: 'sunset', label: 'Sunset', time: 17.85 },
  { id: 'night', label: 'Night', time: 22.5 },
];

function formatClock(hours: number): string {
  const norm = ((hours % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getPhaseLabel(hours: number): string {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5.2 && h < 7.5) return 'Dawn';
  if (h >= 7.5 && h < 16.5) return 'Day';
  if (h >= 16.5 && h < 19.2) return 'Sunset';
  return 'Night';
}

export function createDayNightControlPanel(
  initialTime: number,
  initialAzimuth: number,
  initialFreeCamera: boolean,
  callbacks: ControlPanelCallbacks
): ControlPanelHandle {
  const app = document.getElementById('app') ?? document.body;

  // Subtle corner trigger visible only when the config panel is auto-hidden
  const triggerBtn = document.createElement('button');
  triggerBtn.className = 'dn-trigger';
  triggerBtn.type = 'button';
  triggerBtn.setAttribute('aria-label', 'Show Day/Night Controls');
  triggerBtn.innerHTML = SUN_SVG;

  // Compact bottom-right frosted-glass panel
  const panel = document.createElement('aside');
  panel.className = 'dn-panel';
  panel.setAttribute('aria-label', 'Day and Night Controls');
  panel.innerHTML = `
    <div class="dn-header">
      <div class="dn-time-badge">
        <span class="dn-icon" id="dn-icon">${SUN_SVG}</span>
        <span class="dn-clock" id="dn-clock">${formatClock(initialTime)}</span>
        <span class="dn-phase" id="dn-phase">${getPhaseLabel(initialTime)}</span>
      </div>
      <button type="button" class="dn-cycle-btn" id="dn-cycle-btn" title="Auto-cycle day & night" aria-label="Toggle auto day-night cycle">
        ${PLAY_SVG}
      </button>
    </div>

    <div class="dn-presets" id="dn-presets">
      ${PRESETS.map(
        (p) => `<button type="button" class="dn-preset-btn" data-preset="${p.id}" data-time="${p.time}">${p.label}</button>`
      ).join('')}
    </div>

    <div class="dn-row">
      <div class="dn-label-row">
        <span>Time of Day</span>
        <span id="dn-time-sub">${formatClock(initialTime)}</span>
      </div>
      <input id="dn-time-slider" class="dn-slider dn-slider--time" type="range" min="0" max="24" step="0.05" value="${initialTime}" aria-label="Time of Day" />
    </div>

    <div class="dn-row">
      <div class="dn-label-row">
        <span>Shadow Angle</span>
        <span id="dn-az-val">${Math.round(initialAzimuth)}°</span>
      </div>
      <input id="dn-az-slider" class="dn-slider" type="range" min="-180" max="180" step="1" value="${initialAzimuth}" aria-label="Shadow Angle" />
    </div>

    <div class="dn-divider"></div>

    <label class="dn-check-row" for="dn-free-cam">
      <span class="dn-check-left">
        <input id="dn-free-cam" class="dn-checkbox" type="checkbox" ${initialFreeCamera ? 'checked' : ''} />
        <span>Free Camera</span>
      </span>
      <span class="dn-mode-tag" id="dn-mode-tag">${initialFreeCamera ? 'Free' : 'Scroll'}</span>
    </label>
  `;

  app.appendChild(triggerBtn);
  app.appendChild(panel);

  const iconEl = panel.querySelector<HTMLSpanElement>('#dn-icon')!;
  const clockEl = panel.querySelector<HTMLSpanElement>('#dn-clock')!;
  const phaseEl = panel.querySelector<HTMLSpanElement>('#dn-phase')!;
  const timeSubEl = panel.querySelector<HTMLSpanElement>('#dn-time-sub')!;
  const timeSlider = panel.querySelector<HTMLInputElement>('#dn-time-slider')!;
  const azSlider = panel.querySelector<HTMLInputElement>('#dn-az-slider')!;
  const azValEl = panel.querySelector<HTMLSpanElement>('#dn-az-val')!;
  const cycleBtn = panel.querySelector<HTMLButtonElement>('#dn-cycle-btn')!;
  const freeCamCheckbox = panel.querySelector<HTMLInputElement>('#dn-free-cam')!;
  const modeTagEl = panel.querySelector<HTMLSpanElement>('#dn-mode-tag')!;
  const presetBtns = Array.from(panel.querySelectorAll<HTMLButtonElement>('.dn-preset-btn'));

  let isAutoCycle = false;
  let isHoveringPanel = false;
  let isDragging = false;
  let hideTimer: number | null = null;
  let isHidden = false;

  const AUTO_HIDE_MS = 3500;
  const CORNER_WAKE_W = 240;
  const CORNER_WAKE_H = 190;

  const setHidden = (hidden: boolean) => {
    isHidden = hidden;
    panel.classList.toggle('is-hidden', hidden);
    triggerBtn.classList.toggle('is-visible', hidden);
  };

  const scheduleHide = (delayMs = AUTO_HIDE_MS) => {
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
    }
    hideTimer = window.setTimeout(() => {
      if (!isHoveringPanel && !isDragging) {
        setHidden(true);
      }
    }, delayMs);
  };

  const revealPanel = () => {
    if (isHidden) {
      setHidden(false);
    }
    scheduleHide();
  };

  // Start visible briefly on first load so user discovers it, then auto-hide if unused
  scheduleHide(4200);

  // Wake panel when cursor moves into bottom-right corner
  window.addEventListener(
    'pointermove',
    (e) => {
      const distRight = window.innerWidth - e.clientX;
      const distBottom = window.innerHeight - e.clientY;
      if (distRight <= CORNER_WAKE_W && distBottom <= CORNER_WAKE_H) {
        revealPanel();
      }
    },
    { passive: true }
  );

  triggerBtn.addEventListener('pointerenter', revealPanel);
  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    revealPanel();
  });

  panel.addEventListener('pointerenter', () => {
    isHoveringPanel = true;
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (isHidden) setHidden(false);
  });

  panel.addEventListener('pointerleave', () => {
    isHoveringPanel = false;
    if (!isDragging) {
      scheduleHide();
    }
  });

  // Prevent pointer interactions inside the panel from orbiting the 3D scene
  panel.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    isDragging = true;
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
  });

  window.addEventListener('pointerup', () => {
    if (isDragging) {
      isDragging = false;
      if (!isHoveringPanel) {
        scheduleHide();
      }
    }
  });

  panel.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

  timeSlider.addEventListener('input', () => {
    const val = parseFloat(timeSlider.value);
    callbacks.onTimeChange(val);
    scheduleHide();
  });

  azSlider.addEventListener('input', () => {
    const val = parseFloat(azSlider.value);
    callbacks.onAzimuthChange(val);
    scheduleHide();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = parseFloat(btn.dataset.time ?? '10.75');
      callbacks.onPresetSelect(target);
      scheduleHide();
    });
  });

  cycleBtn.addEventListener('click', () => {
    isAutoCycle = !isAutoCycle;
    callbacks.onAutoCycleToggle(isAutoCycle);
    scheduleHide();
  });

  freeCamCheckbox.addEventListener('change', () => {
    callbacks.onFreeCameraChange(freeCamCheckbox.checked);
    scheduleHide();
  });

  let lastIconNight: boolean | null = null;

  return {
    sync(
      timeHours: number,
      azimuthDeg: number,
      nightFactor: number,
      autoCycle: boolean,
      freeCamera: boolean
    ) {
      const clock = formatClock(timeHours);
      const phase = getPhaseLabel(timeHours);

      clockEl.textContent = clock;
      timeSubEl.textContent = clock;
      phaseEl.textContent = phase;
      azValEl.textContent = `${Math.round(azimuthDeg)}°`;

      if (!isDragging) {
        timeSlider.value = String(((timeHours % 24) + 24) % 24);
        azSlider.value = String(azimuthDeg);
      }

      if (freeCamCheckbox.checked !== freeCamera) {
        freeCamCheckbox.checked = freeCamera;
      }
      modeTagEl.textContent = freeCamera ? 'Free' : 'Scroll';
      document.body.classList.toggle('mode-scroll', !freeCamera);

      isAutoCycle = autoCycle;
      cycleBtn.classList.toggle('is-active', autoCycle);
      cycleBtn.innerHTML = autoCycle ? PAUSE_SVG : PLAY_SVG;

      const isNightUI = nightFactor > 0.45;
      document.body.classList.toggle('theme-night', isNightUI);
      if (lastIconNight !== isNightUI) {
        lastIconNight = isNightUI;
        const svg = isNightUI ? MOON_SVG : SUN_SVG;
        iconEl.innerHTML = svg;
        triggerBtn.innerHTML = svg;
      }

      const activePhase = phase.toLowerCase();
      presetBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.preset === activePhase);
      });
    },
  };
}

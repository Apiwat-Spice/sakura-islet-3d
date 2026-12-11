export type PortfolioStageId =
  | 'intro'
  | 'about'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills';

export interface StageMeta {
  id: PortfolioStageId;
  label: string;
  progress: number; // 0..1 position along the scroll sequence
}

export interface AboutData {
  heading: string;
  lines: [string, string, string];
}

export interface ExperienceItem {
  id: string;
  year: string;
  company: string;
  role: string;
  responsibilities: string;
  contributions: string;
}

export interface ProjectItem {
  id: string;
  year: string;
  title: string;
  summary: string;
  problem: string[];
  solution: string[];
}

export interface EducationItem {
  id: string;
  startYear: string;
  endYear: string;
  institution: string;
  faculty: string;
  fieldOfStudy: string;
  degree: string;
}

export type SkillCategoryId = 'programming' | 'graphics3d' | 'frameworks';

export interface SkillCategoryMeta {
  id: SkillCategoryId;
  label: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategoryId;
  color: string;
  firstEncountered: string;
  experienceDuration: string;
  description: string; // ~3-line story shown in full-screen view
  iconSvg: string;
}

export interface PortfolioContent {
  ownerName: string;
  tagline: string;
  stages: StageMeta[];
  about: AboutData;
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skillCategories: SkillCategoryMeta[];
  defaultSkillCategories: SkillCategoryId[];
  skills: SkillItem[];
}

export const PORTFOLIO_DATA: PortfolioContent = {
  ownerName: 'Apiwat Spice',
  tagline: 'Creative Technologist & Interactive 3D Web Developer',

  stages: [
    { id: 'intro', label: 'Overview', progress: 0.0 },
    { id: 'about', label: 'About Me', progress: 0.2 },
    { id: 'experience', label: 'Experience', progress: 0.4 },
    { id: 'projects', label: 'Projects', progress: 0.6 },
    { id: 'education', label: 'Education', progress: 0.8 },
    { id: 'skills', label: 'Skills', progress: 1.0 },
  ],

  about: {
    heading: 'About Me',
    lines: [
      'Creative web engineer crafting calm, interactive 3D worlds and tactile user interfaces.',
      'I blend real-time WebGL graphics, clean TypeScript architecture, and thoughtful motion design.',
      'Currently focused on turning everyday websites into memorable spatial storytelling experiences.',
    ],
  },

  experiences: [
    {
      id: 'exp-1',
      year: '2025 – Present',
      company: 'Kaze Interactive Studio',
      role: 'Frontend & Creative 3D Engineer',
      responsibilities:
        'Architect interactive Three.js product showcases, responsive UI systems, and real-time shader pipelines.',
      contributions:
        'Cut initial 3D asset load times by 48% and shipped a reusable scroll-choreography engine across 6 client launches.',
    },
    {
      id: 'exp-2',
      year: '2023 – 2025',
      company: 'Lumina Digital Lab',
      role: 'Full-Stack Web Developer',
      responsibilities:
        'Built TypeScript web applications, REST/GraphQL APIs, and design-system component libraries.',
      contributions:
        'Led accessibility and mobile-responsiveness upgrades that lifted core Lighthouse performance scores above 95.',
    },
    {
      id: 'exp-3',
      year: '2022 – 2023',
      company: 'Horizon Creative Tech',
      role: 'Junior UI / Motion Developer',
      responsibilities:
        'Translated Figma prototypes into responsive web layouts with fluid micro-interactions and SVG iconography.',
      contributions:
        'Created an internal animation token library adopted by 12 engineers to standardize transitions across products.',
    },
  ],

  projects: [
    {
      id: 'proj-1',
      year: '2026',
      title: 'Sakura Islet 3D Portfolio',
      summary:
        'An atmospheric WebGL portfolio pairing serene Japanese bonsai aesthetics with responsive spatial storytelling.',
      problem: [
        'Traditional flat portfolios struggle to hold visitor attention or prove real-time 3D craft.',
        'Heavy 3D web demos often stall on mobile devices or interfere with standard scrolling.',
      ],
      solution: [
        'Built a real-time Three.js island with four seasons, dynamic day/night lighting, and mirror water reflections.',
        'Choreographed a dedicated 6-stage scroll camera paired with draggable, resizable glass UI cards.',
      ],
    },
    {
      id: 'proj-2',
      year: '2025',
      title: 'AeroRoom Spatial Configurator',
      summary:
        'Interactive 3D product showcase deployed to edge CDN that boosted customer page engagement by 3.2×.',
      problem: [
        'Online buyers could not judge lighting, material finishes, or room scale from static photos.',
        'Legacy 3D viewers required bulky downloads and broke touch navigation on phones.',
      ],
      solution: [
        'Created a lightweight PBR configurator with instant finish swaps and physically-based soft shadows.',
        'Optimized glTF meshes and added smooth damped touch orbiting for 60 FPS mobile browsing.',
      ],
    },
    {
      id: 'proj-3',
      year: '2024',
      title: 'PulseFlow Analytics Canvas',
      summary:
        'High-frequency telemetry visualization built with TypeScript and hardware-accelerated canvas rendering.',
      problem: [
        'Operations teams had to jump across five disconnected dashboards to spot live bottlenecks.',
        'Dense log tables hid cascading latency spikes during peak traffic incidents.',
      ],
      solution: [
        'Unified live service metrics into a single zoomable node-graph canvas with instant filtering.',
        'Added real-time alert trails over WebSockets so engineers isolate root causes in seconds.',
      ],
    },
  ],

  education: [
    {
      id: 'edu-1',
      startYear: '2020',
      endYear: '2024',
      institution: 'King Mongkut’s University of Technology',
      faculty: 'Faculty of Information Technology',
      fieldOfStudy: 'Computer Science & Interactive Media',
      degree: 'Bachelor of Science (B.Sc.), First-Class Honors',
    },
    {
      id: 'edu-2',
      startYear: '2024',
      endYear: '2025',
      institution: 'Creative WebGL Fellowship',
      faculty: 'School of Realtime Graphics',
      fieldOfStudy: 'GLSL Shaders & Spatial Web Experiences',
      degree: 'Advanced Certification in Real-Time 3D Web',
    },
  ],

  skillCategories: [
    { id: 'programming', label: 'Programming Languages' },
    { id: 'graphics3d', label: '3D & Graphics' },
    { id: 'frameworks', label: 'Frameworks & Tools' },
  ],

  defaultSkillCategories: ['programming'],

  skills: [
    {
      id: 'ts',
      name: 'TypeScript',
      category: 'programming',
      color: '#3178C6',
      firstEncountered: 'First encountered in 2021 during university web engineering coursework.',
      experienceDuration: '5+ years of daily production use',
      description:
        'I first discovered TypeScript in 2021 while scaling a student web platform and have used it daily for over 5 years. Strict typing lets me refactor complex 3D scenes, UI state machines, and API contracts with confidence. It remains the foundation of every frontend and tooling codebase I build.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="3" width="26" height="26" rx="6" fill="#3178C6"/><path d="M9 14.5h8.2M13.1 14.5V24M24.2 16.4c-.6-.9-1.7-1.4-3-1.4-1.7 0-2.8.9-2.8 2.1 0 1.3.9 1.9 2.7 2.4 1.9.5 3.1 1.1 3.1 2.7 0 1.6-1.4 2.7-3.4 2.7-1.7 0-3-.7-3.8-1.9" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: 'js',
      name: 'JavaScript',
      category: 'programming',
      color: '#EAB308',
      firstEncountered: 'First learned in 2020 when building my very first interactive web pages.',
      experienceDuration: '6+ years across browser & server',
      description:
        'JavaScript was the first web language I picked up in 2020 and I have written it continuously for over 6 years. Deep familiarity with the event loop, Web APIs, and DOM ergonomics lets me craft responsive animations without bloated dependencies. Even in TypeScript projects, clean JS runtime habits keep frame times fast.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="3" width="26" height="26" rx="6" fill="#FACC15"/><path d="M13.5 13.5v8.2c0 1.7-1 2.6-2.5 2.6-1.1 0-1.9-.5-2.4-1.3M23.5 15.8c-.5-.8-1.4-1.3-2.5-1.3-1.5 0-2.4.8-2.4 1.9 0 1.2.8 1.7 2.4 2.2 1.7.5 2.8 1.1 2.8 2.6 0 1.6-1.3 2.7-3.2 2.7-1.6 0-2.8-.7-3.5-1.8" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    {
      id: 'python',
      name: 'Python',
      category: 'programming',
      color: '#3B82F6',
      firstEncountered: 'First used in 2020 during introductory computer science classes.',
      experienceDuration: '6 years for scripting, data & automation',
      description:
        'I first wrote Python in 2020 for algorithms and automation tasks and have relied on it for 6 years across asset pipelines and backend prototypes. Its clear syntax makes it ideal for batch-processing textures, building quick APIs, and prototyping AI tools. Whenever I need rapid iteration, Python is my go-to scripting language.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 5c-4.2 0-4.5 1.8-4.5 3.8v2.5h5v1H9.8C7.4 12.3 5.5 14 5.5 17.2s1.7 4.7 4.1 4.7H11v-2.6c0-2 1.6-3.7 3.7-3.7h4.6c1.8 0 3.2-1.4 3.2-3.2V8.8C22.5 6.8 20.6 5 16 5Z" fill="#3B82F6"/><path d="M16 27c4.2 0 4.5-1.8 4.5-3.8v-2.5h-5v-1h6.7c2.4 0 4.3-1.7 4.3-4.9s-1.7-4.7-4.1-4.7H21v2.6c0 2-1.6 3.7-3.7 3.7h-4.6c-1.8 0-3.2 1.4-3.2 3.2v3.6C9.5 25.2 11.4 27 16 27Z" fill="#FBBF24"/><circle cx="13.6" cy="8.4" r="1.1" fill="#fff"/><circle cx="18.4" cy="23.6" r="1.1" fill="#fff"/></svg>`,
    },
    {
      id: 'glsl',
      name: 'GLSL Shaders',
      category: 'programming',
      color: '#F59E0B',
      firstEncountered: 'First learned in 2023 while building custom procedural water and sky effects.',
      experienceDuration: '3+ years writing vertex & fragment shaders',
      description:
        'I first wrote custom GLSL shaders in 2023 to animate foliage wind sway and atmospheric gradients, accumulating over 3 years of hands-on GPU shader experience. Working directly in GLSL lets me craft subtle subsurface petal glow, twinkling starfields, and snow accumulation without heavy textures. Shaders turn static geometry into living environments.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11" stroke="#F59E0B" stroke-width="2.3"/><path d="M9 19c2.5-5 4.5-7 7-3s4.5 2 7-3" stroke="#F59E0B" stroke-width="2.3" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#F59E0B"/></svg>`,
    },
    {
      id: 'threejs',
      name: 'Three.js & WebGL',
      category: 'graphics3d',
      color: '#E67DA1',
      firstEncountered: 'First explored in 2022 while experimenting with generative browser art.',
      experienceDuration: '4 years of real-time 3D development',
      description:
        'I first picked up Three.js in 2022 after seeing interactive WebGL art online and have spent 4 years mastering lighting, reflections, and instanced rendering. I love pairing lightweight CC0 assets with custom shaders to achieve atmospheric scenes that still load fast on mobile devices. Every scroll path and shadow map is tuned for 60 FPS smoothness.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 4L28 25H4L16 4Z" stroke="#E67DA1" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 12L22 23H10L16 12Z" fill="#E67DA1" fill-opacity="0.28" stroke="#E67DA1" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    },
    {
      id: 'blender',
      name: 'Blender & glTF',
      category: 'graphics3d',
      color: '#F97316',
      firstEncountered: 'First tried in 2022 to prepare lightweight 3D meshes for the web.',
      experienceDuration: '4 years of 3D asset optimization',
      description:
        'I first opened Blender in 2022 to inspect and optimize glTF models for Three.js, and have spent 4 years refining web-ready 3D asset workflows. Understanding topology, PBR texture baking, UV seams, and origin alignment helps me integrate external CC0 and Sketchfab models seamlessly. Every mesh is kept lean so scenes stay snappy online.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="17.5" cy="18" r="7.5" stroke="#F97316" stroke-width="2.3"/><circle cx="17.5" cy="18" r="3" fill="#3B82F6"/><path d="M5 14h8M8 9.5l5.5 4.5M8.5 23l3.5-2.5" stroke="#F97316" stroke-width="2.3" stroke-linecap="round"/></svg>`,
    },
    {
      id: 'react',
      name: 'React & Modern UI',
      category: 'frameworks',
      color: '#06B6D4',
      firstEncountered: 'First used in 2021 for building responsive single-page applications.',
      experienceDuration: '5 years of frontend architecture',
      description:
        'I started working with React and component-driven UI design in 2021 and have built production interfaces with it for 5 years. I focus on clean state isolation, crisp typography, glassmorphic aesthetics, and responsive layouts that adapt gracefully from wide desktop monitors down to phones. Smooth interaction ergonomics always come first.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="2.6" fill="#06B6D4"/><ellipse cx="16" cy="16" rx="12" ry="4.8" stroke="#06B6D4" stroke-width="2"/><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(60 16 16)" stroke="#06B6D4" stroke-width="2"/><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(120 16 16)" stroke="#06B6D4" stroke-width="2"/></svg>`,
    },
    {
      id: 'node',
      name: 'Node.js & Vite',
      category: 'frameworks',
      color: '#10B981',
      firstEncountered: 'First encountered in 2020 when building automated web build pipelines.',
      experienceDuration: '6 years of JavaScript tooling & APIs',
      description:
        'I first began using Node.js in 2020 to build lightweight backend APIs and CLI scripts, giving me 6 years of full-stack JavaScript experience. Pairing Node tooling with Vite enables near-instant local hot reloads and compact, optimized production bundles. I rely on it daily for asset automation, APIs, and CI workflows.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 3.5L27 9.8v12.4L16 28.5 5 22.2V9.8L16 3.5Z" stroke="#10B981" stroke-width="2.3" stroke-linejoin="round"/><path d="M12.5 20V12l7 8v-8" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
  ],
};

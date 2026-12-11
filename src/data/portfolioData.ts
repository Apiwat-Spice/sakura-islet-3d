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

export interface ContactLink {
  id: 'github' | 'email' | 'linkedin';
  label: string;
  href: string;
  iconSvg: string;
}

export interface AboutData {
  heading: string;
  bio: string;
  contacts: ContactLink[];
}

export interface ExperienceItem {
  id: string;
  year: string;
  company: string;
  location: string;
  role: string;
  responsibilities: string;
  contributions: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  year: string;
  title: string;
  summary: string;
  problem: string[];
  solution: string[];
  links: ProjectLink[];
}

export interface EducationItem {
  id: string;
  logo: string;
  logoAlt: string;
  startYear: string;
  endYear: string;
  institution: string;
  faculty?: string;
  fieldOfStudy: string;
  degree: string;
  gpax: string;
  expectedGraduation?: string;
}

export type SkillCategoryId =
  | 'programming'
  | 'frontend'
  | 'backend'
  | 'database'
  | 'mobile'
  | 'tools'
  | 'languages';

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

function makeBadgeIcon(bg: string, text: string, fg = '#ffffff', fontSize = 11): string {
  return `<svg viewBox="0 0 32 32" fill="none"><rect x="2" y="2" width="28" height="28" rx="8" fill="${bg}"/><text x="16" y="19.8" text-anchor="middle" fill="${fg}" font-family="Inter,system-ui,sans-serif" font-size="${fontSize}" font-weight="800">${text}</text></svg>`;
}

export const PORTFOLIO_DATA: PortfolioContent = {
  ownerName: 'Apiwat Khunbumrung',
  tagline: 'Computer Science Student · Software Developer',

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
    bio: 'I am a fourth-year Computer Science student at Kasetsart University with a strong interest in software development. I have hands-on experience building various projects, including a WebNovel platform for online reading, a web-based event ticket booking system, and "StudySync"—a mobile application designed for intelligent study scheduling.',
    contacts: [
      {
        id: 'github',
        label: 'github.com/Apiwat-Spice',
        href: 'https://github.com/Apiwat-Spice',
        iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.11.79-.25.79-.56v-2.17c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.98 10.98 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>`,
      },
      {
        id: 'email',
        label: 'xkhunbumrung@gmail.com',
        href: 'mailto:xkhunbumrung@gmail.com',
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
      },
      {
        id: 'linkedin',
        label: 'linkedin.com/apiwat-khunbumrung',
        href: 'https://www.linkedin.com/in/apiwat-khunbumrung',
        iconSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.48 2.48 0 1 0 0 4.96 2.48 2.48 0 0 0 0-4.96ZM3 9h4v12H3V9Zm7 0h3.8v1.64h.05c.53-1 1.82-2.06 3.75-2.06 4.01 0 4.75 2.64 4.75 6.08V21h-4v-5.6c0-1.34-.03-3.06-1.87-3.06-1.87 0-2.16 1.46-2.16 2.96V21h-4V9Z"/></svg>`,
      },
    ],
  },

  experiences: [
    {
      id: 'exp-nt',
      year: '23 Nov 2026 – 27 March 2027 (4 months)',
      company: 'National Telecom',
      location: 'Bangkok, Thailand',
      role: 'Research Assistant Intern',
      responsibilities:
        'Focused on satellite imagery streaming — researching, building, and testing reliable pipelines for real-time satellite imagery delivery.',
      contributions:
        'Developing efficient streaming workflows to handle high-resolution satellite imagery smoothly for remote viewing and geospatial analysis.',
    },
  ],

  projects: [
    {
      id: 'proj-pethealth',
      year: '2026',
      title: 'PetHealthRecord Ecosystem',
      summary:
        'Three-platform veterinary & pet health system connecting pet owners (React Native / Expo), clinics (Express & EJS), and public QR emergency profiles on Supabase.',
      problem: [
        'Pet medical histories, clinic appointments, and emergency health records are fragmented across paper booklets and disconnected clinic systems.',
        'Sharing pet health profiles with caregivers or new clinics lacked owner-controlled privacy filters and easy export options.',
      ],
      solution: [
        'Built a unified Express + Supabase backend serving a React Native owner app, a clinic management web portal (appointments, IPD, stock, staff, PDF receipts), and a public QR guest site.',
        'Added owner-controlled privacy filters and one-click PDF/Excel medical history exports for rapid veterinary handoffs.',
      ],
      links: [
        { label: 'Mobile App', url: 'https://github.com/Apiwat-Spice/Pets-Health-Record-MobileApp' },
        { label: 'Clinic Web', url: 'https://github.com/Apiwat-Spice/Pet-Health-Record-ClinicWebSite' },
        { label: 'QR Guest Web', url: 'https://github.com/Apiwat-Spice/Pet-Health-Record-QrGuestWebsite' },
      ],
    },
    {
      id: 'proj-qrcode-book',
      year: '2026',
      title: 'QrCode Book Physical Ecosystem',
      summary:
        'Physical-to-digital book platform built with React Native (Expo), Node.js, Express, and MongoDB linking printed books to verified in-app digital editions.',
      problem: [
        'Buyers of physical books lacked a simple, verified way to unlock digital copies on their phones.',
        'Publishers and librarians needed a portal to manage digital editions and generate unique printable QR/barcodes securely.',
      ],
      solution: [
        'Developed an Admin & Publisher Web Portal to upload digital books, issue unique QR/barcodes for print, and manage reader access.',
        'Built a companion Expo Reader Mobile App with Email OTP verification and QR/code scanning to unlock and read books in-app.',
      ],
      links: [
        { label: 'Publisher Web', url: 'https://github.com/Apiwat-Spice/QrCode-Book-Physical-Website' },
        { label: 'Reader Mobile', url: 'https://github.com/Apiwat-Spice/QrCode-Book-Physical-MobileApp' },
      ],
    },
    {
      id: 'proj-studysync',
      year: '2026',
      title: 'StudySync Mobile App',
      summary:
        'Intelligent study scheduling mobile app built with React Native (Expo), Firebase Authentication, and offline AsyncStorage for students.',
      problem: [
        'Students struggle to keep class schedules, exam timetables, and daily study tasks organized in one place.',
        'Cloud-only planners fail when students need quick schedule access in classrooms without stable internet.',
      ],
      solution: [
        'Combined class schedules, exam timetables, study tasks, QR scanning, and an upcoming-events dashboard in a single Expo app.',
        'Paired Firebase Authentication with offline local storage via AsyncStorage for uninterrupted daily access.',
      ],
      links: [
        { label: 'GitHub Repo', url: 'https://github.com/Apiwat-Spice/StudySync-MobileApp' },
      ],
    },
    {
      id: 'proj-event-ticket',
      year: '2025',
      title: 'Event Ticket Booking Website',
      summary:
        'Full-stack web-based event ticketing platform built with Node.js, Express, EJS, MongoDB, and Cloudinary.',
      problem: [
        'Event organizers needed an all-in-one web system to publish events, sell tickets, and verify entry cleanly without manual lists.',
        'Managing event banners, ticket purchases, and fraud-proof check-ins across separate tools caused operational delays.',
      ],
      solution: [
        'Built organizer dashboards, Cloudinary media hosting, and an in-app coin ticket purchasing system backed by MongoDB.',
        'Added QR code ticket generation and verification so staff can validate attendees swiftly at the gate.',
      ],
      links: [
        { label: 'GitHub Repo', url: 'https://github.com/Apiwat-Spice/Event-ticket-Website' },
      ],
    },
    {
      id: 'proj-webnovel',
      year: '2025',
      title: 'WebNovel Online Reading Platform',
      summary:
        'Full-stack online novel platform built with Node.js, Express, EJS, MySQL, JWT, and Bootstrap 5 for readers and writers.',
      problem: [
        'Independent writers and online readers needed a smooth web platform supporting chapter publishing, monetization, and instant help.',
        'Handling secure accounts, paid chapters, and premium memberships required clean relational data design.',
      ],
      solution: [
        'Engineered reader and writer workflows on Express + MySQL with JWT authentication and a responsive Bootstrap 5 UI.',
        'Integrated a coin wallet, premium subscription tiers, and a built-in Q&A chatbot for reader assistance.',
      ],
      links: [
        { label: 'GitHub Repo', url: 'https://github.com/Apiwat-Spice/Book-Novel-Website' },
      ],
    },
    {
      id: 'proj-pos',
      year: '2025',
      title: 'POS Cashier Desktop App',
      summary:
        'Java Swing point-of-sale desktop application featuring real-time webcam barcode/QR scanning (ZXing + Webcam Capture) and automated billing.',
      problem: [
        'Small retail shops often lack dedicated hardware barcode scanners and face errors from manual item lookup and change calculation.',
        'Store staff needed an offline-ready desktop tool to manage inventory and print accurate receipts quickly.',
      ],
      solution: [
        'Integrated live webcam barcode and QR code recognition via ZXing + Webcam Capture directly into a Java Swing POS interface.',
        'Implemented full product catalog CRUD along with automated subtotal, change calculation, and receipt generation.',
      ],
      links: [
        { label: 'GitHub Repo', url: 'https://github.com/Apiwat-Spice/POScashier-DesktopApp' },
      ],
    },
    {
      id: 'proj-sakura3d',
      year: '2026',
      title: 'Sakura Islet 3D Portfolio',
      summary:
        'Interactive 3D bonsai islet portfolio built with Three.js, TypeScript, and Vite featuring four seasons, day/night skies, and 6-stage scroll choreography.',
      problem: [
        'Traditional static portfolios rarely showcase interactive graphics, lighting, and custom motion engineering firsthand.',
        'Heavy 3D web experiences can feel sluggish or conflict with normal page scrolling and responsive reading.',
      ],
      solution: [
        'Combined free CC0/Sketchfab 3D assets with custom GLSL shaders for dynamic skies, snowfall, frozen ice reflections, and clickable lantern lighting.',
        'Designed a dedicated 6-stage scroll camera tour paired with draggable, resizable glass UI cards and a Free Camera mode.',
      ],
      links: [
        { label: 'GitHub Repo', url: 'https://github.com/Apiwat-Spice/sakura-islet-3d' },
        {
          label: 'Chat Summary (.md)',
          url: 'https://github.com/Apiwat-Spice/sakura-islet-3d/blob/main/HANDOFF_SUMMARY.md',
        },
      ],
    },
  ],

  education: [
    {
      id: 'edu-ku',
      logo: './assets/images/ku-cs-kps.png',
      logoAlt: 'Kasetsart University Computer Science Kamphaeng Saen Logo',
      startYear: '2023',
      endYear: '2027',
      institution: 'Kasetsart University, Kamphaeng Saen Campus',
      faculty: 'Faculty of Liberal Arts and Science',
      fieldOfStudy: 'Computer Science',
      degree: 'B.S. in Computer Science',
      gpax: '3.29',
      expectedGraduation: 'March 2027',
    },
    {
      id: 'edu-srw',
      logo: './assets/images/sirindhorn-school.png',
      logoAlt: 'Sirindhorn Ratchawittayalai School Logo',
      startYear: '2020',
      endYear: '2022',
      institution: 'Sirindhorn Ratchawittayalai School',
      fieldOfStudy: 'Mathematics-English Program',
      degree: 'High School Diploma (Mathematics-English Program)',
      gpax: '3.64',
    },
  ],

  skillCategories: [
    { id: 'programming', label: 'Programming' },
    { id: 'frontend', label: 'Frontend' },
    { id: 'backend', label: 'Backend & DevOps' },
    { id: 'database', label: 'Database & Cloud' },
    { id: 'mobile', label: 'Mobile' },
    { id: 'tools', label: 'Tools' },
    { id: 'languages', label: 'Languages' },
  ],

  // Default to All Categories selected
  defaultSkillCategories: [
    'programming',
    'frontend',
    'backend',
    'database',
    'mobile',
    'tools',
    'languages',
  ],

  skills: [
    // --- Programming ---
    {
      id: 'java',
      name: 'Java',
      category: 'programming',
      color: '#EA580C',
      firstEncountered: 'First learned in 2023 during core Computer Science OOP coursework.',
      experienceDuration: '3+ years (OOP & Desktop Apps)',
      description:
        'I first learned Java in 2023 through object-oriented programming coursework at Kasetsart University and have used it for over 3 years. I applied it to build the POS Cashier desktop application with Java Swing and real-time ZXing webcam barcode scanning. Java gave me a solid foundation in structured architecture and strong typing.',
      iconSvg: makeBadgeIcon('#EA580C', 'Java', '#FFFFFF', 9.5),
    },
    {
      id: 'javascript',
      name: 'JavaScript',
      category: 'programming',
      color: '#EAB308',
      firstEncountered: 'First learned in 2023 while building interactive web apps.',
      experienceDuration: '3+ years (Full-Stack & Mobile)',
      description:
        'I started working with JavaScript in 2023 and use it daily across web frontends, Express backends, and React Native mobile apps. It powers most of my end-to-end projects—from StudySync and PetHealthRecord to WebNovel and Event Ticket platforms. Deep familiarity with async workflows and DOM/Web APIs keeps my apps responsive.',
      iconSvg: makeBadgeIcon('#FACC15', 'JS', '#1E293B', 12),
    },
    {
      id: 'python',
      name: 'Python',
      category: 'programming',
      color: '#2563EB',
      firstEncountered: 'First encountered in 2023 in CS fundamentals & data processing.',
      experienceDuration: '3+ years (Scripting & Research)',
      description:
        'I first used Python in 2023 during introductory Computer Science courses and continue using it for scripting, data workflows, and satellite imagery research tasks. Its concise syntax makes prototyping algorithms, automating data pipelines, and testing streaming tools fast and clean. It is my go-to language for quick experiments and research utilities.',
      iconSvg: makeBadgeIcon('#2563EB', 'Py', '#FFFFFF', 12),
    },
    {
      id: 'typescript',
      name: 'TypeScript',
      category: 'programming',
      color: '#3178C6',
      firstEncountered: 'First adopted in 2025 for maintainable frontend & 3D web builds.',
      experienceDuration: '1+ year (Typed Web & Three.js)',
      description:
        'I adopted TypeScript to add strict type safety to larger JavaScript applications, including this interactive Three.js 3D portfolio. Clear interfaces make refactoring UI components, scene modules, and data models predictable and bug-free. It pairs seamlessly with Vite and modern React workflows.',
      iconSvg: makeBadgeIcon('#3178C6', 'TS', '#FFFFFF', 12),
    },

    // --- Frontend ---
    {
      id: 'html',
      name: 'HTML',
      category: 'frontend',
      color: '#E34F26',
      firstEncountered: 'First learned in 2023 as the foundation of web development.',
      experienceDuration: '3+ years (Semantic Markup)',
      description:
        'HTML was my entry point into web development in 2023 and underpins every web project I ship. I focus on clean semantic structure, accessible interactive controls, and template composition with EJS and React. Well-structured markup keeps styling and scripting simple.',
      iconSvg: makeBadgeIcon('#E34F26', 'HTML', '#FFFFFF', 8.5),
    },
    {
      id: 'css',
      name: 'CSS',
      category: 'frontend',
      color: '#264DE4',
      firstEncountered: 'First learned alongside HTML in 2023.',
      experienceDuration: '3+ years (Responsive Layouts & UI)',
      description:
        'I have styled web applications with CSS since 2023, crafting responsive grids, frosted-glass overlays, and smooth transitions across desktop and mobile viewports. I enjoy tuning typography, spacing, and dark/light theme adaptations by hand. Modern Flexbox and Grid let me build adaptable interfaces cleanly.',
      iconSvg: makeBadgeIcon('#264DE4', 'CSS', '#FFFFFF', 9.5),
    },
    {
      id: 'bootstrap',
      name: 'Bootstrap',
      category: 'frontend',
      color: '#7952B3',
      firstEncountered: 'First used in 2024 for rapid responsive full-stack web portals.',
      experienceDuration: '2+ years (Rapid UI Systems)',
      description:
        'I started using Bootstrap in 2024 while building full-stack EJS web portals such as the WebNovel platform and clinic dashboards. Its responsive grid and ready-made form/modal utilities accelerate shipping clean, consistent interfaces under tight project timelines. I customize its components to fit each project’s visual identity.',
      iconSvg: makeBadgeIcon('#7952B3', 'B', '#FFFFFF', 14),
    },
    {
      id: 'react',
      name: 'React',
      category: 'frontend',
      color: '#06B6D4',
      firstEncountered: 'First used in 2024 for component-driven web & mobile UIs.',
      experienceDuration: '2+ years (Web & React Native)',
      description:
        'I picked up React in 2024 and use its component and hook architecture across both web projects and React Native mobile apps. Breaking complex screens into reusable, state-driven components makes features like study dashboards and pet health profiles easy to maintain. It bridges my web and mobile engineering smoothly.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="2.6" fill="#06B6D4"/><ellipse cx="16" cy="16" rx="12" ry="4.8" stroke="#06B6D4" stroke-width="2"/><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(60 16 16)" stroke="#06B6D4" stroke-width="2"/><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(120 16 16)" stroke="#06B6D4" stroke-width="2"/></svg>`,
    },
    {
      id: 'threejs',
      name: 'Three.js',
      category: 'frontend',
      color: '#E67DA1',
      firstEncountered: 'First explored in 2026 while crafting interactive 3D web experiences.',
      experienceDuration: 'Interactive 3D WebGL & Shaders',
      description:
        'I explored Three.js to bring interactive 3D storytelling directly into the browser, powering this Sakura Islet portfolio. Working with PBR materials, real-time lighting, mirror water reflections, and camera splines lets me blend creative visuals with responsive web UI. It expands what a frontend portfolio can communicate.',
      iconSvg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 4L28 25H4L16 4Z" stroke="#E67DA1" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 12L22 23H10L16 12Z" fill="#E67DA1" fill-opacity="0.28" stroke="#E67DA1" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    },

    // --- Backend & DevOps ---
    {
      id: 'nodejs',
      name: 'Node.js',
      category: 'backend',
      color: '#16A34A',
      firstEncountered: 'First used in 2024 for server-side JavaScript backends.',
      experienceDuration: '2+ years (Full-Stack Servers)',
      description:
        'I began building backend servers with Node.js in 2024 and have used it as the runtime behind my WebNovel, Event Ticketing, PetHealthRecord, and QrCode Book ecosystems. Sharing JavaScript across frontend and backend speeds up full-stack delivery and debugging. It handles authentication, file uploads, and database integration cleanly.',
      iconSvg: makeBadgeIcon('#16A34A', 'Node', '#FFFFFF', 8.5),
    },
    {
      id: 'express',
      name: 'Express.js',
      category: 'backend',
      color: '#334155',
      firstEncountered: 'First used in 2024 alongside Node.js for web routes & APIs.',
      experienceDuration: '2+ years (MVC & API Backends)',
      description:
        'Express.js has been my primary backend framework since 2024 across five major full-stack repositories. I use it to structure MVC routes, JWT authentication middleware, EJS server-rendered portals, and JSON REST APIs for mobile clients. Its simplicity gives full control over request pipelines.',
      iconSvg: makeBadgeIcon('#334155', 'Ex', '#FFFFFF', 12),
    },
    {
      id: 'restapi',
      name: 'REST API',
      category: 'backend',
      color: '#0EA5E9',
      firstEncountered: 'First designed in 2024 to connect web portals and mobile apps.',
      experienceDuration: '2+ years (API Design & Integration)',
      description:
        'I have designed and integrated RESTful APIs since 2024 to link React Native mobile apps with Express backends and third-party cloud services. Focusing on clear endpoints, proper HTTP status codes, and JWT/OTP auth keeps multi-platform systems reliable. Every multi-app ecosystem I build communicates cleanly through REST.',
      iconSvg: makeBadgeIcon('#0EA5E9', 'API', '#FFFFFF', 10),
    },
    {
      id: 'git',
      name: 'Git',
      category: 'backend',
      color: '#F05032',
      firstEncountered: 'First learned in 2023 for university team software projects.',
      experienceDuration: '3+ years (Version Control)',
      description:
        'I have used Git daily since 2023 to manage feature branches, resolve merges, and maintain clean commit histories across solo and team courses. Version control keeps multi-repository projects organized and makes experimenting with new ideas risk-free. It is an essential part of my daily development loop.',
      iconSvg: makeBadgeIcon('#F05032', 'Git', '#FFFFFF', 10),
    },
    {
      id: 'github',
      name: 'GitHub',
      category: 'backend',
      color: '#181717',
      firstEncountered: 'First used in 2023 for collaborative repositories and deployments.',
      experienceDuration: '3+ years (Collaboration & Pages CI)',
      description:
        'I use GitHub to host all my software projects, collaborate on startup and university team repositories, and automate static deployments with GitHub Actions & Pages. Managing pull requests, documentation READMEs, and CI workflows keeps every project shareable and production-ready.',
      iconSvg: makeBadgeIcon('#181717', 'GH', '#FFFFFF', 11),
    },

    // --- Database & Cloud ---
    {
      id: 'mysql',
      name: 'MySQL',
      category: 'database',
      color: '#00758F',
      firstEncountered: 'First learned in 2024 during Database Systems coursework.',
      experienceDuration: '2+ years (Relational Modeling)',
      description:
        'I first learned MySQL in 2024 and used it to power the Book-Novel-Website platform, modeling users, novels, chapters, coin transactions, and subscriptions. Designing normalized schemas and writing efficient SQL queries ensures data consistency across complex relational features.',
      iconSvg: makeBadgeIcon('#00758F', 'SQL', '#FFFFFF', 10),
    },
    {
      id: 'mongodb',
      name: 'MongoDB',
      category: 'database',
      color: '#10B981',
      firstEncountered: 'First used in 2025 for flexible full-stack Node.js web apps.',
      experienceDuration: '1+ year (Document Databases)',
      description:
        'I adopted MongoDB in 2025 to back my Event-ticket-Website and the two-platform QrCode Book Physical ecosystem. Its flexible document schema fits fast-moving startup prototypes, QR code inventories, and event records seamlessly alongside Node.js and Express.',
      iconSvg: makeBadgeIcon('#10B981', 'MDB', '#FFFFFF', 9),
    },
    {
      id: 'firebase',
      name: 'Firebase',
      category: 'database',
      color: '#F59E0B',
      firstEncountered: 'First used in 2025–2026 for mobile authentication & cloud services.',
      experienceDuration: '1+ year (Auth & Mobile Cloud)',
      description:
        'I integrated Firebase Authentication in the StudySync mobile app to handle secure student sign-up, login, and profile sessions cleanly. Firebase lets mobile apps ship reliable authentication and cloud sync without heavy boilerplate server maintenance.',
      iconSvg: makeBadgeIcon('#F59E0B', 'FB', '#FFFFFF', 11),
    },
    {
      id: 'supabase',
      name: 'Supabase',
      category: 'database',
      color: '#059669',
      firstEncountered: 'First used in 2026 across the PetHealthRecord ecosystem.',
      experienceDuration: 'Postgres Cloud & Storage',
      description:
        'I used Supabase as the shared cloud Postgres database and backend layer powering all three PetHealthRecord platforms (Mobile App, Clinic Website, and QR Guest Website). It combines the reliability of SQL with fast developer APIs, making multi-client data synchronization straightforward.',
      iconSvg: makeBadgeIcon('#059669', 'SB', '#FFFFFF', 11),
    },
    {
      id: 'cloudinary',
      name: 'Cloudinary',
      category: 'database',
      color: '#3448C5',
      firstEncountered: 'First integrated in 2025 for Event-ticket-Website media hosting.',
      experienceDuration: '1+ year (Cloud Media CDN)',
      description:
        'I integrated Cloudinary in 2025 to handle image uploads, optimization, and reliable CDN delivery for event posters and user media in Event-ticket-Website. Offloading media storage and resizing to Cloudinary keeps backend servers lean and web pages loading fast.',
      iconSvg: makeBadgeIcon('#3448C5', 'Cld', '#FFFFFF', 10),
    },

    // --- Mobile ---
    {
      id: 'react-native',
      name: 'React Native',
      category: 'mobile',
      color: '#0284C7',
      firstEncountered: 'First learned in 2026 in Mobile Application Design & Development.',
      experienceDuration: 'Cross-Platform Mobile Apps',
      description:
        'I learned React Native in 2026 and built three full mobile apps with it: StudySync, Pets-Health-Record-MobileApp, and the QrCode Book Reader app. Building native iOS/Android experiences using React skills lets me deliver QR scanning, offline storage, and smooth navigation rapidly.',
      iconSvg: makeBadgeIcon('#0284C7', 'RN', '#FFFFFF', 11.5),
    },
    {
      id: 'expo',
      name: 'Expo',
      category: 'mobile',
      color: '#1E293B',
      firstEncountered: 'First used in 2026 alongside React Native projects.',
      experienceDuration: 'Rapid Mobile Tooling & Camera/QR',
      description:
        'I use Expo across all my React Native apps for fast device testing, camera/QR scanner integration, and streamlined builds. Expo removes native configuration friction so I can focus on app architecture, offline AsyncStorage persistence, and polished mobile UX.',
      iconSvg: makeBadgeIcon('#1E293B', 'Expo', '#FFFFFF', 8.5),
    },

    // --- Tools ---
    {
      id: 'vscode',
      name: 'VS Code',
      category: 'tools',
      color: '#007ACC',
      firstEncountered: 'Daily primary code editor since 2023.',
      experienceDuration: '3+ years daily workflow',
      description:
        'VS Code has been my daily code editor since 2023 across JavaScript, TypeScript, Python, Java, and mobile projects. Custom extensions, integrated Git tools, and terminal workflows keep my coding and debugging loop fast and organized.',
      iconSvg: makeBadgeIcon('#007ACC', 'VS', '#FFFFFF', 11.5),
    },
    {
      id: 'postman',
      name: 'Postman',
      category: 'tools',
      color: '#FF6C37',
      firstEncountered: 'First used in 2024 when building Express REST APIs.',
      experienceDuration: '2+ years (API Testing & Debugging)',
      description:
        'I rely on Postman whenever developing Express backends and mobile API integrations to test endpoints, inspect JWT auth headers, and verify edge-case payloads. Organized request collections make team handoffs and debugging backend routes effortless.',
      iconSvg: makeBadgeIcon('#FF6C37', 'PM', '#FFFFFF', 11),
    },
    {
      id: 'figma',
      name: 'Figma',
      category: 'tools',
      color: '#A855F7',
      firstEncountered: 'First used in 2024 for wireframing web & mobile apps.',
      experienceDuration: '2+ years (UI Wireframing & Design)',
      description:
        'I use Figma to plan user flows, wireframe screens, and align visual layouts before writing frontend or mobile code. Prototyping layouts early helps ensure interfaces like StudySync and PetHealthRecord stay intuitive and visually cohesive.',
      iconSvg: makeBadgeIcon('#A855F7', 'Fig', '#FFFFFF', 10),
    },

    // --- Languages ---
    {
      id: 'thai',
      name: 'Thai (Native)',
      category: 'languages',
      color: '#DC2626',
      firstEncountered: 'Native language.',
      experienceDuration: 'Native fluency',
      description:
        'Thai is my native language, used for everyday communication, academic research, team leadership, and client/stakeholder presentations. I communicate technical requirements clearly across both engineering teams and non-technical users.',
      iconSvg: makeBadgeIcon('#DC2626', 'TH', '#FFFFFF', 11.5),
    },
    {
      id: 'english',
      name: 'English',
      category: 'languages',
      color: '#2563EB',
      firstEncountered: 'Studied through Mathematics-English program & CS degree.',
      experienceDuration: 'Intermediate (Technical & Communication)',
      description:
        'I hold an intermediate proficiency in English, strengthened through the Mathematics-English High School program and Computer Science coursework. I read technical documentation, write clear codebases/READMEs, and collaborate comfortably with international developer resources.',
      iconSvg: makeBadgeIcon('#2563EB', 'EN', '#FFFFFF', 11.5),
    },
  ],
};

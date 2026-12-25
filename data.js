// All Star Citizen French parody data, ships, memes, chat lines, and roadmap generator
window.SC_DATA = {
  ships: [
    {
      id: 'aurora',
      name: 'Aurora MR',
      badge: 'FLIGHT READY',
      badgeGold: false,
      price: 45,
      joke: 'Une brique avec un lit et des ailes décoratives.',
      color: '#38bdf8',
      accent: '#e0f2fe',
      svg: `<svg viewBox="0 0 64 40" width="44" height="28"><rect x="14" y="14" width="36" height="12" rx="3" fill="#38bdf8"/><polygon points="50,14 60,20 50,26" fill="#e0f2fe"/><rect x="8" y="8" width="12" height="5" rx="1" fill="#0284c7"/><rect x="8" y="27" width="12" height="5" rx="1" fill="#0284c7"/><rect x="4" y="16" width="10" height="8" rx="1" fill="#f59e0b"/></svg>`
    },
    {
      id: 'cutlass',
      name: 'Cutlass Black',
      badge: 'META',
      badgeGold: false,
      price: 110,
      joke: 'Zéro toilettes, zéro siège éjectable, 100% style.',
      color: '#94a3b8',
      accent: '#22d3ee',
      svg: `<svg viewBox="0 0 64 40" width="44" height="28"><polygon points="6,12 22,12 26,16 56,16 56,24 26,24 22,28 6,28" fill="#64748b"/><polygon points="28,17 44,17 48,20 44,23 28,23" fill="#22d3ee"/><rect x="4" y="8" width="14" height="6" rx="1" fill="#334155"/><rect x="4" y="26" width="14" height="6" rx="1" fill="#334155"/><rect x="52" y="12" width="10" height="3" fill="#f59e0b"/><rect x="52" y="25" width="10" height="3" fill="#f59e0b"/></svg>`
    },
    {
      id: 'bmm',
      name: 'Banu Merchantman',
      badge: 'JPG 2013',
      badgeGold: true,
      price: 650,
      joke: 'Concept JPG. Flight Ready: Soon™ (promis juré).',
      color: '#f59e0b',
      accent: '#fef08a',
      isJpg: true,
      svg: `<svg viewBox="0 0 64 40" width="44" height="28"><rect x="8" y="6" width="48" height="28" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/><text x="32" y="24" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="monospace" font-weight="bold">.JPG</text></svg>`
    }
  ],

  loadingStatuses: [
    'Compilation des 4 892 shaders (1/4892)…',
    'Placement des PNJ debout sur les chaises…',
    'Simulation quantique de la déformation des draps…',
    'Synchronisation du hamster du serveur EU…',
    'Suppression temporaire de la porte du hangar…',
    'Chargement des textures 8K de ton burrito…',
    'Report de Pyro au trimestre suivant…',
    'Activation de la physique tueuse des rampes…',
    'Envoi d\'un email « Limited Hull Wave » à ton portefeuille…'
  ],

  loadingTips: [
    'Mets le jeu sur un SSD NVMe. Et achète 64 Go de RAM. Et prie.',
    'Si un ascenseur ouvre sur le vide spatial, c\'est de l\'immersion.',
    'Touche universelle pour corriger 90% des bugs : Retour Arrière (suicide).',
    'Le Server Meshing Tier 0 va tout régler. On dit ça depuis 2018.',
    'N\'oublie jamais : c\'est une alpha, tu n\'as pas le droit de critiquer. o7',
    'Conseil pro : achète 7 CCU Warbond pour économiser 35$ sur un vaisseau à 600$.',
    'Si ton vaisseau explose au décollage, vide ton dossier shaders. (Ça marche jamais.)',
    'Le Sandworm de 2016 est juste un peu timide.'
  ],

  chatLines: [
    { type: 'wk', nick: 'WhiteKnight_99', msg: "C'est une ALPHA bro, t'as rien compris au gamedev !" },
    { type: 'ref', nick: 'Refundian_FR', msg: "950M$ et les PNJ sont encore en T-pose sur les chaises MDR" },
    { type: 'whale', nick: 'GrandAdmiral_o7', msg: "Je viens d'acheter mon 3e Idris, ma femme n'est pas au courant" },
    { type: 'noob', nick: 'JeanKevin_Aurora', msg: "pq j'ai explosé en fermant ma rampe ??!" },
    { type: 'wk', nick: 'CitizenFaithful', msg: "Le Server Meshing va tout fixer, deux ans max ! o7" },
    { type: 'ref', nick: 'BMM_Depuis2013', msg: "Il est où mon Merchantman ? Ah oui, dans mon cœur en .jpg" },
    { type: 'noob', nick: 'LostInOrison', msg: "12 FPS à Orison avec une RTX 5090, c'est normal ?" },
    { type: 'whale', nick: 'ConciergeKing', msg: "Un bon chain CCU Warbond et l'Orion est presque gratuit !" },
    { type: 'wk', nick: 'SpectrumMod', msg: "Merci de rester constructif et d'ouvrir un ticket Issue Council." },
    { type: 'noob', nick: 'BurritoVictim', msg: "j'ai mangé un hotdog je suis mort d'une fracture du fémur" },
    { type: 'ref', nick: 'Pyro2020', msg: "Answer the Call 2016 ! Quelle belle époque !" },
    { type: 'whale', nick: 'LegatusClub', msg: "o7 see you in the 'verse !" },
    { type: 'wk', nick: 'FidelityEnjoyer', msg: "Personne d'autre ne simule le reflet des glaçons ! RESPECT !" },
    { type: 'noob', nick: 'KlescherFan', msg: "on m'a mis en prison 4h parce que j'ai touché un panneau" },
    { type: 'ref', nick: 'Sandworm2016', msg: "Vous vous souvenez du ver des sables ? Moi oui." }
  ],

  chrisQuotes: [
    {
      title: '« STOP TOUT ! NOUVELLE TECH ! »',
      quote: '« On met tout en pause : je veux que la mousse de la bière réagisse dynamiquement à la gravité de chaque lune ! »',
      delay: 6
    },
    {
      title: '« J\'AI REVU LE SCRIPT ! »',
      quote: '« On va rajouter une animation de 14 secondes pour lacer ses bottes avant de monter dans le vaisseau. Pour la fidélité ! »',
      delay: 9
    },
    {
      title: '« PUNCHING ABOVE ITS WEIGHT! »',
      quote: '« Bonne nouvelle ! Squadron 42 est officiellement à seulement deux ans de la sortie. Comme en 2016 ! »',
      delay: 24
    }
  ],

  rocks: [
    'Hadanite de Copium',
    'Sel Pur de Spectrum',
    'Cristal de Server Meshing'
  ],

  roadmapPartsA: [
    'Simulation quantique',
    'Physique procédurale',
    'IA révolutionnaire',
    'Déformation dynamique',
    'Gameplay émergent',
    'Hydrodynamique temps réel',
    'Écosystème persistant',
    'Shaders volumétriques'
  ],
  roadmapPartsB: [
    'des draps de lit',
    'des toilettes spatiales',
    'des glaçons dans le bar',
    'de la moustache des PNJ',
    'des lacets de combinaison',
    'du burrito de Grim HEX',
    'des pellicules en apesanteur',
    'des chaises de cantine'
  ],
  roadmapPartsC: [
    'Tier 0 (Q4 2028)',
    'En pré-production (Q2 2030)',
    'Retiré de la Roadmap (Soon™)',
    'Reporté pour Squadron 42 (2029)',
    'Concept JPG à 275$ (LTI)',
    'Bloqué par le Server Meshing (Q3 2031)'
  ],

  ranks: [
    { minPledge: 1000, title: 'Grand Amiral du JPG (Legatus)', quote: '« Ton banquier pleure, mais ton hangar JPG est magnifique. o7 »' },
    { minPledge: 350, title: 'Chevalier Blanc de Spectrum', quote: '« "C\'est une alpha bro !" est tatoué sur ton avant-bras. »' },
    { minPledge: 100, title: 'Survivant de l\'Ascenseur', quote: '« Tu connais l\'emplacement exact du bouton Backspace les yeux fermés. »' },
    { minPledge: 0, title: 'Citoyen Économe (Rare !)', quote: '« Incroyable : tu n\'as presque pas craqué pour un Idris ! »' }
  ]
};

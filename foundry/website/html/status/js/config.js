// Category lists + chip tooltips for /status/.
// Any sxiva code missing from HOBBY/WORK/STUDY_CATEGORIES counts as "Other".
const HOBBY_CATEGORIES = ['wf', 'wr', 'bkc', 'arch', 'ean', 'ff', 'fw', 'gtr', 'hg', 'hu', 'math', 'mus', 'phy', 'prg', 'read', 'vip', 'ws', 'qt', 'life', 'cs', 'act', 'rk', 'ky', 'agi', 'wapp', 'fesh', 'wrs', 'wre', 'wrf', 'wri', 'wrj', 'wro', 'wrr', 'wrt', 'drc', 'wdfr', 'ms', 'su', 'art', 'cbc', 'dstl'];
const WORK_CATEGORIES = ['sp'];
const STUDY_CATEGORIES = ['nflx', 'crco', 'staff', 'crit', 'leet'];

// Date zones shaded behind every chart (both days inclusive), to compare
// stretches — trips, holidays — against the rest. The days after a zone
// whose moving averages still include it get a lighter shade (app.js).
// [{ from: 'YYYY-MM-DD', to: 'YYYY-MM-DD', label?, color? }]
const HOLIDAY_ZONES = [
    { from: '2026-04-26', to: '2026-05-08', label: 'Singapore' },
    { from: '2026-05-31', to: '2026-06-08', label: 'Stockholm/Oslo' },
    { from: '2026-10-30', to: '2026-10-31', label: 'Halloween' },
    { from: '2026-11-02', to: '2026-11-08', label: 'Berlin' }
];

// Tag descriptions shown in the category chip tooltips (kept lowercase)
const TAG_INFO = {
    abi: 'things for abi, e.g. halloween decoration',
    pets: 'petcare (the cats)',
    crco: 'crucial conversations',
    crit: 'critical reading',
    staff: 'staff engineer',
    act: 'activism: learning how best to help',
    art: 'painting, etc.',
    drc: 'dopamine resistance counter',
    err: 'errands',
    fam: 'family',
    fin: 'finances',
    fit: 'workout',
    fun: 'fun, e.g. super metroid rom-hacking',
    help: 'helping friends move, etc.',
    hw: 'halloween',
    jnl: 'journalling',
    rel: 'relationships (friends, neighbors, etc.)',
    rv: '2026 rv trip across america',
    sys: 'daily tracking system and organization, e.g. sxiva',
    agi: 'abi goh illustrations (website)',
    arch: 'arch linux: customization, maintenance, optimization. daily workflows: [wf]',
    bkc: 'book club (reading and meetings)',
    cbc: 'cat bap cup',
    cs: 'computer science',
    dstl: 'distillery (editing workflow, split from [wdfr/d])',
    ean: 'enemies and neighbors (history of israel & palestine)',
    fesh: 'fesh (workout app)',
    ff: 'flash fiction (course)',
    fw: 'fiction writing (course)',
    gtr: 'guitar (non-band)',
    hg: 'haunting ghosts (practice and shows)',
    hu: 'humanitarian (studies, volunteering)',
    ky: 'kathy yuan (websites)',
    life: 'life (reflection, realignment)',
    math: 'math, e.g. finding kaprekar constants in other bases',
    ms: 'manuscript studio (renamed from [wrs])',
    mus: 'music (general)',
    phy: 'physics',
    prg: 'programming',
    qt: 'quantum theory',
    read: 'non-book club reading',
    rk: 'ronnie kichurchak (reviewing and editing his book)',
    su: 'startup',
    vip: 'voices of israel and palestine (personal project showcasing peace efforts of both sides)',
    wapp: 'renamed [fesh] (workout app)',
    wdfr: 'the wildfire (novel)',
    wf: 'daily workflows: optimization and development, e.g. sxiva',
    wr: 'writing (mainly "the wildfire" from 12/4/25, separated to [wdfr])',
    wre: 'writing/editing',
    wrf: 'writing/feedback',
    wri: 'writing/ideation',
    wrj: 'writing/journalling',
    wro: 'writing/organization',
    wrr: 'writing (review)',
    wrs: 'writing system: renamed manuscript studio [ms]',
    wrt: 'writing (technique)',
    ws: 'personal website'
};

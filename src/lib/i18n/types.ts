// The site is English only. Copy still lives in the dictionary so every
// text is in one place.
export type Locale = "en";

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_TAGS: Record<Locale, string> = {
  en: "en-US",
};

// A section of an FAQ answer. `scale` holds the points per position (P1,
// P2…); `split` holds label/value pairs shown side by side.
export interface FaqSection {
  title: string;
  text?: string;
  scale?: number[];
  split?: Array<{ label: string; value: string }>;
}

export interface FaqItem {
  question: string;
  intro: string;
  sections: FaqSection[];
}

export interface Dictionary {
  meta: {
    title: string;
    description: string;
  };
  app: {
    name: string;
    tagline: string;
    footer: string;
    sourceNotice: string;
  };
  nav: {
    home: string;
    standings: string;
    circuits: string;
    faq: string;
  };
  common: {
    season: string;
    driver: string;
    drivers: string;
    constructor: string;
    constructors: string;
    points: string;
    position: string;
    pos: string;
    wins: string;
    nationality: string;
    starts: string;
    team: string;
    round: string;
    date: string;
    circuit: string;
    country: string;
    loading: string;
    error: string;
    empty: string;
    back: string;
    viewAll: string;
    viewRace: string;
    viewStandings: string;
    leader: string;
    winOne: string;
    winMany: string;
    latest: string;
    of: string;
  };
  home: {
    nextRace: string;
    raceStarts: string;
    live: string;
    noUpcoming: string;
    lastRace: string;
    podium: string;
    driversChampionship: string;
    constructorsChampionship: string;
    topDrivers: string;
    topConstructors: string;
    seasonOverview: string;
    racesCompleted: string;
    fastestLap: string;
    driversMargin: string;
    constructorsMargin: string;
    pointsShort: string;
    over: string;
  };
  countdown: {
    dayShort: string;
    hourShort: string;
    minuteShort: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  weather: {
    title: string;
    description: string;
    credit: string;
    rainChance: string;
    wind: string;
    sessions: Record<string, string>;
    conditions: Record<string, string>;
  };
  standings: {
    title: string;
    description: string;
    driversTab: string;
    constructorsTab: string;
    progression: string;
    progressionDescription: string;
    selectSeason: string;
    gapToLeader: string;
    noData: string;
    afterRound: string;
    scenarios: string;
  };
  scenarios: {
    title: string;
    description: string;
    roundsLeft: string;
    pointsAvailable: string;
    inContention: string;
    eliminated: string;
    maxShort: string;
    clinchTitle: string;
    clinchNeeds: string;
    noClinch: string;
    decided: string;
    seasonOver: string;
    simulator: string;
    simulatorDescription: string;
    simulatorNote: string;
    finishing: string;
    noPoints: string;
    projected: string;
  };
  race: {
    results: string;
    qualifying: string;
    pitStops: string;
    fastestLap: string;
    averageSpeed: string;
    placesGained: string;
    gained: string;
    lost: string;
    fromPitLane: string;
    gapToPole: string;
    qualiDuel: string;
    eliminatedIn: string;
    time: string;
    status: string;
    grid: string;
    laps: string;
    q1: string;
    q2: string;
    q3: string;
    stop: string;
    lap: string;
    duration: string;
    fastestPit: string;
    winner: string;
    noResults: string;
    noQualifying: string;
    noPitStops: string;
    session: string;
    sprint: string;
    statuses: Record<string, string>;
  };
  driver: {
    number: string;
    dateOfBirth: string;
    age: string;
    seasonResults: string;
    pointsProgression: string;
    teammate: string;
    comparison: string;
    bestFinish: string;
    podiums: string;
    fastestLaps: string;
    career: string;
    championships: string;
    poles: string;
    retirements: string;
    teams: string;
    firstRace: string;
    lastRace: string;
    noResults: string;
    photoCredit: string;
  };
  constructor: {
    drivers: string;
    seasonResults: string;
    totalPoints: string;
    totalWins: string;
    reliability: string;
    finishRate: string;
    mechanical: string;
    collision: string;
    otherReasons: string;
    dnfReasons: string;
    noResults: string;
  };
  circuits: {
    title: string;
    description: string;
    selectSeason: string;
    circuit: string;
    country: string;
    locality: string;
    date: string;
    topThree: string;
    layout: string;
    layoutCredit: string;
    photo: string;
    upcoming: string;
    yearsActive: string;
    viewCircuit: string;
    buyTickets: string;
    addToCalendar: string;
    ticketsExternal: string;
    noResults: string;
    noDataYet: string;
    raceStartsIn: string;
    resultsSoon: string;
  };
  search: {
    placeholder: string;
    empty: string;
    hint: string;
    close: string;
    types: {
      driver: string;
      constructor: string;
      circuit: string;
    };
  };
  faq: {
    title: string;
    description: string;
    items: FaqItem[];
  };
  lapChart: {
    title: string;
    description: string;
    credit: string;
    lap: string;
  };
  insights: {
    title: string;
    description: string;
    credit: string;
    weather: string;
    track: string;
    air: string;
    rain: string;
    dry: string;
    overtakes: string;
    mostOvertakes: string;
    neutralizations: string;
    safetyCar: string;
    virtualSafetyCar: string;
    redFlag: string;
    none: string;
    topSpeed: string;
    fastestStop: string;
    stationary: string;
    strategy: string;
    strategyDescription: string;
    positions: string;
    positionsDescription: string;
    pace: string;
    paceDescription: string;
    sectors: string;
    sectorsDescription: string;
    ideal: string;
    idealShort: string;
    raceControl: string;
    raceControlEmpty: string;
    radio: string;
    radioEmpty: string;
    beforeStart: string;
    lap: string;
    compounds: Record<string, string>;
    kinds: {
      safetyCar: string;
      virtualSafetyCar: string;
      redFlag: string;
      penalty: string;
      investigation: string;
    };
  };
  charts: {
    roundShort: string;
    progressionLabel: string;
    compareLabel: string;
  };
  notFound: {
    title: string;
    description: string;
  };
  error: {
    title: string;
    description: string;
    rateLimitTitle: string;
    rateLimitDescription: string;
    retry: string;
  };
}

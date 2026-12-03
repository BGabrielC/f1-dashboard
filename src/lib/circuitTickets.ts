// Official ticket pages, keyed by Jolpica circuit id. Jolpica only returns a
// Wikipedia url for a circuit, so these are maintained by hand: the circuit's
// own ticket page when it has a stable one in English, otherwise the official
// F1 ticket store, which always has a page per race.
const CIRCUIT_TICKETS: Record<string, string> = {
  albert_park: "https://www.grandprix.com.au/en/tickets/",
  americas: "https://circuitoftheamericas.com/event/f1/tickets/",
  bahrain: "https://ticketing.formula1.com/bahrain/",
  baku: "https://ticketing.formula1.com/azerbaijan/",
  catalunya: "https://www.circuitcat.com/en/tickets/",
  hungaroring:
    "https://www.gpticketshop.hu/Formula_1_HungarianGP/Formula_1.html",
  interlagos: "https://ticketing.formula1.com/brazil/",
  jeddah: "https://ticketing.formula1.com/saudi-arabia/",
  losail: "https://ticketing.formula1.com/qatar/",
  madring: "https://www.madring.com/entradas",
  marina_bay: "https://www.singaporegp.sg/en/tickets",
  miami: "https://f1miamigp.com/tickets/",
  monaco: "https://monaco-grandprix.com/edition/formula-1",
  monza: "https://www.monzanet.it/en/tickets/",
  red_bull_ring: "https://www.redbullring.com/en/events-tickets/formula-1/",
  rodriguez: "https://www.mexicogp.mx/boletos-generales",
  sepang: "https://www.sepangcircuit.com/ticketing",
  shanghai: "https://ticketing.formula1.com/china/",
  silverstone:
    "https://www.silverstone.co.uk/events/formula-1-british-grand-prix",
  spa: "https://www.spagrandprix.com/en/billetterie",
  suzuka: "https://ticketing.formula1.com/japan/",
  vegas: "https://ticketing.formula1.com/las-vegas/",
  villeneuve: "https://ticketing.formula1.com/canada/",
  yas_marina: "https://ticketing.formula1.com/abu-dhabi/",
  zandvoort: "https://www.dutchgp.com/en/tickets/",
};

/** Where to buy tickets for a circuit, or null if we don't have a page for it. */
export function ticketUrl(circuitId: string): string | null {
  return CIRCUIT_TICKETS[circuitId] ?? null;
}

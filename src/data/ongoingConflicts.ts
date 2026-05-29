import type { CountryInfo } from "@/components/cesium/countryPick";

export type OngoingConflict = {
  id: string;
  label: string;
  isoA2: string[];
  isoA3?: string[];
  /** Match when GeoJSON name contains any of these (case-insensitive) */
  nameHints?: string[];
  alert: string;
  details: string;
  since?: string;
};

/**
 * Curated major armed conflicts & severe instability (monitoring list).
 * ISO codes from Natural Earth; some territories use special codes in source data.
 */
export const ONGOING_CONFLICTS: OngoingConflict[] = [
  {
    id: "ukraine",
    label: "Ukraine",
    isoA2: ["UA"],
    isoA3: ["UKR"],
    since: "2022",
    alert:
      "Ongoing conflict: full-scale war following the 2022 invasion, with active fighting across multiple regions.",
    details:
      "Russia's large-scale military invasion began in February 2022. Front lines have shifted over time; eastern and southern oblasts see regular artillery, drone strikes, and ground combat. Civilian infrastructure, ports, and power networks have been repeatedly targeted. International sanctions, military aid, and diplomacy continue in parallel with the fighting. Situation remains highly fluid—verify current maps and advisories before any travel or analysis.",
  },
  {
    id: "gaza",
    label: "Gaza & Palestine",
    isoA2: ["PS", "GZ"],
    isoA3: ["PSE"],
    nameHints: ["palestine", "gaza", "west bank"],
    since: "2023",
    alert:
      "Ongoing conflict: severe hostilities in Gaza and heightened violence across Israel–Palestine.",
    details:
      "Fighting escalated sharply after the October 2023 attacks and subsequent Israeli military operations in Gaza. The enclave has experienced extensive urban combat, displacement of most residents, and major humanitarian access constraints. West Bank tensions and cross-border strikes involving Lebanon and other actors have also risen at various points. UN agencies report catastrophic humanitarian needs; ceasefire efforts remain contested.",
  },
  {
    id: "israel",
    label: "Israel",
    isoA2: ["IL"],
    isoA3: ["ISR"],
    nameHints: ["israel"],
    since: "2023",
    alert:
      "Ongoing conflict: active war footing, rocket and missile threats, and operations linked to Gaza and regional fronts.",
    details:
      "Israel has conducted large-scale military operations in Gaza while facing rocket fire and attacks from multiple militant groups. Northern border clashes with Hezbollah and Iran-aligned forces have occurred in phases. Domestic security alerts, reserve mobilization, and international legal and diplomatic pressure are ongoing. Regional escalation risk remains a key concern for neighboring states and global shipping routes.",
  },
  {
    id: "sudan",
    label: "Sudan",
    isoA2: ["SD"],
    isoA3: ["SDN"],
    since: "2023",
    alert:
      "Ongoing conflict: civil war between the SAF and RSF with widespread urban and Darfur-area fighting.",
    details:
      "Armed conflict between the Sudanese Armed Forces and the Rapid Support Forces erupted in April 2023, centered on Khartoum and spreading to Darfur and other regions. Famine risk, mass displacement, and attacks on hospitals have been reported. Mediation by regional powers and the UN has not produced a durable ceasefire. The country faces fragmentation of authority and one of the world's largest displacement crises.",
  },
  {
    id: "myanmar",
    label: "Myanmar",
    isoA2: ["MM"],
    isoA3: ["MMR"],
    nameHints: ["myanmar", "burma"],
    since: "2021",
    alert:
      "Ongoing conflict: civil war since the 2021 coup, with resistance forces and ethnic armies fighting the junta.",
    details:
      "After the February 2021 military coup, nationwide protests were suppressed and armed resistance grew. Ethnic armed organizations and People's Defence Forces contest control in many areas; airstrikes and arson attacks on villages have been documented. The economy and public services have collapsed in parts of the country. Refugee flows continue into Thailand, India, and Bangladesh (Rohingya crisis predates the coup but remains unresolved).",
  },
  {
    id: "yemen",
    label: "Yemen",
    isoA2: ["YE"],
    isoA3: ["YEM"],
    alert:
      "Ongoing conflict: protracted war with periodic ceasefires; Houthi control in north and regional strikes.",
    details:
      "Since 2014–15, Yemen has been split between Houthi-led forces and an internationally recognized government backed by a Saudi-led coalition. Truces have reduced front-line intensity at times but political settlement remains elusive. Food insecurity, cholera, and collapsed health systems affect millions. Red Sea shipping has also been disrupted by Houthi attacks linked to the Gaza war.",
  },
  {
    id: "syria",
    label: "Syria",
    isoA2: ["SY"],
    isoA3: ["SYR"],
    alert:
      "Ongoing conflict: fragmented control, sporadic violence, and foreign military presence after years of civil war.",
    details:
      "The 2011 uprising evolved into a multi-sided civil war involving the Assad government, opposition groups, Kurdish-led forces, and ISIS. Though large-scale battles have diminished, detention camps, Israeli strikes, Turkish operations in the north, and insurgent cells persist. Reconstruction is limited; millions remain displaced internally and in neighboring countries.",
  },
  {
    id: "drc",
    label: "Democratic Republic of the Congo",
    isoA2: ["CD"],
    isoA3: ["COD"],
    nameHints: ["democratic republic of the congo", "congo (kinshasa)", "dr congo"],
    alert:
      "Ongoing conflict: dozens of armed groups active in the east, including M23 advances near Goma.",
    details:
      "Eastern DRC has faced continuous armed violence for decades, driven by militia competition, mineral wealth, and regional interference. The M23 offensive has displaced hundreds of thousands around North Kivu. MONUSCO and regional forces operate amid attacks on civilians and peacekeepers. Humanitarian access in Ituri, North Kivu, and South Kivu remains extremely constrained.",
  },
  {
    id: "sahel",
    label: "Sahel (Mali, Burkina Faso, Niger)",
    isoA2: ["ML", "BF", "NE"],
    isoA3: ["MLI", "BFA", "NER"],
    alert:
      "Ongoing conflict: jihadist insurgency, military coups, and withdrawal of Western forces in the central Sahel.",
    details:
      "Al-Qaeda and Islamic State affiliates have expanded across Mali, Burkina Faso, and Niger, controlling rural areas and attacking capitals. Military juntas have seized power in all three states and expelled French and some UN missions. Wagner/Africa Corps and local militias play growing roles. Displacement and food insecurity affect millions; coastal West African states fear spillover.",
  },
  {
    id: "somalia",
    label: "Somalia",
    isoA2: ["SO"],
    isoA3: ["SOM"],
    alert:
      "Ongoing conflict: Al-Shabaab insurgency, clan violence, and instability in disputed regions.",
    details:
      "The federal government, supported by AU and bilateral partners, fights Al-Shabaab for control of south-central Somalia. Mogadishu and regional capitals face bombings and assassinations. Somaliland and Puntland have separate security dynamics. Drought cycles compound displacement. Maritime piracy risk has fluctuated with onshore security.",
  },
  {
    id: "south-sudan",
    label: "South Sudan",
    isoA2: ["SS"],
    isoA3: ["SSD"],
    alert:
      "Ongoing conflict: post-independence civil strife, communal violence, and fragile peace agreements.",
    details:
      "Since independence in 2011, South Sudan has experienced civil war (2013–2020), continued intercommunal fighting, and economic collapse tied to oil dependence. Implementation of the Revitalized Peace Agreement remains incomplete. Armed groups, cattle raids, and flooding drive recurring displacement. UNMISS maintains a large protection presence.",
  },
  {
    id: "libya",
    label: "Libya",
    isoA2: ["LY"],
    isoA3: ["LBY"],
    alert:
      "Ongoing conflict: divided governments in east and west, militia rule, and periodic clashes.",
    details:
      "After the 2011 uprising and NATO intervention, Libya split between rival administrations backed by foreign powers and mercenaries. Ceasefires have paused major battles but national elections are stalled. Oil facilities, migration routes, and weapons trafficking remain contested. Militias hold sway in Tripoli, Benghazi, and the south.",
  },
  {
    id: "afghanistan",
    label: "Afghanistan",
    isoA2: ["AF"],
    isoA3: ["AFG"],
    alert:
      "Ongoing conflict: Taliban rule with armed resistance, terrorism, and severe rights restrictions.",
    details:
      "The Taliban returned to power in August 2021 after U.S. withdrawal. Armed opposition (NRF and others) continues in pockets. ISIS-K conducts attacks on minorities and Taliban targets. Women and girls face sweeping restrictions on education and employment. Humanitarian crisis persists despite reduced international aid.",
  },
  {
    id: "ethiopia",
    label: "Ethiopia",
    isoA2: ["ET"],
    isoA3: ["ETH"],
    alert:
      "Ongoing conflict: fragile peace in Tigray; instability in Amhara, Oromia, and other regions.",
    details:
      "The 2020–22 Tigray war killed hundreds of thousands before a November 2022 cessation of hostilities, but full demobilization and accountability lag. Amhara Fano militia clashes and Oromo insurgent violence continue. Relations with Eritrea and Sudan add border tensions. Internet shutdowns and detention of journalists remain common during crises.",
  },
  {
    id: "lebanon",
    label: "Lebanon",
    isoA2: ["LB"],
    isoA3: ["LBN"],
    alert:
      "Ongoing conflict: Israel–Hezbollah exchanges, political vacuum, and economic collapse.",
    details:
      "Cross-border fire between Israel and Hezbollah intensified in 2023–24, damaging south Lebanon and displacing civilians. Beirut has not had a fully empowered president and cabinet for extended periods. Banking collapse wiped out savings; Syrian refugees strain services. State institutions are weak; militias retain parallel security roles.",
  },
  {
    id: "iraq",
    label: "Iraq",
    isoA2: ["IQ"],
    isoA3: ["IRQ"],
    alert:
      "Ongoing conflict: militia violence, ISIS remnants, and regional proxy tensions.",
    details:
      "After the defeat of ISIS's territorial caliphate, Iraq faces rocket attacks on U.S. bases, assassinations of activists, and disputes between Baghdad and the Kurdistan Region. Iran-aligned militias and Turkish strikes in the north operate alongside formal security forces. Political coalitions struggle to form stable governments.",
  },
  {
    id: "mozambique",
    label: "Mozambique",
    isoA2: ["MZ"],
    isoA3: ["MOZ"],
    alert:
      "Ongoing conflict: Islamist insurgency in Cabo Delgado province (gas-rich north).",
    details:
      "Since 2017, Ahlu Sunna Wal Jama and later ISIS-Mozambique have attacked towns in Cabo Delgado, displacing hundreds of thousands. Regional forces (Rwanda, SADC) helped retake key towns but insurgents remain in forests. LNG projects faced delays due to security. Civilian killings and beheadings have been reported in attack waves.",
  },
  {
    id: "haiti",
    label: "Haiti",
    isoA2: ["HT"],
    isoA3: ["HTI"],
    alert:
      "Ongoing conflict: gang control of Port-au-Prince, state collapse, and international intervention debates.",
    details:
      "Armed coalitions (G9 and others) dominate much of the capital, kidnapping for ransom and blocking fuel and aid. The president was assassinated in 2021; no elected parliament sits. A Kenyan-led police support mission was authorized by the UN. Cholera, hunger, and mass displacement affect a large share of the population.",
  },
];

function normalizeCode(code: string | null | undefined): string | null {
  if (!code || code === "-99" || code.length < 2) {
    return null;
  }
  return code.toUpperCase();
}

function nameMatches(countryName: string, hints: string[] | undefined): boolean {
  if (!hints?.length) {
    return false;
  }
  const lower = countryName.toLowerCase();
  return hints.some((h) => lower.includes(h));
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, " ").trim();
}

export function getOngoingConflict(country: CountryInfo): OngoingConflict | null {
  const a2 = normalizeCode(country.isoA2);
  const a3 = normalizeCode(country.isoA3);
  const name = normalizeName(country.name);

  for (const conflict of ONGOING_CONFLICTS) {
    if (a2 && conflict.isoA2.includes(a2)) {
      return conflict;
    }
    if (a3 && conflict.isoA3?.includes(a3)) {
      return conflict;
    }
    if (nameMatches(country.name, conflict.nameHints)) {
      return conflict;
    }
    if (normalizeName(conflict.label) === name) {
      return conflict;
    }
    if (name.includes("south sudan") && conflict.id === "south-sudan") {
      return conflict;
    }
    if (name.includes("sudan") && !name.includes("south") && conflict.id === "sudan") {
      return conflict;
    }
  }

  return null;
}

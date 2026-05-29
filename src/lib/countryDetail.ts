export type CountryDetail = {
  name: string;
  officialName: string;
  capital: string | null;
  region: string | null;
  subregion: string | null;
  population: number | null;
  areaKm2: number | null;
  languages: string[];
  flagEmoji: string | null;
  summary: string;
};

export type CountryApiResponse = CountryDetail | { error: string };

export function buildCountrySummary(detail: Omit<CountryDetail, "summary">): string {
  const parts: string[] = [];

  if (detail.region) {
    const where =
      detail.subregion && detail.subregion !== detail.region
        ? `${detail.subregion}, ${detail.region}`
        : detail.region;
    parts.push(`${detail.name} is a country in ${where}.`);
  } else {
    parts.push(`${detail.name} is a sovereign state.`);
  }

  if (detail.capital) {
    parts.push(`Capital: ${detail.capital}.`);
  }

  if (detail.population != null) {
    parts.push(`Population about ${detail.population.toLocaleString()}.`);
  }

  if (detail.areaKm2 != null) {
    parts.push(`Land area roughly ${Math.round(detail.areaKm2).toLocaleString()} km².`);
  }

  if (detail.languages.length > 0) {
    parts.push(`Languages include ${detail.languages.slice(0, 4).join(", ")}.`);
  }

  return parts.join(" ");
}

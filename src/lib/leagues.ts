/** Football competitions on the Scores page (ESPN codes — free public feed, no key). */
export type League = { code: string; name: string; short: string; group: "English" | "Europe" | "Cups" };

export const LEAGUES: League[] = [
  { code: "eng.1", name: "Premier League", short: "PL", group: "English" },
  { code: "eng.2", name: "Championship", short: "Champ", group: "English" },
  { code: "eng.3", name: "League One", short: "L1", group: "English" },
  { code: "eng.4", name: "League Two", short: "L2", group: "English" },
  { code: "eng.5", name: "National League", short: "NL", group: "English" },
  { code: "eng.fa", name: "FA Cup", short: "FA Cup", group: "Cups" },
  { code: "eng.league_cup", name: "League Cup", short: "League Cup", group: "Cups" },
  { code: "uefa.champions", name: "Champions League", short: "UCL", group: "Cups" },
  { code: "uefa.europa", name: "Europa League", short: "UEL", group: "Cups" },
  { code: "uefa.europa.conf", name: "Conference League", short: "UECL", group: "Cups" },
  { code: "esp.1", name: "La Liga", short: "La Liga", group: "Europe" },
  { code: "ita.1", name: "Serie A", short: "Serie A", group: "Europe" },
  { code: "ger.1", name: "Bundesliga", short: "Bundesliga", group: "Europe" },
  { code: "fra.1", name: "Ligue 1", short: "Ligue 1", group: "Europe" },
  { code: "sco.1", name: "Scottish Premiership", short: "SPFL", group: "Europe" },
  { code: "ned.1", name: "Eredivisie", short: "Eredivisie", group: "Europe" },
  { code: "por.1", name: "Primeira Liga", short: "Portugal", group: "Europe" },
];
export const leagueByCode = (c: string) => LEAGUES.find((l) => l.code === c);

export type HistoricalPenaltyTally = {
  season: string;
  counts: Record<string, number>;
};

export type HistoricalPenaltyEvent = {
  date: string | null;
  member: string;
  reason: string;
};

export const HISTORICAL_PENALTY_TALLIES: HistoricalPenaltyTally[] = [
  { season: "2013–14", counts: { Aram: 2, Ash: 2, Daz: 1, Griffo: 2, Joey: 6, Kerls: 1, Richie: 3, Tucka: 4 } },
  { season: "2014–15", counts: { Aram: 1, Ash: 6, Daz: 6, Griffo: 2, Joey: 4, Kerls: 2, Richie: 6, Tucka: 5 } },
  { season: "2015–16", counts: { Aram: 3, Ash: 3, Daz: 3, Griffo: 1, Joey: 1, Kerls: 1, Richie: 7, Tucka: 1 } },
  { season: "2016–17", counts: { Richie: 6, Ash: 1, Aram: 2, Daz: 1, Kerls: 1, Joey: 4, Griffo: 3, Tucka: 3 } },
  { season: "2017–18", counts: { Richie: 12, Ash: 5, Daz: 4, Tucka: 4, Skip: 26, Kerls: 3, Griffo: 5, Aram: 5 } },
  { season: "2018–19", counts: { Richie: 4, Ash: 3, Daz: 4, Tucka: 3, Skip: 3, Kerls: 2, Griffo: 2, Aram: 3 } },
  { season: "2019–20", counts: { Richie: 2, Ash: 1, Daz: 1, Tucka: 0, Skip: 1, Kerls: 0, Griffo: 1, Aram: 3 } },
  { season: "2020–21", counts: { Richie: 1, Ash: 0, Daz: 0, Tucka: 0, Skip: 0, Kerls: 0, Griffo: 2, Aram: 0 } },
  { season: "2021–22", counts: { Richie: 0, Ash: 0, Daz: 0, Tucka: 0, Skip: 0, Kerls: 0, Griffo: 0, Aram: 0 } },
];

const failure = "Failure to bet in his week";
const noTeam = "No team name provided in the first 3 months";

export const PENALTIES_2023: HistoricalPenaltyEvent[] = [
  { date: "1 Nov", member: "Richie", reason: failure },
  { date: "8 Nov", member: "Ash", reason: failure },
  { date: "8 Nov", member: "Skip", reason: failure },
  { date: "14 Nov", member: "Kerls", reason: "Putting bet on a day early" },
  { date: "1 Dec", member: "Richie", reason: failure },
  { date: "13 Dec", member: "Tucka", reason: failure },
  { date: "26 Dec", member: "Richie", reason: failure },
  { date: "26 Dec", member: "Griffo", reason: failure },
  { date: "3 Dec", member: "Skip", reason: failure },
  { date: "10 Dec", member: "Daz", reason: failure },
  { date: "10 Dec", member: "Tucka", reason: failure },
  { date: "10 Jan", member: "Daz", reason: failure },
  { date: "10 Jan", member: "Tucka", reason: failure },
  { date: "7 Mar", member: "Tucka", reason: failure },
  { date: "7 Mar", member: "Daz", reason: failure },
  { date: "14 Mar", member: "Daz", reason: noTeam },
  { date: null, member: "Tucka", reason: noTeam },
  { date: null, member: "Ash", reason: noTeam },
  { date: null, member: "Skip", reason: noTeam },
  { date: null, member: "Richie", reason: noTeam },
  { date: null, member: "Griffo", reason: noTeam },
  { date: "21 Feb", member: "Richie", reason: "Not posting bets" },
  { date: "21 Mar", member: "Richie", reason: "Not posting bets" },
  { date: "18 Mar", member: "Richie", reason: "Not posting bets" },
  { date: "2 May", member: "Tucka", reason: "Not posting bets" },
  { date: "16 May", member: "Griffo", reason: failure },
  { date: "16 May", member: "Richie", reason: failure },
  { date: "13 Jun", member: "Griffo", reason: failure },
  { date: "11 Jul", member: "Griffo", reason: failure },
  { date: "11 Jul", member: "Richie", reason: failure },
  { date: "25 Jul", member: "Daz", reason: failure },
  { date: "12 Sep", member: "Skip", reason: failure },
  { date: "10 Sep", member: "Richie", reason: failure },
  { date: "10 Sep", member: "Griffo", reason: failure },
  { date: "19 Sep", member: "Ash", reason: failure },
  { date: "26 Sep", member: "Tucka", reason: failure },
];

/** Static club archive: shirt of the year nomination sheets. */

export type ShirtNomination = {
  date: string;
  nominated: string;
  reason: string;
  /** Highlighted on the original sheet as a shirt-of-the-year nomination. */
  shortlisted?: boolean;
};

export type ShirtVote = {
  nominated: string;
  reason: string;
  scores: number[];
  total: number;
};

export type ShirtSeason = {
  slug: string;
  label: string;
  title: string;
  blurb: string;
  nominations: ShirtNomination[];
  leaderboard: { name: string; count: number }[];
  votes: ShirtVote[];
};

const S1718: ShirtSeason = {
  slug: "2017-18",
  label: "2017-18",
  title: "17-18 Shirt award nominations",
  blurb: "Every Sunday nomination from Feb 2018 to Oct 2018, plus the votes that crowned the shirt of the year.",
  nominations: [
    { date: "Sunday, 25 February 2018", nominated: "Aram", reason: "Getting drunk and bidding on and winning $3000 orthodontic session at a charity auction", shortlisted: true },
    { date: "Sunday, 25 February 2018", nominated: "Daz", reason: "Getting drunk and ripping his shirt in half up the bullsy" },
    { date: "Sunday, 4 March 2018", nominated: "Griffo", reason: "For calling a co-worker fat because she couldn’t get off her ass to check if there was rain and thunder outside." },
    { date: "Sunday, 11 March 2018", nominated: "Aram", reason: "Getting drunk, nude and passing out at accomodation with lights on, no sheets, legs spread and having Parks mates discover him" },
    { date: "Sunday, 11 March 2018", nominated: "Griffo", reason: "Breaking stubby bottle and cutting an innocent girls foot" },
    { date: "Sunday, 18 March 2018", nominated: "Skip", reason: "Geelong trip. Blood & Cum", shortlisted: true },
    { date: "Sunday, 18 March 2018", nominated: "Daz", reason: "Smashing car door into strangers range rover" },
    { date: "Sunday, 25 March 2018", nominated: "Kerls", reason: "Ripping MCG off. Melb times" },
    { date: "Sunday, 25 March 2018", nominated: "Australian Cricket team", reason: "Shame. Shame. Shame." },
    { date: "Sunday, 1 April 2018", nominated: "Ash, Aram, Kerls", reason: "Drinking in Melb. Ash Spewing, kerls and aram searching through spew etc etc ….. Aram peeing his pants." },
    { date: "Sunday, 8 April 2018", nominated: "None this week", reason: "A good weekend had in Bendigo at Griffos though." },
    { date: "Sunday, 15 April 2018", nominated: "Richie", reason: "Doing the Harold Holt smoke bomb." },
    { date: "Sunday, 22 April 2018", nominated: "Richie", reason: "Dog stealing his shoe" },
    { date: "Sunday, 22 April 2018", nominated: "Johnno the jack russell", reason: "For stealing Richie's shoe" },
    { date: "Sunday, 22 April 2018", nominated: "Skip", reason: "For double dropping then texting Griffo how much he loves him and Georgia" },
    { date: "Sunday, 29 April 2018", nominated: "Skip", reason: "For running the gauntlet trying to join Daz and Kerls team unplanned pregnancies" },
    { date: "Sunday, 6 May 2018", nominated: "Hank", reason: "Taking a dump on the naturestrip" },
    { date: "Sunday, 6 May 2018", nominated: "Ash", reason: "Dropping a 6 pack and smashing it" },
    { date: "Sunday, 6 May 2018", nominated: "Simon Sheldrick", reason: "Throwing headphones into a Hawks supporters face and almost starting WW3" },
    { date: "Sunday, 6 May 2018", nominated: "Johnno the jack russell", reason: "Fool Richie once, shame on Johnno, fool Richie twice, shame on Richie", shortlisted: true },
    { date: "Sunday, 13 May 2018", nominated: "Ash", reason: "For crashing an all asian 21st. Photos included.", shortlisted: true },
    { date: "Sunday, 20 May 2018", nominated: "Skip", reason: "For having a two day bender, rooting off limits, making pest of himself at restraunt, passed out in swag which was open and filled with rain.", shortlisted: true },
    { date: "Sunday, 27 May 2018", nominated: "Aram", reason: "Got drunk and was going to his bros but scared" },
    { date: "Sunday, 3 June 2018", nominated: "Kerls", reason: "Kicked out or refused service at 4 establishments. Kicked out of casino, came back in another door. Generally sloppy all day" },
    { date: "Sunday, 3 June 2018", nominated: "Tucka", reason: "Sneezing at an inopportune time" },
    { date: "Sunday, 3 June 2018", nominated: "Ash", reason: "Getting kicked out of Casino and refusing to leave \"Do you know who I am?\"", shortlisted: true },
    { date: "Sunday, 3 June 2018", nominated: "Hank", reason: "Going up to JC's Dad out of the blue and saying \"I have a small penis\". Sleeping on a brick wall", shortlisted: true },
    { date: "Sunday, 3 June 2018", nominated: "Skip", reason: "Losing $1k on the tables" },
    { date: "Sunday, 10 June 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 17 June 2018", nominated: "Skip", reason: "For the Monday/Tuesday sesh" },
    { date: "Sunday, 17 June 2018", nominated: "Hank", reason: "For the Monday/Tuesday sesh and for getting a rash at Witches and Britches" },
    { date: "Sunday, 24 June 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 1 July 2018", nominated: "Skip", reason: "Loves the sesh post JC Wedding" },
    { date: "Sunday, 8 July 2018", nominated: "Kerls", reason: "Getting the Dusty haircut" },
    { date: "Sunday, 15 July 2018", nominated: "Griffo", reason: "Forgetting where he was and wanting to return Buddy. Even though he was home. He also got to bedroom and thought he was naked." },
    { date: "Sunday, 15 July 2018", nominated: "Ash", reason: "Walking home from Griffos, decided to have a poo. Camo provided him toilet paper (tree branch) and Ash flossed his ass with it." },
    { date: "Sunday, 22 July 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 29 July 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 5 August 2018", nominated: "Richie", reason: "Pulling out of darts after stating 24 hours early on group chat \"Never pull out\"" },
    { date: "Sunday, 5 August 2018", nominated: "Ewan", reason: "Pissing his pants…and couch" },
    { date: "Sunday, 12 August 2018", nominated: "Hank", reason: "Doing the Harold Holt smoke bomb." },
    { date: "Sunday, 12 August 2018", nominated: "Ash", reason: "Having a slash at the G" },
    { date: "Sunday, 12 August 2018", nominated: "Daz", reason: "Putting his money on black" },
    { date: "Sunday, 19 August 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 26 August 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 2 September 2018", nominated: "Kerls", reason: "\"Pissing\" Alana off" },
    { date: "Sunday, 9 September 2018", nominated: "Hank", reason: "Canadian fun" },
    { date: "Sunday, 16 September 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 23 September 2018", nominated: "None this week", reason: "" },
    { date: "Sunday, 30 September 2018", nominated: "Griffo", reason: "Picking on Jake the Muss at the pub" },
    { date: "Sunday, 7 October 2018", nominated: "Hank", reason: "Borrowing kerls' clothes to go to pub. Then getting to pub and handing them over to bar staff forever." },
  ],
  leaderboard: [
    { name: "Aram / Hank", count: 10 },
    { name: "Skip", count: 7 },
    { name: "Ash", count: 6 },
    { name: "Kerls", count: 5 },
    { name: "Griffo", count: 4 },
    { name: "Richie", count: 3 },
    { name: "Daz", count: 3 },
    { name: "Johnno Jack Russell", count: 2 },
    { name: "Tucka", count: 1 },
    { name: "Aust Cricket", count: 1 },
    { name: "Ewan", count: 1 },
    { name: "Simon Sheldrick", count: 1 },
  ],
  votes: [
    { nominated: "Hank", reason: "Getting drunk and bidding on and winning $3000 orthodontic session at a charity auction", scores: [7, 7, 7, 6, 6, 5, 3, 3], total: 44 },
    { nominated: "Skip", reason: "For having a two day bender, rooting off limits, making pest of himself at restraunt, passed out in swag which was open and filled with rain.", scores: [7, 7, 6, 5, 5, 5, 3, 2], total: 40 },
    { nominated: "Hank", reason: "Going up to JC's Dad out of the blue and saying \"I have a small penis\". Sleeping on a brick wall", scores: [7, 7, 5, 4, 4, 3, 2, 2], total: 34 },
    { nominated: "Ash", reason: "For crashing an all asian 21st. Photos included.", scores: [6, 6, 6, 4, 4, 4, 3, 1], total: 34 },
    { nominated: "Johnno the jack russell", reason: "Fool Richie once, shame on Johnno, fool Richie twice, shame on Richie", scores: [6, 6, 5, 5, 4, 1, 1, 1], total: 29 },
    { nominated: "Ash", reason: "Getting kicked out of Casino and refusing to leave \"Do you know who I am?\"", scores: [7, 5, 4, 3, 3, 3, 2, 2], total: 29 },
    { nominated: "Skip", reason: "Geelong trip. Blood & Cum", scores: [4, 2, 2, 2, 1, 1, 1, 1], total: 14 },
  ],
};

const S1819: ShirtSeason = {
  slug: "2018-19",
  label: "2018-19",
  title: "18-19 Shirt award nominations",
  blurb: "Nomination sheet from Oct 2018 through Sep 2019 — the season Skip ran away with it.",
  nominations: [
    { date: "Sunday, 14 October 2018", nominated: "JC", reason: "Couldn’t keep up with Ash" },
    { date: "Sunday, 21 October 2018", nominated: "Johnno the Jack Russell", reason: "Making Richie his bitch" },
    { date: "Sunday, 21 October 2018", nominated: "Richie", reason: "3rd time mate. Shame shame shame" },
    { date: "Sunday, 28 October 2018", nominated: "Kerls", reason: "Laundry Basket to sink piss." },
    { date: "Sunday, 4 November 2018", nominated: "Skip", reason: "Loves the sesh. No sleep." },
    { date: "Sunday, 25 November 2018", nominated: "Skip", reason: "Paid for a $220 taxi from Geelong to Melb while doing fun stuff" },
    { date: "Sunday, 2 December 2018", nominated: "Richie", reason: "Leaving before dark" },
    { date: "Sunday, 2 December 2018", nominated: "Jimmy", reason: "Seeing black man in supermarket and screaming and pointing at him" },
    { date: "Sunday, 9 December 2018", nominated: "Aram", reason: "Waking up with a black eye, sore heaad and bumps all over it after falling onto the corner of a table. Photo?" },
    { date: "Sunday, 6 January 2019", nominated: "Griffo", reason: "Blind drunk. Woke up with black eye and unhappy wife" },
    { date: "Sunday, 6 January 2019", nominated: "Ash", reason: "General pest. Tried to drive ride on mower home." },
    { date: "Sunday, 6 January 2019", nominated: "Richie", reason: "Was called a sex pest and apologised even though he did nothing" },
    { date: "Sunday, 6 January 2019", nominated: "Skip", reason: "Drug free january" },
    { date: "Sunday, 3 February 2019", nominated: "Daz", reason: "Sneaking off for waters at the colts function." },
    { date: "Sunday, 3 March 2019", nominated: "Tucka", reason: "Not wanting to get thrown in the pool at 6am in Bundalong and driving over grumpy blokes lawn as he watched from his camera" },
    { date: "Sunday, 17 March 2019", nominated: "Skip", reason: "3 day festival bender. Sexed a stripper." },
    { date: "Sunday, 7 April 2019", nominated: "Ash", reason: "Throwing a beer on Tucka at the Laurel. Not sure why" },
    { date: "Sunday, 14 April 2019", nominated: "Griffo", reason: "Punched Charlotte amidst Fonzarelli Celebrations" },
    { date: "Sunday, 14 April 2019", nominated: "Daz", reason: "Got blind drunk and bid and won a $550 Collingwood jumper at Boorahman Good Friday auction" },
    { date: "Sunday, 28 April 2019", nominated: "Aram", reason: "Having argument with Troy about the 7-10 day break for the Fonz" },
    { date: "Sunday, 5 May 2019", nominated: "Skip", reason: "Rooting with people in same room. Rooting 2 in one night" },
    { date: "Sunday, 12 May 2019", nominated: "Skip", reason: "Threesome in castle" },
    { date: "Sunday, 26 May 2019", nominated: "Skip", reason: "Rooted a prossie and ate pingers in a park." },
    { date: "Sunday, 2 June 2019", nominated: "Skip", reason: "Shagged bird, grabbed jumper back off girl he lent it to, $60 in pocket. Paid for services, prositute" },
    { date: "Sunday, 9 June 2019", nominated: "Kerls", reason: "Chasing ripper out of camp, bogging car, punch on with family then finishing up seeing the sun rise." },
    { date: "Sunday, 9 June 2019", nominated: "Skip", reason: "Shagging one bird then hopping back into wrong bed in hostel dorm and shagged different girl." },
    { date: "Sunday, 16 June 2019", nominated: "Richie", reason: "Passed out on bus after greening out and being dominated by younger colleague" },
    { date: "Saturday, 27 July 2019", nominated: "Skip", reason: "Crawling through cat door to scrounge around. Rooting in public to whole bar full of viewers, then having a beer with his fans" },
    { date: "Saturday, 27 July 2019", nominated: "Daz", reason: "Having a midday root and getting sprung" },
    { date: "Sunday, 4 August 2019", nominated: "Skip", reason: "Going to dodgy strippers, kissing one bird who turned out to be Banditos bloke sister. Drank vb and smoked darts" },
    { date: "Sunday, 18 August 2019", nominated: "Hank", reason: "Not cashing out and trying to win $600. Eagles got 40 points up, then Tigers win (After the Richie Curse)" },
    { date: "Sunday, 25 August 2019", nominated: "Hank", reason: "Leaving partner to go on bender with Skip. Twisted arm. Very messy" },
    { date: "Sunday, 25 August 2019", nominated: "Ash", reason: "Leaving partner to go on bender with Skip. Twisted arm. Very messy" },
    { date: "Sunday, 1 September 2019", nominated: "Kerls", reason: "Pissed at bundy tav, owners not happy, fell in fire with Kaz. Got Kidney disease" },
    { date: "Sunday, 1 September 2019", nominated: "Skip", reason: "Getting catfished and having girl come over who didn’t look like pics. Went with Brett Heady anyway." },
    { date: "Sunday, 8 September 2019", nominated: "Troy", reason: "Finally paying us the tight ass" },
    { date: "Sunday, 22 September 2019", nominated: "Ash", reason: "Munted up the pub. Telling sanga and kerls the wrong pub 3 times. Finally found him." },
  ],
  leaderboard: [
    { name: "Skip", count: 12 },
    { name: "Richie", count: 4 },
    { name: "Aram / Hank", count: 4 },
    { name: "Ash", count: 4 },
    { name: "Daz", count: 3 },
    { name: "Kerls", count: 3 },
    { name: "Griffo", count: 2 },
    { name: "Tucka", count: 1 },
    { name: "Johnno Jack Russell", count: 1 },
    { name: "JC", count: 1 },
    { name: "Troy", count: 1 },
    { name: "Jimmy", count: 1 },
  ],
  votes: [],
};

export const SHIRT_SEASONS: ShirtSeason[] = [S1718, S1819];

export const getShirtSeason = (slug: string) =>
  SHIRT_SEASONS.find((season) => season.slug === slug);

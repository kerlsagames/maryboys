/** Static club archive: 2026 Airlie Beach trip — Taffy award votes. */

export type TaffyVote = {
  /** Points awarded: 3, 2 or 1. */
  points: number;
  /** Who the vote went to (canonical club nickname, or a wildcard name). */
  target: string;
  /** Why they got it. */
  reason: string;
};

export type TaffyBallot = {
  voter: string;
  votes: TaffyVote[];
};

export type TaffyDay = {
  day: number;
  label: string;
  ballots: TaffyBallot[];
};

export const TAFFY_DAYS: TaffyDay[] = [
  {
    day: 1,
    label: "Day 1",
    ballots: [
      {
        voter: "Ash",
        votes: [
          { points: 3, target: "Tucka", reason: "Double fisting cocktails" },
          { points: 2, target: "Sanga", reason: "Cane toad" },
          { points: 1, target: "Karen", reason: "Karen" },
        ],
      },
      {
        voter: "Tucka",
        votes: [
          { points: 3, target: "Kerls", reason: "Pestering people" },
          { points: 2, target: "Ash", reason: "Sleeping with a lamp" },
          { points: 1, target: "Sanga", reason: "Cane toad" },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "Tucka", reason: "Ordering wrong cocktails" },
          { points: 2, target: "Sanga", reason: "Ripping off people" },
          { points: 3, target: "Ash", reason: "Sleeping with all his items" },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Camo", reason: "For good shot" },
          { points: 2, target: "Sanga", reason: "Cane toad" },
          { points: 3, target: "Kerls", reason: "Wishing there was cards" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 1, target: "Bird at pub", reason: "Bird at pub" },
          { points: 2, target: "Sanga", reason: "Sanga's mate Ryan" },
          { points: 3, target: "Kerls", reason: "Up a hill" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          { points: 1, target: "Kerls", reason: "Making it to sunrise beer" },
          { points: 2, target: "Sanga", reason: "Finding a bag" },
          { points: 3, target: "Aram", reason: "Finishing it" },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 1, target: "Camo", reason: "Finding a cousin" },
          { points: 2, target: "Kerls", reason: "Eyes closed" },
          { points: 3, target: "Aram", reason: "85% of a packet" },
        ],
      },
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Ash", reason: "Telling yahtzee" },
          { points: 2, target: "Sanga", reason: "Cane toad" },
          { points: 3, target: "Aram", reason: "85% packet" },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Skip", reason: "Touching me on the back while I slept" },
          { points: 2, target: "Karen", reason: "Karen" },
          { points: 3, target: "Kerls", reason: "Walking wrong way" },
        ],
      },
    ],
  },
  {
    day: 2,
    label: "Day 2",
    ballots: [
      {
        voter: "Ash",
        votes: [
          { points: 3, target: "Kerls", reason: "Noodles jacket Kerlin" },
          { points: 2, target: "Camo", reason: "One hour monologue at 3am" },
          { points: 1, target: "Griffo", reason: "3 story, being daddy bird and toe line" },
        ],
      },
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Camo", reason: "In good form" },
          { points: 2, target: "Griffo", reason: "In good form" },
          { points: 3, target: "Ash", reason: "Toe" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 3, target: "Griffo", reason: "Licking his mate's tongue" },
          { points: 2, target: "Camo", reason: "In good form" },
          { points: 1, target: "Ash", reason: "Using face washer" },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "Kerls", reason: "Noodles Kerlin" },
          { points: 2, target: "Ash", reason: "Confetti bus" },
          { points: 3, target: "Sanga", reason: "Sanga and Tucka no shows for boat" },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 3, target: "Kerls", reason: "Rolling around in bed" },
          { points: 2, target: "Kerls", reason: "Noodles in water" },
          { points: 1, target: "Griffo", reason: "Talking lots" },
        ],
      },
      {
        voter: "Griffo",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Gay noodle" },
          { points: 2, target: "Camo", reason: "Monologue at night" },
          { points: 3, target: "Kerls", reason: "Being a baby bird" },
        ],
      },
      {
        voter: "Tucka",
        votes: [
          { points: 1, target: "Kerls", reason: "Garlic bread for dinner" },
          { points: 2, target: "Tucka", reason: "Being a public toilet for an hour" },
          { points: 3, target: "Camo", reason: "Falling in love" },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Tucka", reason: "Tried but couldn't make the boat" },
          { points: 2, target: "Sanga", reason: "Missing the boat" },
          { points: 3, target: "Kerls", reason: "Sleeping at Whitehaven" },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Aram", reason: "No idea why" },
          { points: 2, target: "Ash", reason: "Ash" },
          { points: 3, target: "Kerls", reason: "Et toe" },
        ],
      },
    ],
  },
  {
    day: 3,
    label: "Day 3",
    ballots: [
      {
        voter: "Daz",
        votes: [
          { points: 3, target: "Camo", reason: "For things" },
          { points: 2, target: "Ash", reason: "Security breach" },
          { points: 1, target: "Tucka", reason: "Falling in love" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 1, target: "Tucka", reason: "Turning it on" },
          { points: 2, target: "Ash", reason: "Security" },
          { points: 3, target: "Camo", reason: "New girlfriend" },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "Ash", reason: "Came asking for more when he didn't need it" },
          { points: 2, target: "Camo", reason: "Cheating at golf" },
          { points: 3, target: "Tucka", reason: "Saying he's black" },
        ],
      },
      {
        voter: "Tucka",
        votes: [
          { points: 1, target: "Ash", reason: "Not liking bums" },
          { points: 2, target: "Kerls", reason: "Getting kicked out" },
          { points: 3, target: "Camo", reason: "Falling in love" },
        ],
      },
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Ash", reason: "Security" },
          { points: 2, target: "Camo", reason: "Falling in love" },
          { points: 3, target: "Tucka", reason: "Falling in love" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          { points: 1, target: "Camo", reason: "Coming in loved up" },
          { points: 2, target: "Tucka", reason: "Coming in \"we're going to talk so much\"" },
          { points: 3, target: "Ash", reason: "5 lines Sheldrick" },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Tucka", reason: "2026 Tucka" },
          { points: 2, target: "Kerls", reason: "Being Kerls" },
          { points: 3, target: "Ash", reason: "Security" },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 3, target: "Daz", reason: "Tipping women with Dazza money" },
          { points: 2, target: "Ash", reason: "Lel" },
          { points: 1, target: "Kerls", reason: "Eyes shut" },
        ],
      },
      {
        voter: "Ash",
        votes: [
          { points: 1, target: "Skip", reason: "Startled by sleepwalking" },
          { points: 2, target: "Daz", reason: "Legged it up hill" },
          {
            points: 3,
            target: "Kerls",
            reason: "Carrying nothing at golf and shuffling up shoes",
          },
        ],
      },
    ],
  },
  {
    day: 4,
    label: "Day 4",
    ballots: [
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Spilling wine" },
          {
            points: 2,
            target: "Sanga",
            reason: "Looking like he wanted to resign from Maryboys and flee",
          },
          { points: 3, target: "Camo", reason: "For his board game skills" },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 1, target: "Ash", reason: "Staying off it" },
          { points: 2, target: "Tucka", reason: "Leaving early" },
          { points: 3, target: "Aram", reason: "How quickly he signed away first born" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          { points: 1, target: "Camo", reason: "Board game skills" },
          { points: 2, target: "Kerls", reason: "Eating food and trying radish" },
          { points: 3, target: "Aram", reason: "Off to bed but then changed mind" },
        ],
      },
      {
        voter: "Griffo",
        votes: [
          { points: 1, target: "Kerls", reason: "Chucking a tantrum about his satay being taken" },
          { points: 2, target: "Hawthorn", reason: "Spilling his red and blaming me" },
          {
            points: 3,
            target: "Camo",
            reason: "Board game skills. Baby remains good building product etc",
          },
        ],
      },
      {
        voter: "Ash",
        votes: [
          {
            points: 1,
            target: "Camo",
            reason: "Crafty card playing skill and knowing where a 6 fits",
          },
          { points: 2, target: "Griffo", reason: "For being loud" },
          {
            points: 3,
            target: "Daz",
            reason: "High quality staying effort, include tea and sugar",
          },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Spilling red wine" },
          { points: 2, target: "Sanga", reason: "Wanting to leave all day" },
          { points: 3, target: "Daz", reason: "Visiting the fridge 87 times" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          {
            points: 1,
            target: "Boaty's staff",
            reason: "Getting every coffee wrong and giving Aram wrong drink",
          },
          { points: 2, target: "Griffo", reason: "For vaping inside" },
          { points: 3, target: "Camo", reason: "Board game skills" },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Spilling wine" },
          { points: 2, target: "Skip", reason: "Saying nothing up nose then changing mind" },
          { points: 3, target: "Kerls", reason: "Missing satay reaction" },
        ],
      },
    ],
  },
  {
    day: 5,
    label: "Day 5",
    ballots: [
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Aram", reason: "Falling in love with a bug" },
          { points: 2, target: "Ash", reason: "Two rod foul hook" },
          { points: 3, target: "Camo", reason: "Snags in ocean" },
        ],
      },
      {
        voter: "Ash",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Bleeding on towel" },
          {
            points: 2,
            target: "Aram",
            reason: "Forming a genuine connection with Kerlsa is gay",
          },
          { points: 3, target: "Camo", reason: "Jaye grabby Cameron getting ejected" },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "Boat driver", reason: "Changing spots" },
          { points: 2, target: "Camo", reason: "Getting kicked out again" },
          { points: 3, target: "Ash", reason: "Finally catching a decent fish and becoming a man" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 1, target: "Skip", reason: "Taking away music" },
          { points: 2, target: "Griffo", reason: "Tangles" },
          { points: 3, target: "Camo", reason: "Manhandles" },
        ],
      },
      {
        voter: "Aram (2nd card)",
        votes: [
          { points: 1, target: "Griffo", reason: "Tangles" },
          { points: 2, target: "Ash", reason: "Not scooping properly" },
          { points: 3, target: "Kerls", reason: "Giving away thing" },
        ],
      },
      {
        voter: "Griffo",
        votes: [
          { points: 1, target: "Skip", reason: "For not changing music and stealing speaker" },
          { points: 2, target: "Aram", reason: "Sick relationship with a bug" },
          { points: 3, target: "Camo", reason: "Getting snagged on Kaz" },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Kerls", reason: "Kerlsa's gay for not handling k" },
          { points: 2, target: "Camo", reason: "For reasons known" },
          { points: 3, target: "Griffo", reason: "For messing all the lines" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          {
            points: 1,
            target: "Aram",
            reason: "For ease down in quiet dark room and fingering bug",
          },
          { points: 2, target: "Camo", reason: "For being brave and going back to pub" },
          {
            points: 3,
            target: "Griffo",
            reason: "Multiple things. Google to search k for grasshopper",
          },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Aram", reason: "For bug love" },
          { points: 2, target: "Griffo", reason: "Tangled" },
          { points: 3, target: "Ash", reason: "For catching a one eye fish foul hook" },
        ],
      },
    ],
  },
  {
    day: 6,
    label: "Day 6",
    ballots: [
      {
        voter: "Kerls",
        votes: [
          {
            points: 1,
            target: "Hawthorn",
            reason: "Pissing at every school possible and not finding cans in the esky",
          },
          { points: 2, target: "Ash", reason: "Wanting to — baby change table" },
          { points: 3, target: "Skip", reason: "Skip and Aram sending it" },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 1, target: "Griffo", reason: "Finding Aram's wallet in toilet" },
          { points: 2, target: "Kerls", reason: "Constant chit chat during quiet time" },
          {
            points: 3,
            target: "Ash",
            reason: "For tweaking nipples on a dog when he only had to pat it",
          },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Pee stops" },
          { points: 2, target: "Camo", reason: "Pubes to wall at urinal" },
          {
            points: 3,
            target: "Griffo",
            reason: "Having the most awkward comment in regards to condom 😬",
          },
        ],
      },
      {
        voter: "Ash",
        votes: [
          { points: 1, target: "Griffo", reason: "Getting condoms souvenirs" },
          { points: 2, target: "Hawthorn", reason: "Flashing" },
          { points: 3, target: "Skip", reason: "Not enjoying his best meal of the week" },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "Skip", reason: "Switching off on bus" },
          { points: 2, target: "Hawthorn", reason: "Piss stops" },
          { points: 3, target: "Ash", reason: "Closing Aram's nostril" },
        ],
      },
      {
        voter: "Griffo",
        votes: [
          { points: 1, target: "Kerls", reason: "Kerls and Camo were loud" },
          { points: 2, target: "Hawthorn", reason: "Child bladder and not finding esky beers" },
          {
            points: 3,
            target: "Aram",
            reason: "With comment black security cameras don't work and couldn't OD",
          },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Pisses" },
          { points: 2, target: "Griffo", reason: "Tingler Griffin" },
          { points: 3, target: "Skip", reason: "Utter love for the bus" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Best mask (no I don't want it)" },
          { points: 2, target: "Kerls", reason: "Slug" },
          { points: 3, target: "Aram", reason: "Hank being a douche on a boys trip" },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 1, target: "Aram", reason: "For comments" },
          { points: 2, target: "Ash", reason: "For needing a carer" },
          { points: 3, target: "Kerls", reason: "Wearing a M everyday" },
        ],
      },
    ],
  },
  {
    day: 7,
    label: "Day 7",
    ballots: [
      {
        voter: "Ash",
        votes: [
          { points: 1, target: "Skip", reason: "Intimidating Kerlsa into big steak" },
          { points: 2, target: "Kerls", reason: "Winning the fat off" },
          {
            points: 3,
            target: "Hawthorn",
            reason: "Spilling another red all over Aram's steak",
          },
        ],
      },
      {
        voter: "Aram",
        votes: [
          { points: 1, target: "KC's", reason: "KC's" },
          { points: 2, target: "Hawthorn", reason: "Red wine spill" },
          { points: 3, target: "Daz", reason: "Changing my mind on" },
        ],
      },
      {
        voter: "Camo",
        votes: [
          { points: 1, target: "Griffo", reason: "Having fun" },
          { points: 2, target: "Hawthorn", reason: "Line and length throughout whole trip" },
          {
            points: 3,
            target: "Kerls",
            reason: "Starving himself all week and winning steak off",
          },
        ],
      },
      {
        voter: "Hawthorn",
        votes: [
          { points: 1, target: "Daz", reason: "Movie recommendations" },
          { points: 2, target: "Aram", reason: "Complaint about steak" },
          {
            points: 3,
            target: "Skip",
            reason: "Made to look like he should have had nuggets and chips",
          },
        ],
      },
      {
        voter: "Sanga",
        votes: [
          { points: 1, target: "Skip", reason: "Intimidation and made to look silly" },
          { points: 2, target: "Hawthorn", reason: "20,000 puffs on vape" },
          { points: 3, target: "Aram", reason: "Aram" },
        ],
      },
      {
        voter: "Griffo",
        votes: [
          { points: 1, target: "Hawthorn", reason: "Spilling wine" },
          { points: 2, target: "Camo", reason: "Pablo Cameron" },
          { points: 3, target: "Aram", reason: "Cracking shits about steak cooked" },
        ],
      },
      {
        voter: "Daz",
        votes: [
          { points: 1, target: "Tucka", reason: "Sending message saying he wished he was here" },
          { points: 2, target: "Hawthorn", reason: "Red wine jus" },
          { points: 3, target: "Aram", reason: "Tripping over 1 or 2 caps" },
        ],
      },
      {
        voter: "Kerls",
        votes: [
          { points: 1, target: "Skip", reason: "Steak incident" },
          { points: 2, target: "Griffo", reason: "Watching porn" },
          { points: 3, target: "Camo", reason: "Escobar" },
        ],
      },
      {
        voter: "Skip",
        votes: [
          { points: 1, target: "Camo", reason: "Staring" },
          { points: 2, target: "Kerls", reason: "Winning the steak off" },
          { points: 3, target: "Hawthorn", reason: "Red wine" },
        ],
      },
    ],
  },
  { day: 8, label: "Day 8", ballots: [] },
  { day: 9, label: "Day 9", ballots: [] },
];

export type TaffyStanding = { name: string; points: number; votes: number };

/** Tally points for every day up to and including `day`. */
export function taffyStandings(upToDay: number): TaffyStanding[] {
  const tally = new Map<string, TaffyStanding>();
  for (const d of TAFFY_DAYS) {
    if (d.day > upToDay) continue;
    for (const ballot of d.ballots) {
      for (const vote of ballot.votes) {
        const row = tally.get(vote.target) ?? { name: vote.target, points: 0, votes: 0 };
        row.points += vote.points;
        row.votes += 1;
        tally.set(vote.target, row);
      }
    }
  }
  return [...tally.values()].sort(
    (a, b) => b.points - a.points || b.votes - a.votes || a.name.localeCompare(b.name),
  );
}

/** Points awarded on a single day only. */
export function taffyDayTally(day: TaffyDay): TaffyStanding[] {
  const tally = new Map<string, TaffyStanding>();
  for (const ballot of day.ballots) {
    for (const vote of ballot.votes) {
      const row = tally.get(vote.target) ?? { name: vote.target, points: 0, votes: 0 };
      row.points += vote.points;
      row.votes += 1;
      tally.set(vote.target, row);
    }
  }
  return [...tally.values()].sort(
    (a, b) => b.points - a.points || b.votes - a.votes || a.name.localeCompare(b.name),
  );
}

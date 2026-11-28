import { MINISTRY_NAMES, MINISTRY_POSTS, type Ministry, type Post } from '@cabinet/shared';

/**
 * Words and numbers of the single-player desk (milestone 3), taken from the HTML draft.
 * Everything here is fictional. Numbers are starting values for balancing later.
 */

export interface PostInfo {
  name: string;
  /** "Minister of the Army": used in "To:" lines. */
  title: string;
  /** What the ministry brings to a coup. */
  brings: string;
  power: number;
}

export const POSTS: Record<Post, PostInfo> = {
  army: { name: 'Army', title: 'Minister of the Army', brings: 'tanks', power: 3 },
  police: { name: 'Secret Police', title: 'Minister of Secret Police', brings: 'arrests', power: 3 },
  treasury: { name: 'Treasury', title: 'Minister of the Treasury', brings: 'money', power: 2 },
  propaganda: { name: 'Propaganda', title: 'Minister of Propaganda', brings: 'public opinion', power: 2 },
};

/** A ministry's name, title and coup power; merged ministries add up their posts. */
export function ministryInfo(m: Ministry): PostInfo {
  const posts = MINISTRY_POSTS[m];
  if (posts.length === 1) return POSTS[posts[0]];
  return {
    name: MINISTRY_NAMES[m],
    title: `Minister of ${MINISTRY_NAMES[m]}`,
    brings: posts.map((p) => POSTS[p].brings).join(' and '),
    power: posts.reduce((sum, p) => sum + POSTS[p].power, 0),
  };
}

export interface StampChoice {
  label: string;
  /** What happens, shown before and after stamping. */
  effect: string;
  money?: number;
  suspicion?: number;
}

export interface ReportCard {
  from: string;
  /** Weeks until it expires and the default happens. */
  due: number;
  body: string;
  note?: string;
  choices: StampChoice[];
}

export const REPORTS: ReportCard[] = [
  {
    from: 'Governor of Kolm province',
    due: 3,
    body: 'The village of Kolm refuses to pay the grain tax. The villagers say there is no grain. Our statistics say there is a record harvest.',
    note: 'Pencilled in the margin: a clerk offers to "lose" the file for 80.',
    choices: [
      { label: 'SEND TANKS', effect: 'Unrest +3 · the Leader is pleased' },
      { label: 'SEND A LETTER', effect: 'Nothing happens, slowly' },
      { label: 'LOSE THE FILE', effect: '+80 to your ledger · a trace is left', money: 80 },
    ],
  },
  {
    from: 'Ministry of Statues (copy to all ministries)',
    due: 6,
    body: 'Request for 2,000 to build a statue of the Great Leader. The previous statue is of the previous Great Leader.',
    choices: [
      { label: 'APPROVED', effect: 'The Leader is pleased · suspicion -3', suspicion: -3 },
      { label: 'MELT THE OLD ONE', effect: 'The old Leader remembers' },
      { label: 'REJECTED', effect: 'The Leader notices · suspicion +5', suspicion: 5 },
    ],
  },
  {
    from: 'Anonymous (very loyal) citizen',
    due: 8,
    body: 'The Minister of Propaganda was seen smiling during the national anthem. The smile did not look patriotic.',
    choices: [
      { label: 'FORWARD TO POLICE', effect: 'Propaganda is investigated' },
      { label: 'KEEP IT', effect: 'You now have leverage on Propaganda' },
      { label: 'BURN IT', effect: 'Propaganda owes you a favour' },
    ],
  },
  {
    from: 'Office of the Great Leader',
    due: 4,
    body: 'The Great Leader requests 300 tanks for the birthday parade. The army has 212 tanks.',
    note: 'Cardboard tanks cost 5 each.',
    choices: [
      { label: 'CARDBOARD TANKS', effect: '+40 to your ledger · risky', money: 40 },
      { label: 'ALL 212 TANKS', effect: 'No tanks at the borders for a month' },
      { label: 'A SMALLER PARADE', effect: 'Suspicion +5', suspicion: 5 },
    ],
  },
  {
    from: 'Ministry of Weather',
    due: 5,
    body: "It rained during the Leader's speech. The Ministry of Weather blames artillery practice.",
    choices: [
      { label: 'ADMIT IT', effect: 'Suspicion +2', suspicion: 2 },
      { label: 'BLAME THE CLOUDS', effect: 'The clouds are arrested' },
      { label: 'BLAME WEATHER', effect: 'The Weather minister is nervous' },
    ],
  },
];

export interface PhoneLine {
  name: string;
  kind: string;
  messages: { who: string; text: string }[];
}

/** Index of the conspiracy group in the phone's lines. */
export const PARTY_LINE = 3;

/**
 * The phone lines at the start, with the real names: the cabinet line, a private line from
 * another minister, an unknown number and the conspiracy group.
 */
export function startingLines(others: string[], leader: string): PhoneLine[] {
  const [a = leader, b = a, c = b] = others;
  return [
    {
      name: 'CABINET LINE', kind: 'public · everyone', messages: [
        { who: a, text: 'Budget meeting moved to Tuesday. Sorry, to Leaderday.' },
        { who: leader, text: 'I am watching all of you. Lovingly.' },
      ],
    },
    {
      name: b, kind: 'private', messages: [
        { who: b, text: 'Are you free tonight?' },
        { who: b, text: 'I have files. You have tanks.' },
      ],
    },
    { name: 'UNKNOWN NUMBER', kind: 'private · untraced', messages: [{ who: '???', text: 'We need to talk. Not on this line.' }] },
    {
      name: '"BIRTHDAY PARTY"', kind: 'group · conspiracy', messages: [
        { who: c, text: 'The cake needs 2 more ingredients.' },
        { who: a, text: 'I can bring the money. Who brings the tanks?' },
      ],
    },
  ];
}

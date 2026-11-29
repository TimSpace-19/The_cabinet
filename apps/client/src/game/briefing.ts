import { MINISTRY_POSTS, SCORE_PER_WEEK_AS_COMRADE, SCORE_PER_WEEK_AS_LEADER, ministryInfo, type Ministry, type Post, type Role } from '@cabinet/shared';

/**
 * The sealed orders every player finds on their desk: who you are, how to win, what your
 * ministry is good for, and what can go wrong. Short on purpose: it is read in a minute.
 */

export interface Briefing {
  title: string;
  /** Left column: goal, score and dangers. */
  left: [string, string][];
  /** Right column: your ministry and your desk. */
  right: [string, string][];
}

const TIPS: Record<Post, string> = {
  army: 'Tanks win coups: you bring the most power. Divisions in the capital add more, but make the Leader nervous. Rehearsing the parade calms them.',
  police: "Tap a minister's phone to hear their private lines and plots. Files on ministers let you blackmail them. You alone see the real mood.",
  treasury: 'Money buys loyalty: bribe ministers so they join your coup. Skimming fills your pockets but leaves traces. Printing money makes bread queues.',
  propaganda: 'You decide what is true. Raising the election result calms the Leader. Smear rivals on the front page. Paid articles pay well.',
};

const DESK: [string, string] = [
  'YOUR DESK',
  'REPORTS: stamp a choice before they expire. TELEPHONE: chat, invitations to coups. MACHINE: your ministry. DRAWER: coup plan, dirty deals, Swiss account. WALL CHART: every number you may see.',
];

export function briefingFor(role: Role): Briefing {
  if (role === 'leader') {
    return {
      title: 'TO THE GREAT LEADER',
      left: [
        ['YOUR GOAL', `Stay in power. Every week on the throne is worth ${SCORE_PER_WEEK_AS_LEADER} points, plus your Swiss account. Everyone else wants your chair.`],
        ['YOUR POWER', 'The red seal holds your political capital. AUDIT a minister with 4+ traces: off to the camp, and you take a third of their money. PURGE the dangerous. FREEZE a corrupt Swiss account.'],
        ['YOUR EYES', "Informants say who looks CALM, NERVOUS or SHIFTY, often wrongly. Rumours of 'parties' reach your phone. Listen to who reports plots."],
      ],
      right: [
        ['BEWARE', 'A successful coup loots the palace: all the cash in your safe and a quarter of your Swiss account. Repeating an order soon costs double. A loyalty oath and election results of 200%+ add to your defence.'],
        ['YOUR DESK', 'DECREE BOOK: write up to 3 decrees every half year; THE DAILY TRUTH prints them for everyone. MEDALS: pin them on loyal ministers for more defence. MIRROR: admire yourself, once a month, for +1 capital. The rest works like any minister\'s desk.'],
      ],
    };
  }
  const m = role as Ministry;
  const info = ministryInfo(m);
  const posts = MINISTRY_POSTS[m];
  // Two merged ministries keep only the first sentence of each tip, so the letter fits.
  const tips = posts.length > 1 ? posts.map((p) => TIPS[p].split('. ')[0] + '.').join(' ') : TIPS[posts[0]];
  return {
    title: `TO THE ${info.title.toUpperCase()}`,
    left: [
      ['YOUR GOAL', `Get rich, or take the throne. Score: your Swiss account + ${SCORE_PER_WEEK_AS_LEADER} for each week you rule.`],
      ['HOW TO RULE', `Plot a coup in the DRAWER: invite ministers, count down 6 weeks. You bring ${info.brings} (+${info.power}). Win: joiners share the loot and earn ${SCORE_PER_WEEK_AS_COMRADE} a week. Pretenders fight for the Leader.`],
      ['DANGERS', 'Shady deals leave TRACES: with 4+ an audit sends you to the labour camp, takes a third of your cash and your skim back from Zurich. At 85% SUSPICION you are purged.'],
    ],
    right: [
      [`YOUR MINISTRY: ${info.name.toUpperCase()}`, tips],
      DESK,
    ],
  };
}

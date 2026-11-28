import type { Post } from '../art/objects';
import { PARTY_LINE } from './content';
import type { Game, Minister } from './game';

/**
 * Everything you can do from the ministry machine, the drawer and the capital seal.
 * Each action changes the game and returns the message shown afterwards.
 */

export interface Action {
  name: string;
  effect: string;
  /** Shady actions are drawn in red. */
  shady: boolean;
  /** Actions with a target ask which minister first. */
  target?: boolean;
  run: (g: Game, target?: Minister) => string;
}

export interface Management {
  title: string;
  hint: string;
  meters: (g: Game) => [string, string][];
  actions: Action[];
}

const thin = 'Your ledger is too thin';
const randomMinister = (g: Game) => g.otherMinisters[Math.floor(Math.random() * g.otherMinisters.length)].name;

export const MANAGEMENT: Record<Post, Management> = {
  army: {
    title: 'ARMY MANAGEMENT',
    hint: 'Tanks are what take the palace. Move them carefully: every move is seen by someone.',
    meters: (g) => {
      const m = g.ministries.army;
      return [['TANKS', String(m.tanks)], ['LOYALTY', `${m.loyalty}%`], ['IN CAPITAL', `${m.divisions} OF 3`], ['PARADE', `${m.parade}%`]];
    },
    actions: [
      {
        name: 'Move a division to the capital', effect: 'Coup strength +1 · suspicion +12', shady: true,
        run: (g) => {
          const m = g.ministries.army;
          if (m.divisions >= 3) return 'All divisions are already in the capital';
          m.divisions++;
          g.suspect(12);
          return "Tank tracks appear on the capital's main street";
        },
      },
      {
        name: 'Pay the officers yourself', effect: '-100 from your ledger · loyalty +8', shady: false,
        run: (g) => {
          if (g.ledger < 100) return thin;
          g.money(-100, 'officers\' "bonus"');
          g.ministries.army.loyalty = Math.min(100, g.ministries.army.loyalty + 8);
          return 'The officers salute a little more warmly';
        },
      },
      {
        name: 'Sell a tank for scrap', effect: '+80 to your ledger · a trace is left', shady: true,
        run: (g) => {
          const m = g.ministries.army;
          m.tanks--;
          g.money(80, 'tank sold for scrap');
          g.trace(1);
          return `Tank ${300 + m.tanks} never existed`;
        },
      },
      {
        name: 'Rehearse the parade', effect: 'Suspicion -6 · parade readiness +20', shady: false,
        run: (g) => {
          g.ministries.army.parade = Math.min(100, g.ministries.army.parade + 20);
          g.suspect(-6);
          return 'The Leader watches from the balcony, pleased';
        },
      },
    ],
  },

  police: {
    title: 'SECRET POLICE MANAGEMENT',
    hint: 'You know everything. Decide what the Leader is allowed to know.',
    meters: (g) => {
      const m = g.ministries.police;
      return [['FILES', String(m.files)], ['TAPPED', String(m.tapped)], ['ARRESTS', String(m.arrests)], ['REAL MOOD', `${m.realMood}%`]];
    },
    actions: [
      {
        name: 'Tap the "Birthday party" line', effect: 'You will hear the conspiracy group', shady: false,
        run: (g) => {
          g.ministries.police.tapped++;
          g.say(PARTY_LINE, 'sys', '· a faint click ·');
          return 'Headphones on. The cake is not a cake';
        },
      },
      {
        name: 'Open a file on a minister', effect: 'Leverage for blackmail later', shady: false,
        run: (g) => {
          const t = randomMinister(g);
          g.files[t] = true;
          g.ministries.police.files++;
          return `New file: ${t} keeps a goat in the ministry`;
        },
      },
      {
        name: 'Lose a file for a fee', effect: '+120 to your ledger · a trace is left', shady: true,
        run: (g) => {
          const m = g.ministries.police;
          if (m.files < 1) return 'No files left to lose';
          m.files--;
          g.money(120, 'a file was "lost"');
          g.trace(1);
          return 'The archive is suddenly lighter';
        },
      },
      {
        name: 'Report the real mood to the Leader', effect: 'Honest. Dangerous. Suspicion +8', shady: false,
        run: (g) => {
          g.suspect(8);
          return `The Leader hears "${g.ministries.police.realMood}%" and goes quiet`;
        },
      },
    ],
  },

  treasury: {
    title: 'TREASURY MANAGEMENT',
    hint: 'Money buys loyalty, tanks and silence. Everyone wants some of yours.',
    meters: (g) => {
      const m = g.ministries.treasury;
      return [['BUDGET', m.budget.toLocaleString('en')], ['INFLATION', `${m.inflation}%`], ['PRINTED', String(m.printed)]];
    },
    actions: [
      {
        name: 'Print money', effect: 'Budget +1,000 · inflation +4%', shady: false,
        run: (g) => {
          const m = g.ministries.treasury;
          m.budget += 1000;
          m.printed++;
          m.inflation += 4;
          return 'The press runs all night. Bread costs more tomorrow';
        },
      },
      {
        name: 'Skim the budget', effect: '+200 to your ledger · two traces', shady: true,
        run: (g) => {
          g.ministries.treasury.budget -= 200;
          g.money(200, 'budget "rounding"');
          g.trace(2);
          return 'A rounding error, officially';
        },
      },
      {
        name: 'Fund a new palace wing', effect: 'Budget -1,500 · suspicion -10', shady: false,
        run: (g) => {
          g.ministries.treasury.budget -= 1500;
          g.suspect(-10);
          return 'The Leader loves the new golden toilet';
        },
      },
      {
        name: 'Cook the books', effect: '-50 from your ledger · traces -2', shady: true,
        run: (g) => {
          if (g.ledger < 50) return thin;
          g.money(-50, "accountant's fee");
          g.trace(-2);
          return 'The numbers now add up. Somehow';
        },
      },
    ],
  },

  propaganda: {
    title: 'PROPAGANDA MANAGEMENT',
    hint: 'You decide what is true today. The election result must only go up.',
    meters: (g) => {
      const m = g.ministries.propaganda;
      return [['MOOD', `${m.mood}%`], ['ELECTION', `${m.election}%`], ['HEADLINE', m.headline]];
    },
    actions: [
      {
        name: 'Headline: "Record harvest!"', effect: 'Official mood +0.1%', shady: false,
        run: (g) => {
          const m = g.ministries.propaganda;
          m.headline = 'RECORD HARVEST!';
          m.mood = Math.round((m.mood + 0.1) * 10) / 10;
          return 'Nobody has seen the harvest. Everyone celebrates it';
        },
      },
      {
        name: 'Headline: something true', effect: 'Real mood +5 · suspicion +10', shady: false,
        run: (g) => {
          g.ministries.propaganda.headline = 'SOMETHING TRUE';
          g.ministries.police.realMood += 5;
          g.suspect(10);
          return 'People read it twice. So does the Leader';
        },
      },
      {
        name: 'Raise the election result', effect: 'Suspicion -8', shady: false,
        run: (g) => {
          const m = g.ministries.propaganda;
          m.election += Math.floor(30 + Math.random() * 60);
          g.suspect(-8);
          return `The Leader won with ${m.election}%. No explanation needed`;
        },
      },
      {
        name: 'Publish a paid article', effect: '+150 to your ledger · a trace is left', shady: true,
        run: (g) => {
          g.money(150, 'paid article');
          g.trace(1);
          return '"The finest cement in the nation" says a grateful contractor';
        },
      },
      {
        name: 'Smear a minister', effect: 'Their next coup gets harder', shady: true,
        run: (g) => `Front page: ${randomMinister(g)} was seen smiling during the anthem`,
      },
    ],
  },
};

export const DIRTY_DEALS: Action[] = [
  {
    name: 'Bribe a minister', effect: '-150 · more likely to join your coup', shady: true, target: true,
    run: (g, t) => {
      if (g.ledger < 150) return thin;
      g.money(-150, `envelope for ${t}`);
      g.favours[t!] = true;
      return `${t} accepts the envelope. ${t} owes you`;
    },
  },
  {
    name: 'Blackmail a minister', effect: 'Needs a file · they join, but hate you', shady: true, target: true,
    run: (g, t) => {
      if (!g.files[t!]) return `You have no file on ${t}. Ask the Secret Police`;
      g.favours[t!] = 'forced';
      return `${t} reads the file and goes pale`;
    },
  },
  {
    name: 'Spread a rumour', effect: 'Free · they look suspicious to the Leader', shady: true, target: true,
    run: (_g, t) => `Rumour: ${t} has a suitcase packed`,
  },
  {
    name: 'Tip off the Great Leader', effect: '+200 · suspicion -20 · betray the plotters', shady: true,
    run: (g) => {
      g.money(200, 'reward for loyalty');
      g.suspect(-20);
      if (g.coup) {
        g.coup = null;
        g.say(PARTY_LINE, 'sys', '· the line goes dead ·');
      }
      return 'The Leader thanks you. Someone will disappear tonight';
    },
  },
  {
    name: 'Hide your traces', effect: '-100 · traces -2', shady: false,
    run: (g) => {
      if (g.ledger < 100) return thin;
      g.money(-100, 'shredder rental');
      g.trace(-2);
      return 'The shredder works overtime';
    },
  },
  {
    name: 'Move money abroad', effect: '-10% fee · safe even if you are purged', shady: false,
    run: (g) => {
      if (g.moneyAbroad) return 'Your money is already abroad';
      g.money(-Math.round(g.ledger * 0.1), 'transfer fee');
      g.moneyAbroad = true;
      return 'Your money now lives in a quiet mountain bank';
    },
  },
];

export interface Order {
  name: string;
  cost: number;
  result: string;
}

/** The Great Leader's orders, paid with political capital. */
export const ORDERS: Order[] = [
  { name: 'AUDIT A MINISTER', cost: 2, result: 'Traces of corruption found in the Treasury.' },
  { name: 'RESHUFFLE', cost: 5, result: 'The Army minister is now Minister of Weather.' },
  { name: 'PURGE', cost: 9, result: 'A minister leaves for the labour camp. 2 months.' },
  { name: 'LOYALTY OATH', cost: 3, result: 'Everyone swears. Nobody means it.' },
];

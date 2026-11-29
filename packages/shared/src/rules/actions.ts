import type { Post } from '../posts';
import type { MinistryStats } from './view';
import type { PlayerState, World } from './world';

/**
 * Everything you can do from the ministry machine, the drawer and the capital seal.
 * Each action changes the world and returns the message shown to whoever did it.
 */

export interface Action {
  name: string;
  effect: string;
  /** Shady actions are drawn in red. */
  shady: boolean;
  /** Actions aimed at another minister show a button per minister. */
  target?: boolean;
  /** Weeks before you can do it again (default 1). Money makers wait longer. */
  wait?: number;
  run: (w: World, me: PlayerState, target?: PlayerState) => string;
}

export interface Management<P extends Post> {
  title: string;
  hint: string;
  meters: (m: MinistryStats[P]) => [string, string][];
  actions: Action[];
}

const thin = 'Your ledger is too thin';

export const MANAGEMENT: { [P in Post]: Management<P> } = {
  army: {
    title: 'ARMY MANAGEMENT',
    hint: 'Tanks are what take the palace. Move them carefully: every move is seen by someone.',
    meters: (m) => [['TANKS', String(m.tanks)], ['LOYALTY', `${m.loyalty}%`], ['IN CAPITAL', `${m.divisions} OF 3`], ['PARADE', `${m.parade}%`]],
    actions: [
      {
        name: 'Move a division to the capital', wait: 2, effect: 'Coup strength +1 · suspicion +12', shady: true,
        run: (w, me) => {
          const m = w.ministries.army;
          if (m.divisions >= 3) return w.refuse('All divisions are already in the capital');
          m.divisions++;
          w.suspect(me, 12);
          return "Tank tracks appear on the capital's main street";
        },
      },
      {
        name: 'Pay the officers yourself', effect: '-100 from your ledger · loyalty +8', shady: false,
        run: (w, me) => {
          if (me.ledger < 100) return w.refuse(thin);
          w.money(me, -100, 'officers\' "bonus"');
          w.ministries.army.loyalty = Math.min(100, w.ministries.army.loyalty + 8);
          return 'The officers salute a little more warmly';
        },
      },
      {
        name: 'Sell a tank for scrap', wait: 3, effect: '+80 to your ledger · a trace is left', shady: true,
        run: (w, me) => {
          const m = w.ministries.army;
          m.tanks--;
          w.money(me, 80, 'tank sold for scrap');
          w.trace(me, 1);
          return `Tank ${300 + m.tanks} never existed`;
        },
      },
      {
        name: 'Rehearse the parade', effect: 'Suspicion -6 (less if repeated) · parade +20', shady: false,
        run: (w, me) => {
          w.ministries.army.parade = Math.min(100, w.ministries.army.parade + 20);
          if (w.ministries.army.divisions > 1) w.ministries.army.divisions--;
          const calm = w.fading(me, 'calm:parade', 6);
          w.suspect(me, -calm);
          return `The Leader watches from the balcony${calm ? `, pleased. Suspicion -${calm}` : ', bored'}. One division goes home`;
        },
      },
    ],
  },

  police: {
    title: 'SECRET POLICE MANAGEMENT',
    hint: 'You know everything. Decide what the Leader is allowed to know.',
    meters: (m) => [['FILES', String(m.files)], ['TAPPED', String(m.tapped)], ['ARRESTS', String(m.arrests)], ['REAL MOOD', `${m.realMood}%`]],
    actions: [
      {
        name: "Tap a minister's phone", effect: 'Hear their private lines and parties', shady: false, target: true,
        run: (w, me, t) => {
          me.tapping = t!.id;
          w.ministries.police.tapped++;
          return `Headphones on. You are listening to ${t!.name}`;
        },
      },
      {
        name: 'Open a file on a minister', effect: 'Leverage for blackmail later', shady: false, target: true,
        run: (w, me, t) => {
          me.files.add(t!.id);
          w.ministries.police.files++;
          return `New file: ${t!.name} keeps a goat in the ministry`;
        },
      },
      {
        name: 'Lose a file for a fee', wait: 3, effect: '+120 to your ledger · a trace is left', shady: true,
        run: (w, me) => {
          const m = w.ministries.police;
          if (m.files < 1) return w.refuse('No files left to lose');
          m.files--;
          w.money(me, 120, 'a file was "lost"');
          w.trace(me, 1);
          return 'The archive is suddenly lighter';
        },
      },
      {
        name: 'Report the real mood to the Leader', effect: 'Honest. Dangerous. Suspicion +8', shady: false,
        run: (w, me) => {
          w.suspect(me, 8);
          const leader = w.leader;
          if (leader) w.notice(leader, `${me.name} reports the real mood of the people: ${w.ministries.police.realMood}%.`);
          return `The Leader hears "${w.ministries.police.realMood}%" and goes quiet`;
        },
      },
    ],
  },

  treasury: {
    title: 'TREASURY MANAGEMENT',
    hint: 'Money buys loyalty, tanks and silence. Everyone wants some of yours.',
    meters: (m) => [['BUDGET', m.budget.toLocaleString('en')], ['INFLATION', `${m.inflation}%`], ['PRINTED', String(m.printed)]],
    actions: [
      {
        name: 'Print money', wait: 2, effect: 'Budget +1,000 · inflation +4%', shady: false,
        run: (w) => {
          const m = w.ministries.treasury;
          m.budget += 1000;
          m.printed++;
          m.inflation += 4;
          return 'The press runs all night. Bread costs more tomorrow';
        },
      },
      {
        name: 'Skim the budget', wait: 3, effect: '+200 to your ledger · two traces', shady: true,
        run: (w, me) => {
          w.ministries.treasury.budget -= 200;
          w.money(me, 200, 'budget "rounding"');
          w.trace(me, 2);
          return 'A rounding error, officially';
        },
      },
      {
        name: 'Fund a new palace wing', wait: 2, effect: 'Budget -1,500 · suspicion -10 (less if repeated)', shady: false,
        run: (w, me) => {
          if (w.ministries.treasury.budget < 1500) return w.refuse('The budget is too thin. Print some money');
          w.ministries.treasury.budget -= 1500;
          const calm = w.fading(me, 'calm:wing', 10);
          w.suspect(me, -calm);
          return calm ? `The Leader loves the new golden toilet. Suspicion -${calm}` : 'Another golden toilet. The Leader yawns';
        },
      },
      {
        name: 'Cook the books', effect: '-50 · traces -2 (less if repeated)', shady: true,
        run: (w, me) => {
          if (me.ledger < 50) return w.refuse(thin);
          w.money(me, -50, "accountant's fee");
          const clean = w.fading(me, 'clean:books', 2);
          w.trace(me, -clean);
          return clean ? `The numbers now add up. Somehow. Traces -${clean}` : 'The accountant shrugs. The books are already cooked';
        },
      },
    ],
  },

  propaganda: {
    title: 'PROPAGANDA MANAGEMENT',
    hint: 'You decide what is true today. The election result must only go up.',
    meters: (m) => [['MOOD', `${m.mood}%`], ['ELECTION', `${m.election}%`], ['HEADLINE', m.headline]],
    actions: [
      {
        name: 'Headline: "Record harvest!"', effect: 'Official mood +0.1%', shady: false,
        run: (w) => {
          const m = w.ministries.propaganda;
          m.headline = 'RECORD HARVEST!';
          m.mood = Math.round((m.mood + 0.1) * 10) / 10;
          return 'Nobody has seen the harvest. Everyone celebrates it';
        },
      },
      {
        name: 'Headline: something true', effect: 'Real mood +5 · suspicion +10', shady: false,
        run: (w, me) => {
          w.ministries.propaganda.headline = 'SOMETHING TRUE';
          w.ministries.police.realMood += 5;
          w.suspect(me, 10);
          return 'People read it twice. So does the Leader';
        },
      },
      {
        name: 'Raise the election result', wait: 2, effect: 'Suspicion -8 (less if repeated)', shady: false,
        run: (w, me) => {
          const m = w.ministries.propaganda;
          m.election += 30 + Math.floor(Math.random() * 60);
          const calm = w.fading(me, 'calm:election', 8);
          w.suspect(me, -calm);
          return `The Leader won with ${m.election}%. No explanation needed${calm ? `. Suspicion -${calm}` : '. Nobody is impressed any more'}`;
        },
      },
      {
        name: 'Publish a paid article', wait: 3, effect: '+150 to your ledger · a trace is left', shady: true,
        run: (w, me) => {
          w.money(me, 150, 'paid article');
          w.trace(me, 1);
          return '"The finest cement in the nation" says a grateful contractor';
        },
      },
      {
        name: 'Smear a minister', wait: 2, effect: 'Their suspicion +8', shady: true, target: true,
        run: (w, _me, t) => {
          w.suspect(t!, 8);
          w.notice('all', `Front page: ${t!.name} was seen smiling during the anthem.`);
          return `${t!.name} is on the front page`;
        },
      },
    ],
  },
};

export const DIRTY_DEALS: Action[] = [
  {
    name: 'Bribe a minister', wait: 2, effect: '-150 · more likely to join your coup', shady: true, target: true,
    run: (w, me, t) => {
      if (me.ledger < 150) return w.refuse(thin);
      w.money(me, -150, `envelope for ${t!.name}`);
      w.money(t!, 150, `envelope from ${me.name}`);
      me.favours[t!.id] = 'owes';
      w.notice(t!, `${me.name} slipped you an envelope: 150. You owe them.`);
      return `${t!.name} accepts the envelope. ${t!.name} owes you`;
    },
  },
  {
    name: 'Blackmail a minister', effect: 'Needs a file · they must not refuse', shady: true, target: true,
    run: (w, me, t) => {
      if (!me.files.has(t!.id)) return w.refuse(`You have no file on ${t!.name}. Ask the Secret Police`);
      me.favours[t!.id] = 'forced';
      w.notice(t!, `${me.name} has a file on you. They will remember if you refuse them.`);
      return `${t!.name} reads the file and goes pale`;
    },
  },
  {
    name: 'Spread a rumour', wait: 2, effect: 'Free · their suspicion +5', shady: true, target: true,
    run: (w, _me, t) => {
      w.suspect(t!, 5);
      return `Rumour: ${t!.name} has a suitcase packed`;
    },
  },
  {
    name: 'Tip off the Great Leader', wait: 4, effect: '+200 · suspicion -20 · betray the plotters', shady: true,
    run: (w, me) => {
      const leader = w.leader;
      if (!leader || leader === me) return w.refuse('');
      const told = w.tipOff(me);
      if (!told.length) return w.refuse('You know of no plot to betray. Yet');
      w.money(me, 200, 'reward for loyalty');
      w.suspect(me, -20);
      w.notice(leader, `${me.name} whispers: a coup by ${told.join('; ')}.`);
      return 'The Leader thanks you. Someone will disappear tonight';
    },
  },
  {
    name: 'Hide your traces', wait: 2, effect: '-100 · traces -2 (less if repeated)', shady: false,
    run: (w, me) => {
      if (me.ledger < 100) return w.refuse(thin);
      w.money(me, -100, 'shredder rental');
      const clean = w.fading(me, 'clean:shred', 2);
      w.trace(me, -clean);
      return clean ? `The shredder works overtime. Traces -${clean}` : "The shredder is jammed with last week's papers";
    },
  },
  {
    name: 'Move money abroad', effect: 'Moves your money at home · -10% fee · safe from the camp', shady: false,
    run: (w, me) => {
      const home = w.home(me);
      if (home <= 0) return w.refuse('No money at home to move');
      const fee = Math.round(home * 0.1);
      w.money(me, -fee, 'transfer fee');
      me.abroad = me.ledger;
      return `${home - fee} now live in a quiet mountain bank`;
    },
  },
];

export interface Order {
  name: string;
  cost: number;
  effect: string;
  /** Aimed at a minister (reshuffle needs two). */
  target: boolean;
}

/** The Great Leader's orders, paid with political capital. */
export const ORDERS: Order[] = [
  { name: 'AUDIT A MINISTER', cost: 2, effect: '4+ traces: camp, you take a third', target: true },
  { name: 'RESHUFFLE', cost: 5, effect: 'Two ministers swap ministries', target: true },
  { name: 'PURGE', cost: 9, effect: 'Camp: 1 or 2 months (+3)', target: true },
  { name: 'LOYALTY OATH', cost: 3, effect: 'Your defence +2 for 8 weeks', target: false },
];

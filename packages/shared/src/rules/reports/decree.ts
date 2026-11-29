import type { ReportCard } from './types';

/**
 * Cards that only arrive after THE DAILY TRUTH prints the Leader's decrees: a ministry has
 * to carry one out. {decree} is the decree's title. Two per ministry; they never reach the
 * Leader. (Police cards never name the Army; Propaganda cards never name the Treasury.)
 */
export const DECREE_CARDS: ReportCard[] = [
  {
    id: 'army.decree.drill',
    desk: 'army',
    only: 'decree',
    from: 'Parade Ground Command',
    due: 4,
    body: 'The new decree "{decree}" must be drilled into every regiment by Friday. The sergeants ask how.',
    choices: [
      { label: 'DRILL HARD', flavour: 'The soldiers chant it in their sleep', effects: { nation: { parade: 8 }, suspicion: -2 } },
      { label: 'DRILL GENTLY', flavour: 'The soldiers like you for it', effects: { nation: { loyalty: 3 } } },
      { label: 'FORGET IT', effects: { suspicion: 4 } },
    ],
    otherwise: 2,
  },
  {
    id: 'army.decree.tanks',
    desk: 'army',
    only: 'decree',
    from: '3rd Tank Division',
    due: 4,
    body: 'The tank crews want to know whether "{decree}" also applies to tanks.',
    choices: [
      { label: 'YES, PAINT IT ON', flavour: 'Every turret now carries the decree', effects: { suspicion: -3, nation: { tanks: -5 } } },
      { label: 'ONLY HUMANS', flavour: 'The tanks are relieved', effects: { nation: { loyalty: 2 } } },
      { label: 'ASK THE LEADER', flavour: 'You look slow', effects: { suspicion: 2 } },
    ],
    otherwise: 1,
  },
  {
    id: 'police.decree.enforce',
    desk: 'police',
    only: 'decree',
    from: 'Duty Officer, Room 212',
    due: 4,
    body: '"{decree}" is now the law. Officers ask whom to arrest first.',
    choices: [
      { label: 'ARREST THE LAZY', flavour: 'There are many', effects: { nation: { realMood: -4 }, suspicion: -3 } },
      { label: 'ARREST THE TREASURY', flavour: 'Just to be safe', effects: { on: { post: 'treasury', suspicion: 6 } } },
      { label: 'LOOK AWAY', effects: { suspicion: 4 } },
    ],
    otherwise: 2,
  },
  {
    id: 'police.decree.jokes',
    desk: 'police',
    only: 'decree',
    from: 'Network of Informers',
    due: 4,
    body: 'Citizens are whispering jokes about "{decree}". Some of them are quite good.',
    choices: [
      { label: 'FILE THE JOKES', flavour: 'Propaganda told the first one', effects: { on: { post: 'propaganda', file: true } } },
      { label: 'LAUGH ALONG', effects: { nation: { realMood: 3 }, suspicion: 3 } },
      { label: 'PUNISH JOKERS', effects: { nation: { realMood: -3 }, suspicion: -2 } },
    ],
    otherwise: 1,
  },
  {
    id: 'treasury.decree.cost',
    desk: 'treasury',
    only: 'decree',
    from: 'State Accountants',
    due: 4,
    body: 'Carrying out "{decree}" will cost money nobody has. The accountants want a line in the budget.',
    choices: [
      { label: 'PAY FROM BUDGET', flavour: 'Loyal and expensive', effects: { nation: { budget: -300 }, suspicion: -3 } },
      { label: 'PRINT MONEY', effects: { nation: { inflation: 2 } } },
      { label: 'SKIM A LITTLE', flavour: 'Nobody checks decree money', effects: { money: 60 } },
    ],
    otherwise: 1,
  },
  {
    id: 'treasury.decree.fine',
    desk: 'treasury',
    only: 'decree',
    from: 'Office of Fines',
    due: 4,
    body: 'A citizen was fined for breaking "{decree}". He paid in potatoes.',
    choices: [
      { label: 'KEEP POTATOES', flavour: 'Dinner is sorted', effects: { money: 40 } },
      { label: 'INTO THE BUDGET', flavour: 'The state is richer by one sack', effects: { nation: { budget: 100 } } },
      { label: 'GIVE THEM BACK', flavour: 'Soft', effects: { suspicion: 3 } },
    ],
    otherwise: 1,
  },
  {
    id: 'propaganda.decree.poster',
    desk: 'propaganda',
    only: 'decree',
    from: 'State Poster Studio',
    due: 4,
    body: 'We are printing a poster for "{decree}". The artist asks: heroic, or very heroic?',
    choices: [
      { label: 'VERY HEROIC', flavour: 'Twelve flags and a sunrise', effects: { suspicion: -3, nation: { realMood: -2 } } },
      { label: 'HEROIC', flavour: 'Eleven flags', effects: {} },
      { label: 'MAKE IT FUNNY', flavour: 'The people love it. The Leader does not', effects: { suspicion: 5, nation: { realMood: 4 } } },
    ],
    otherwise: 1,
  },
  {
    id: 'propaganda.decree.song',
    desk: 'propaganda',
    only: 'decree',
    from: 'State Choir',
    due: 4,
    body: 'The State Choir has set "{decree}" to music. The song is eleven minutes long.',
    choices: [
      { label: 'PLAY IT HOURLY', effects: { nation: { realMood: -3 }, suspicion: -3 } },
      { label: 'ONLY SUNDAYS', flavour: 'A fair compromise', effects: {} },
      { label: 'CUT TO A MINUTE', flavour: 'The composer weeps', effects: { suspicion: 3 } },
    ],
    otherwise: 1,
  },
];

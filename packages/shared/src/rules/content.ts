import { MINISTRY_NAMES, MINISTRY_POSTS, type Ministry, type Post } from '../posts';

/**
 * Words and numbers of the desk, taken from the HTML draft. Everything here is fictional.
 * Numbers are starting values for balancing in milestone 7.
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

/** Lines the test players say on the cabinet line now and then. */
export const SMALL_TALK = [
  'Budget meeting moved to Tuesday. Sorry, to Leaderday.',
  'Has anyone seen my stamp?',
  'The harvest is a record again. Nobody has seen it.',
  'I am watching all of you. Lovingly.',
  'Who ordered 300 cardboard tanks?',
  'The weather ministry apologises for the weather.',
  'Long live the Great Leader. Obviously.',
];

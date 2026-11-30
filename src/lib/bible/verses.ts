/**
 * Verse of the day. King James Version (public domain outside the UK).
 * A fixed rotation keeps this feature fully offline and licence-safe until
 * the Phase 2 reader and plans arrive.
 */
export interface DailyVerse {
  ref: string;
  text: string;
  reflection: string;
}

export const DAILY_VERSES: DailyVerse[] = [
  { ref: 'Joshua 24:15', text: 'As for me and my house, we will serve the LORD.', reflection: 'What is one way our home can serve together this week?' },
  { ref: 'Psalm 127:1', text: 'Except the LORD build the house, they labour in vain that build it.', reflection: 'Where do we need to invite God into our plans?' },
  { ref: 'Proverbs 22:6', text: 'Train up a child in the way he should go: and when he is old, he will not depart from it.', reflection: 'What habit do we want our children to carry for life?' },
  { ref: '1 Corinthians 13:4', text: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.', reflection: 'Who in our family needs patience from us today?' },
  { ref: 'Ephesians 4:32', text: 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ\'s sake hath forgiven you.', reflection: 'Is there anything we need to forgive and release?' },
  { ref: 'Colossians 3:14', text: 'And above all these things put on charity, which is the bond of perfectness.', reflection: 'How can love bind us together in a busy week?' },
  { ref: 'Psalm 133:1', text: 'Behold, how good and how pleasant it is for brethren to dwell together in unity!', reflection: 'What would bring more unity to our home?' },
  { ref: 'Deuteronomy 6:6–7', text: 'And these words, which I command thee this day, shall be in thine heart: and thou shalt teach them diligently unto thy children.', reflection: 'What Scripture could we talk about at dinner?' },
  { ref: 'Proverbs 3:5–6', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.', reflection: 'Which decision are we bringing to God this week?' },
  { ref: 'Philippians 4:6', text: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.', reflection: 'What are we anxious about that we can pray over together?' },
  { ref: 'Lamentations 3:22–23', text: 'It is of the LORD\'s mercies that we are not consumed, because his compassions fail not. They are new every morning.', reflection: 'What mercy did we notice this morning?' },
  { ref: 'Ecclesiastes 4:12', text: 'And if one prevail against him, two shall withstand him; and a threefold cord is not quickly broken.', reflection: 'How can we strengthen each other this week?' },
  { ref: 'Psalm 46:1', text: 'God is our refuge and strength, a very present help in trouble.', reflection: 'Who do we know that needs this reminder?' },
  { ref: 'Isaiah 40:31', text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.', reflection: 'Where are we weary, and how can we rest?' },
  { ref: 'Matthew 5:9', text: 'Blessed are the peacemakers: for they shall be called the children of God.', reflection: 'Where can we be peacemakers at home?' },
  { ref: 'Romans 12:10', text: 'Be kindly affectioned one to another with brotherly love; in honour preferring one another.', reflection: 'How can we honour one another today?' },
  { ref: 'Galatians 6:9', text: 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.', reflection: 'What good work should we keep going?' },
  { ref: 'Psalm 118:24', text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', reflection: 'What can we celebrate today?' },
  { ref: '1 John 4:19', text: 'We love him, because he first loved us.', reflection: 'How has love been shown to us this week?' },
  { ref: 'Micah 6:8', text: 'What doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?', reflection: 'What would walking humbly look like for us?' },
  { ref: 'Hebrews 10:24', text: 'And let us consider one another to provoke unto love and to good works.', reflection: 'How can we encourage someone in the family today?' },
];

/** Deterministic per calendar day (UTC date of the given instant in the given zone). */
export function verseForDate(date: Date = new Date(), timeZone = 'UTC'): DailyVerse {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  const dayNumber = Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000);
  return DAILY_VERSES[((dayNumber % DAILY_VERSES.length) + DAILY_VERSES.length) % DAILY_VERSES.length];
}

import type { ModuleId } from './types'

export const MODULES: Record<ModuleId, { name: string; short: string; blurb: string }> = {
  stoic: { name: 'Stoic mindset', short: 'Mind', blurb: 'Reflection, meditation, composure under pressure' },
  physical: { name: 'Physical excellence', short: 'Body', blurb: 'Strength, endurance, food, sleep and recovery' },
  alcohol: { name: 'Alcohol-free living', short: 'Sobriety', blurb: 'Counter, cravings, prevention plan and support' },
  sexual: { name: 'Sexual discipline', short: 'Desire', blurb: 'Goals you choose, urges understood without shame' },
  wealth: { name: 'Wealth and career', short: 'Wealth', blurb: 'Money, goals, skills, trading and business' },
  creative: { name: 'Creative work', short: 'Create', blurb: 'Projects, writing, ideas and finished output' },
  spirit: { name: 'Spiritual life', short: 'Spirit', blurb: 'Prayer, reading, values and purpose' },
}
export const MODULE_IDS = Object.keys(MODULES) as ModuleId[]

/** Plain-English renderings written for this app, not quotations from a published translation. The reference leads to the original passage. */
export const STOIC: { who: string; ref: string; text: string; ask: string }[] = [
  { who: 'Marcus Aurelius', ref: 'Meditations 5.1', text: 'When you struggle to get out of bed, remind yourself: I am rising to do the work of a human being.', ask: 'What is the work that is worth rising for today?' },
  { who: 'Epictetus', ref: 'Enchiridion 1', text: 'Some things are up to us and some are not. Our judgements, impulses and choices are ours. Our reputation, our property and our body are not entirely so.', ask: 'What are you treating as yours to control that is not?' },
  { who: 'Seneca', ref: 'Letters 13', text: 'We suffer more often in imagination than in reality.', ask: 'Name one fear. How much of it has actually happened?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 2.1', text: 'Tell yourself early: today I will meet the meddling, the ungrateful and the arrogant. None of them can make me less than I am.', ask: 'Who might test you today, and how do you want to respond?' },
  { who: 'Epictetus', ref: 'Enchiridion 5', text: 'People are not disturbed by events, but by the opinions they hold about them.', ask: 'What opinion is adding weight to something that happened this week?' },
  { who: 'Seneca', ref: 'Letters 1', text: 'Hold every hour in your grasp. Everything else belongs to others; only time is ours.', ask: 'Where did an hour go yesterday that you would like back?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 5.20', text: 'What stands in the way of action can be turned to the advancement of action. The obstacle becomes the road.', ask: 'Which obstacle could become your training?' },
  { who: 'Epictetus', ref: 'Enchiridion 34', text: 'When a pleasure tempts you, do not be swept away. Let it wait. Picture both the moment you enjoy it and the moment after.', ask: 'What does the moment after usually feel like?' },
  { who: 'Seneca', ref: 'On Anger 3.36', text: 'When the light is taken away and the house is quiet, I examine my whole day and hide nothing from myself.', ask: 'What would you say about yesterday if you hid nothing?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 10.16', text: 'Spend no more time debating what a good man should be. Be one.', ask: 'What is one thing you already know you should do?' },
  { who: 'Epictetus', ref: 'Enchiridion 10', text: 'For everything that happens, look for the power you have to meet it. Facing hardship you will find endurance; facing temptation, self-command.', ask: 'Which strength did you last find by needing it?' },
  { who: 'Seneca', ref: 'Letters 104', text: 'It is not because things are difficult that we do not dare. It is because we do not dare that they are difficult.', ask: 'What are you postponing because it looks difficult?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 6.6', text: 'The best answer to a wrong is not to become like the one who did it.', ask: 'Where are you tempted to repay in kind?' },
  { who: 'Epictetus', ref: 'Discourses 2.18', text: 'Every habit is strengthened by its own actions: walking by walking, running by running. If you want to break one, stop feeding it.', ask: 'Which habit did you feed yesterday?' },
  { who: 'Seneca', ref: 'Letters 113', text: 'To rule oneself is the greatest command of all.', ask: 'In which part of life do you most want that command?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 7.8', text: 'Do not be troubled by the future. You will meet it with the same reason you bring to the present.', ask: 'What future worry can you set down until tomorrow?' },
  { who: 'Epictetus', ref: 'Enchiridion 20', text: 'It is not the person who insults you who harms you, but your judgement that you have been harmed. Win time, and you will master yourself more easily.', ask: 'How will you win time when you are next provoked?' },
  { who: 'Seneca', ref: 'Letters 83', text: 'Drunkenness is nothing but madness chosen freely.', ask: 'What does a clear mind let you do that you could not do otherwise?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 4.49', text: 'Be like the headland against which the waves keep breaking. It stands, and around it the water comes to rest.', ask: 'What wave can you let break without moving?' },
  { who: 'Epictetus', ref: 'Discourses 1.24', text: 'Difficulties show what a person is. When one comes, think of it as a sparring partner matched to you.', ask: 'What is this week’s sparring partner teaching you?' },
  { who: 'Seneca', ref: 'On Anger 2.29', text: 'The greatest remedy for anger is delay.', ask: 'What deserves a night’s sleep before you answer it?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 12.17', text: 'If it is not right, do not do it. If it is not true, do not say it.', ask: 'Where could you be more truthful today?' },
  { who: 'Epictetus', ref: 'Enchiridion 51', text: 'How long will you wait before you ask the best of yourself?', ask: 'What are you waiting for permission to begin?' },
  { who: 'Seneca', ref: 'Letters 2', text: 'To be everywhere is to be nowhere.', ask: 'What could you drop to do one thing properly?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 5.16', text: 'The soul takes on the colour of its thoughts.', ask: 'What have your thoughts been dyeing you this week?' },
  { who: 'Epictetus', ref: 'Discourses 3.23', text: 'First tell yourself what you want to be, then do what you have to do.', ask: 'Finish the sentence: I am becoming a man who…' },
  { who: 'Seneca', ref: 'Letters 116', text: 'Nature gave us strength enough, if only we use it. The unwillingness is the cause; the inability is the excuse.', ask: 'Where have you been saying “I can’t” when you mean “I won’t yet”?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 11.18', text: 'Gentleness and calm are the more human qualities, and the stronger ones. Anger is a kind of weakness.', ask: 'Who needs your gentleness today?' },
  { who: 'Epictetus', ref: 'Enchiridion 46', text: 'Do not announce your principles at the table. Eat as one should.', ask: 'Which principle could you show rather than say?' },
  { who: 'Marcus Aurelius', ref: 'Meditations 2.11', text: 'You could leave life right now. Let that decide what you do, say and think.', ask: 'If the year were your last, what would you stop doing?' },
]
/** King James Version (public domain). */
export const SCRIPTURE: { ref: string; text: string }[] = [
  { ref: 'Proverbs 16:32', text: 'He that is slow to anger is better than the mighty; and he that ruleth his spirit than he that taketh a city.' },
  { ref: 'Joshua 1:9', text: 'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
  { ref: 'Psalm 23:1', text: 'The LORD is my shepherd; I shall not want.' },
  { ref: 'Isaiah 40:31', text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.' },
  { ref: 'Philippians 4:13', text: 'I can do all things through Christ which strengtheneth me.' },
  { ref: 'Proverbs 25:28', text: 'He that hath no rule over his own spirit is like a city that is broken down, and without walls.' },
  { ref: '1 Corinthians 10:13', text: 'There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able.' },
  { ref: 'Lamentations 3:22–23', text: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.' },
  { ref: 'Matthew 6:34', text: 'Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself. Sufficient unto the day is the evil thereof.' },
  { ref: '2 Timothy 1:7', text: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' },
  { ref: 'Psalm 46:10', text: 'Be still, and know that I am God.' },
  { ref: 'Romans 12:2', text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind.' },
  { ref: 'Galatians 6:9', text: 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.' },
  { ref: 'Proverbs 24:16', text: 'For a just man falleth seven times, and riseth up again.' },
  { ref: 'Colossians 3:23', text: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.' },
  { ref: 'Micah 6:8', text: 'What doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?' },
  { ref: 'Psalm 51:10', text: 'Create in me a clean heart, O God; and renew a right spirit within me.' },
  { ref: 'James 1:19', text: 'Let every man be swift to hear, slow to speak, slow to wrath.' },
  { ref: 'Matthew 11:28', text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
  { ref: 'Proverbs 4:23', text: 'Keep thy heart with all diligence; for out of it are the issues of life.' },
  { ref: 'Psalm 118:24', text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.' },
]
export const PROMPTS = [
  'What did you do well today that nobody noticed?', 'Where did you act from fear, and where from principle?', 'What would the man you are becoming do in your place?',
  'Which comfort is costing you the most?', 'What are you carrying that is not yours to carry?', 'Describe a moment you kept your composure.',
  'What did you avoid, and what is the smallest first step?', 'Who has helped you this month? Have you told them?', 'What would “enough” look like today?', 'Which value did your actions express today?',
]
export const bible: [string, number][] = 'Genesis 50,Exodus 40,Leviticus 27,Numbers 36,Deuteronomy 34,Joshua 24,Judges 21,Ruth 4,1 Samuel 31,2 Samuel 24,1 Kings 22,2 Kings 25,1 Chronicles 29,2 Chronicles 36,Ezra 10,Nehemiah 13,Esther 10,Job 42,Psalms 150,Proverbs 31,Ecclesiastes 12,Song of Solomon 8,Isaiah 66,Jeremiah 52,Lamentations 5,Ezekiel 48,Daniel 12,Hosea 14,Joel 3,Amos 9,Obadiah 1,Jonah 4,Micah 7,Nahum 3,Habakkuk 3,Zephaniah 3,Haggai 2,Zechariah 14,Malachi 4,Matthew 28,Mark 16,Luke 24,John 21,Acts 28,Romans 16,1 Corinthians 16,2 Corinthians 13,Galatians 6,Ephesians 6,Philippians 4,Colossians 4,1 Thessalonians 5,2 Thessalonians 3,1 Timothy 6,2 Timothy 4,Titus 3,Philemon 1,Hebrews 13,James 5,1 Peter 5,2 Peter 3,1 John 5,2 John 1,3 John 1,Jude 1,Revelation 22'
  .split(',').map(x => { const i = x.lastIndexOf(' '); return [x.slice(0, i), +x.slice(i + 1)] })

export const TRIGGERS = ['Stress', 'Boredom', 'Loneliness', 'Anger', 'Tiredness', 'Celebration', 'Social pressure', 'Payday', 'A place or route', 'Conflict', 'Late at night', 'Hunger', 'Phone or internet', 'Other']
export const STRATEGIES = [
  { id: 'Delay 10 minutes', how: 'Tell yourself “not for ten minutes”. Most urges rise, peak and fall if you do not feed them. Then decide again.' },
  { id: 'Slow breathing', how: 'In for four, hold for four, out for six. The long exhale helps your body settle.' },
  { id: 'Change location', how: 'Leave the room, the shop or the street. Put distance between you and the cue.' },
  { id: 'Call someone', how: 'Say it plainly: “I am having an urge and I want company for ten minutes.”' },
  { id: 'Eat or drink something', how: 'Hunger and thirst disguise themselves as craving. Have food and a cold alcohol-free drink.' },
  { id: 'Move your body', how: 'Twenty press-ups, a brisk walk, a flight of stairs. Give the energy somewhere to go.' },
  { id: 'Play the tape forward', how: 'Picture not the first moment but tonight, tomorrow morning and how you will feel then.' },
  { id: 'Read my reasons', how: 'Go back to why you began. Read each one slowly.' },
  { id: 'Make something', how: 'Open the project. Work badly for ten minutes. Let the restlessness become material.' },
  { id: 'Pray or meditate', how: 'Sit still, ask for help, or simply watch the urge as a sensation that is passing through.' },
]
export const TRANSMUTE = [
  { title: 'Ten-minute sketch', body: 'Record one rough musical idea, verse or paragraph. Quality is not the point; beginning is.', route: 'creative-output' },
  { title: 'One hard set', body: 'Pick a lift or press-ups and take one set close to your limit with good form.', route: 'physical-train' },
  { title: 'Walk without your phone', body: 'Twenty minutes outside. Notice what your attention does when nothing is feeding it.', route: 'physical-cardio' },
  { title: 'Deep-work block', body: 'Twenty-five minutes on the task that would matter most to your career this month.', route: 'wealth-career' },
  { title: 'Reach out', body: 'Desire is often a wish for closeness. Message someone you care about and ask how they are.', route: 'sexual-journal' },
  { title: 'Write it out', body: 'Describe the urge as if you were a novelist: where it sits, what it promises, what it is asking for.', route: 'creative-writing' },
]
export const CHALLENGES = [
  { id: 'c1', title: 'Finish something small', body: 'Complete one piece in a single sitting: a loop, a poem, a photograph, a page.' },
  { id: 'c2', title: 'Three-element limit', body: 'Make a track or piece using only three sounds, colours or sentences.' },
  { id: 'c3', title: 'Seven ideas in seven days', body: 'Capture one idea a day for a week. Do not judge them until the eighth.' },
  { id: 'c4', title: 'Study a master', body: 'Take one work you admire apart. Rebuild its structure with your own material.' },
  { id: 'c5', title: 'Share one thing', body: 'Show unfinished work to someone you trust and ask what stayed with them.' },
  { id: 'c6', title: 'Return to the abandoned', body: 'Open a project you left. Either finish one part or let it go on purpose.' },
]
export const RISK_CHECKLIST = ['I can afford to lose the whole amount at risk', 'My stop is set before I enter', 'My risk is 1–2% of the account or less', 'This follows my written plan', 'I am not trying to win back a loss', 'I am rested, calm and sober']

export const WITHDRAWAL = ['Shaking hands', 'Sweating', 'Nausea or vomiting', 'Racing heart', 'Severe anxiety or agitation', 'Unable to sleep', 'Seeing or hearing things', 'Confusion']
export const URGENT = ['A seizure or fit', 'Seeing, hearing or feeling things that are not there', 'Severe confusion', 'Severe shaking', 'High fever', 'Chest pain or trouble breathing']

export const MILESTONES: { d: number; name: string; note: string }[] = [
  { d: 1, name: 'One day', note: 'The first decision, kept.' },
  { d: 3, name: 'Three days', note: 'You have already met difficult hours and stayed.' },
  { d: 7, name: 'One week', note: 'Every day of the week has now been lived without a drink.' },
  { d: 14, name: 'Two weeks', note: 'Look at your sleep and mood records. What has changed?' },
  { d: 30, name: 'One month', note: 'A month of evenings that belonged to you.' },
  { d: 60, name: 'Two months', note: 'New routines are carrying some of the weight.' },
  { d: 90, name: 'Three months', note: 'A season. Read your first journal entry again.' },
  { d: 180, name: 'Six months', note: 'Half a year of choices, made one at a time.' },
  { d: 365, name: 'One year', note: 'Every birthday, holiday and hard day, met clearly.' },
  { d: 730, name: 'Two years', note: 'This is simply how you live.' },
]
export const ENCOURAGE = [
  'You only have to do today.', 'An urge is a wave. You do not have to win against it, only outlast it.', 'Nothing you did before today can be changed. Everything you do today can.',
  'Asking for help is a form of strength.', 'Progress is what you return to, not what you never leave.', 'You have got through every difficult day so far.', 'Let tonight be ordinary. Ordinary is a victory.',
]
export const HELPLINES = [
  { where: 'UK', name: 'Drinkline', tel: '0300 123 1110', note: 'Free, confidential alcohol helpline' },
  { where: 'UK and Ireland', name: 'Samaritans', tel: '116 123', note: 'Any time, for whatever you are going through' },
  { where: 'US', name: 'SAMHSA National Helpline', tel: '1-800-662-4357', note: 'Treatment referral, 24 hours' },
  { where: 'US', name: '988 Lifeline', tel: '988', note: 'Call or text in a crisis' },
]
export const EMERGENCY = 'Call your local emergency number now: 999 in the UK, 112 in the EU, 911 in the US and Canada, 000 in Australia.'

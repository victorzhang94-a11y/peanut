
import { overlay } from './lang.js?v=f075809';
import * as ZH from './zh/ownerwords.js?v=f075809';

const VAC_SOCK = 'Robot vacuum: I found a sock. I am keeping it.';
const VAC_DOG = "Robot vacuum: Cleaning complete. Except the dog. I can't clean the dog.";
export const VAC_LINES = { sock: VAC_SOCK, dog: VAC_DOG };
export const TEXTS_EN = {
  delivery: [
    'Your parcel is 3 stops away. It is not.',
    'Your parcel was left in a safe place. Good luck.',
    'Your driver is nearby. Your driver has been nearby since Tuesday.',
    'We tried to deliver your parcel. We knocked very quietly.',
    "Rate your delivery! It hasn't come yet, but rate it.",
  ],
  app: [
    "You haven't walked 10,000 steps. Your dog has.",
    'Your sleep score is 62. The dog slept fine.',
    'Reminder: drink water. Your dog already has. Loudly.',
    'Screen time is up 40% this week. Most of it was dog photos.',
    'Fridge: someone left me open last week. I remember.',
    VAC_SOCK,
    VAC_DOG,
  ],
  partner: [
    'Is the dog meant to be on the bench?',
    "She's staring at me. Did you promise her something?",
    "Come here. No reason. She's just being cute.",
  ],
};

export const FROM_EN = {
  emily: [
    "What's for lunch? I'm hungry.",
    "Not saying I'm hungry. Just asking what's for lunch. For no reason.",
    "What's for dinner?",
    'Are we out of chocolate?',
    'My manager booked a meeting about the last meeting.',
    'Nobody on my team opened the report. Again.',
    'Not walking today. My legs said no.',
    'Can Peanut walk herself today? She knows the way.',
    "Skipping the gym. Too hot. (It's 18 degrees.)",
  ],
  victor: [
    'Have you seen my keys?',
    "The keys are gone. I've looked everywhere. Twice.",
    "Has Peanut taken my other sock again? She's looking at me funny.",
    "Where's the remote? I've checked the fridge.",
    "Where's the good charger?",
    'Is it a video games night? It feels like a video games night.',
    'Not going to the gym today. The gym will understand.',
    "Can you walk the dog today? I'll do it tomorrow. Probably.",
  ],
};
export const MISSED_EN = {
  meeting: [
    "Manager: Since you weren't there, you're presenting the whole thing tomorrow. 40 slides.",
    'Team chat: Rule we made while you were out: whoever misses it takes the minutes. For a year.',
    "Calendar: 'Quick chat' with your manager and HR. Friday, 4:55 pm. No agenda.",
  ],
  call: [
    "Manager: The client asked for you at 2. You're flying out to see them. Monday, 6 am.",
    "Team chat: We told the client you'd send the full report tonight. Good luck.",
    "Manager: Missed the 2 pm. From now on you're on every client call. All of them.",
  ],
};

export const NOT_HOT = "Skipping the gym. Too hot. (It's 18 degrees.)";

export const TEXTS = overlay(TEXTS_EN, ZH.TEXTS);
export const FROM = overlay(FROM_EN, ZH.FROM);

function placeOf(pool, line, name) {
  const i = pool.indexOf(line);
  if (i < 0) throw new Error(`ownerwords.js ${name}: ${JSON.stringify(line)} is not in its English pool`);
  return i;
}
export const VAC_AT = { sock: placeOf(TEXTS_EN.app, VAC_SOCK, 'VAC_AT.sock'), dog: placeOf(TEXTS_EN.app, VAC_DOG, 'VAC_AT.dog') };
export const NOT_HOT_AT = (() => {
  const from = Object.keys(FROM_EN).find(w => FROM_EN[w].includes(NOT_HOT));
  if (!from) throw new Error(`ownerwords.js NOT_HOT_AT: ${JSON.stringify(NOT_HOT)} is in nobody's English FROM pool`);
  return { from, i: placeOf(FROM_EN[from], NOT_HOT, 'NOT_HOT_AT') };
})();

export const MINE_EN = {
  shoeCall: 'I am a professional. I have a degree.',
  binTipped: ["She's sorting the recycling. Into the garden.", "She's found last night's dinner. So have I."],
  sock: 'That was a matching pair this morning.',
  potDug: 'That plant had a good run.',
  sausages: 'I had plans for those sausages.',
  lunchStole: 'Five-second rule. She only needed one.',
  vacuum: 'It had one job.',
  yard: 'Time to meet the neighbours, then.',
  trickClick: 'Put it on my CV.',
  nudge: 'Paused. Again.',
  wee: ["Smells like instant ramen out here. Now I'm hungry. That's a problem.", 'Why does her wee smell like cup noodles. Chicken flavour.'],
  poo: ["That's more than she ate. How is that more than she ate.", "That's a two-bag job. I brought one bag.", 'She poos more than I do. And I eat more than she does.'],
  grass: "She's part cow now.",
  roll: ['We just had a bath. We JUST had a bath.', 'She smelled nice for one hour. One.'],
  dogFriend: ['Best friends. They met forty seconds ago.', "I know his dog's name, age and diet. Not his name."],
  cat: ['That cat is always up to something.', 'Hope that cat got the rats last night. Earn your keep.'],
  kid: ["She likes him more than me. I've fed her every day for years.", 'She likes the kid more than me. The kid has a sandwich.'],
  passer: "Sorry. Sorry. She's friendly. She's not friendly.",
  visitor: ["They're not here for you, Peanut. They're here for the... never mind.", "She acts like we've never had a visitor. We had one in March.", "She acts like we've never had a visitor."],
  pool: ["She thinks they're drowning. She's not going in to check.", "She's under the table, trying to work out why anyone would do that."],
  couch: ["I'll sit on the edge. It's fine. It's fine.", "She doesn't pay rent. She gets the best seat."],
  power: "Power's out. She's guarding the fridge. For us, she says.",
  parcel: ["It's not even our parcel. She doesn't care.", "I'll have to explain the box to next door. Again."],
  asleep: ["Asleep, she's an angel. Awake, she's a menace.", "She snores louder than me. {Name} says that's not possible."],
  dizzy: "She ran in circles for a minute. Now she's surprised she's dizzy.",
  sulk: ["One treat and she'll forgive me. She knows it. I know it.", "I told her off. Now I'm the one saying sorry."],
};

export const NEEDS_EN = {
  coffee: ["Coffee. Then I'll deal with Peanut.", "Coffee. Then I'll deal with her.", 'Coffee first. Peanut can wait.', 'No talking till coffee. That includes you, Peanut.'],
  meeting: ["9:30 meeting. Peanut's quiet. Too quiet."],
  meetingOut: ["Oh no, I've missed my 9:30 meeting!"],
  meetingPushed: ['Meeting time. Shoes off, shirt on, camera on.'],
  walk: ["Walk time. Peanut's been patient. For Peanut.", "Walk her now, or she'll find her own fun. It's usually the couch."],
  lunch: ["Hungry. So is she. She's always hungry."],
  play: ["She's bored. A bored Peanut is a dangerous Peanut."],
  call: ['Call soon. A chew from the treat jar would keep her quiet.'],
  dinner: ["What's for dinner? Peanut votes 'whatever's on your plate'.", "Dinner time. She's sitting by the oven like she cooked it."],
};

export const LET_FINISH_EN = 'Let her finish.';
export const QUIET_ALONE_EN = ["Nobody's pulling. I'm leaning back anyway.", "Nice and quiet out here. I don't trust it."];
export const QUIET_EN = ['Quiet. Too quiet. Where is she.', "I should check on her. I don't want to check on her."];

export const TWIST_THOUGHT_EN = { bin: 'Bins out today.', wind: 'Windy one.', hot: 'Hot one today.', grey: 'Grey and sleepy out.' };

export const TWISTS_EN = { bin: 'Bin day', wind: 'Windy day', hot: 'Hot day', grey: 'Grey day' };

export const CHEW_EN = { get: 'Get her a chew', got: 'That should hold her. For one call.' };
export const PUSHED_EN = "Meeting's pushed to 10:30.";

export const PARTNER_EN = {
  coffee: '{Name}: Morning, you.',
  five: '{Name}: Teamwork!',
  film: '{Name}: Got that on video.',
};

export const LOST_EN = {
  keys: { need: 'Keys. Where are my keys.', found: 'Found them. In the last place I looked.', get: ['🔑', 'Pick up the keys'] },
  sunglasses: { need: 'Sunglasses. I had them a second ago.', found: 'Found them. Right where I left them.', get: ['🕶️', 'Pick up the sunglasses'] },
};

export const OUT_EN = { bolt: 'Gate. Open. Of course.' };

export const POWER_EN = { off: "Power's out. Torch it is." };

export const NEXT_EN = {
  from: '💬 Next door: ',
  left: 'Parcel coming for us at 11. Can you grab it? Back at 5.',
  kept: 'Got it, thanks! She seemed very keen on it.',
  shredded: 'Thanks for minding it. Is it meant to be in this many pieces?',
  shred: "Next door's going to have questions.",
};

export const HITS_EN = { blocked: 'Blocked', held: 'Held', turned: 'Led her away', lured: 'Lured', sat: 'Sat', long: 'Long one', fetch: 'Good fetch', yours: 'Yours', gotIt: 'Got it!',
  goodWait: 'Good wait' };
export const DID_EN = { fed: 'Fed her', hosed: 'Hosed her down' };
export const NOTICES_EN = { dinnerForgotten: 'Dinner never came. She noticed.' };
export const TOILET_EN = ["Victor's been in there since 7. I think he lives there now.", "Victor's in the toilet. His phone will die before he comes out.",
  'Should I forward his mail to the ensuite?', "Peanut's waiting outside the toilet door. So am I."];
export const FOILED_EN = { parcel: "It's next door's. And it's up there.", bins: 'Bins are in. Nothing to see.', stash: 'Nothing back there. I checked.',
  gate: "Gate's shut. Today we learn.", pot: 'The pot lives on the table now.' };
export const LATER_EN = { walk: 'Out like a light. The walk paid off.', fed: 'Breakfast on time. Now she lets me eat.',
  ball: "Ball game this morning. She's on my feet, not my laptop.", trick: 'All that practice. Now she shows it off unasked.' };

export const ROASTS_EN = {
  swim: 'Are you really swimming in your clothes?',
  drip: "Can you dry off first? You're dripping everywhere.",
  coffee: "Oh, you didn't make me one? That's okay, I'll make my own.",
  stove: 'Is something burning? I think you left the stove on.',
  tap: 'Did you leave the tap running again?',
};
export const THEIRS_EN = {
  frenzy: 'Not again. Peanut, stop!',
  drag: 'Is she walking you, or are you walking her?',
  bolt: 'Did you leave the door open again?',
  bag: 'Why are you bringing the poo bag into the kitchen?',
  late: "Weren't you meant to be in your 9:30 meeting?",
  lunch: "Why would you put the sandwich so low? That's on you.",
  couch: "Looks like she's taking your spot. I think she's keeping it.",
  mud: 'Did you not wipe her paws? Look at the floor.',
  shoe: "Looks like she's got your shoe. Glad it's not mine.",
  bins: "You put the bins out, so I think that one's yours.",
  pot: "Oh no, my plant! Weren't you watching her?",
  sausages: "Were those the sausages for dinner? I think she's had them.",
  back: 'Oh, she looks like she had a great time.',
  knock: 'Are you okay down there? One second, I just want to film this.',
};
export const NAG_EN = {
  getUp: "It's your turn to get up with Peanut. She's been awake since 5 am.",
  letOut: 'Can you let Peanut out of her crate? I did it yesterday.',
  backOut: 'Peanut wants to go outside. Can you open the back door for her?', backIn: 'Peanut wants to come inside. Can you open the door for her?',
  treats: "Take some treats for Peanut. The jar's on the dining table.",
  choice: "Are you feeding her first or walking her? She'll want both.",
  park: 'She wants her walk. Same every morning.',
  coffee: "Have you had a coffee yet? Go on, I'll keep an eye on her.",
  walk: "She's been sitting by the door for ages. I think that's a hint.",
  lunch: "Are you having lunch? Don't leave it where she can reach it.",
  play: "She's bored. Can you throw her ball before she finds something to chew?",
  dinner: "What are we having for dinner? She's already waiting in the kitchen.",
};

export const NAG_MORE_EN = {
  getUp: ["She's up. That means you're up.", "Your turn with Peanut. I'll be here, supporting you.", "Peanut's awake. I checked whose turn it is. Twice."],
  backOut: ["Peanut's at the back door. Can you let her out?", 'She needs the back yard. Can you get the door for her?', "Can you open the back door? Peanut's giving it the look."],
  backIn: ["Peanut's outside, looking in. Can you open the door for her?", "Can you let Peanut back in? She's sitting at the back door.", "She's done out there. Can you open the door for her?"],
};

export const MISSED = overlay(MISSED_EN, ZH.MISSED);
export const MINE = overlay(MINE_EN, ZH.MINE);
export const NEEDS = overlay(NEEDS_EN, ZH.NEEDS);
export const LET_FINISH = overlay(LET_FINISH_EN, ZH.LET_FINISH);
export const QUIET = overlay(QUIET_EN, ZH.QUIET);
export const QUIET_ALONE = overlay(QUIET_ALONE_EN, ZH.QUIET_ALONE);
export const TWIST_THOUGHT = overlay(TWIST_THOUGHT_EN, ZH.TWIST_THOUGHT);
export const TWISTS = overlay(TWISTS_EN, ZH.TWISTS);
export const CHEW = overlay(CHEW_EN, ZH.CHEW);
export const PUSHED = overlay(PUSHED_EN, ZH.PUSHED);
export const PARTNER = overlay(PARTNER_EN, ZH.PARTNER);
export const LOST = overlay(LOST_EN, ZH.LOST);
export const OUT = overlay(OUT_EN, ZH.OUT);
export const POWER = overlay(POWER_EN, ZH.POWER);
export const NEXT = overlay(NEXT_EN, ZH.NEXT);
export const HITS = overlay(HITS_EN, ZH.HITS);
export const DID = overlay(DID_EN, ZH.DID);
export const NOTICES = overlay(NOTICES_EN, ZH.NOTICES);
export const FOILED = overlay(FOILED_EN, ZH.FOILED);
export const LATER = overlay(LATER_EN, ZH.LATER);
export const TOILET = overlay(TOILET_EN, ZH.TOILET);
export const ROASTS = overlay(ROASTS_EN, ZH.ROASTS);
export const THEIRS = overlay(THEIRS_EN, ZH.THEIRS);
export const NAG = overlay(NAG_EN, ZH.NAG);
export const NAG_MORE = overlay(NAG_MORE_EN, ZH.NAG_MORE);

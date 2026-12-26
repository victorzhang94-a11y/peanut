import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/thingwords.js?v=0da81a3';

export const DEFS_EN = {
  couch: { name: 'couch', icon: '🛋️', label: 'Sit on the couch', off: 'Stand up', kind: 'sit', react: 'lap' },
  tv: { name: 'TV', icon: '📺', label: 'Turn on the TV', off: 'Turn it off', kind: 'toggle', react: 'watch' },
  lights: { name: 'lights', icon: '💡', label: 'Lights on', off: 'Lights off', kind: 'toggle', react: null },
  vacuum: { name: 'robot vacuum', icon: '🤖', label: 'Start the vacuum', off: 'Send robot home', kind: 'toggle', react: 'chase' },
  coffee: { name: 'coffee machine', icon: '☕', label: 'Make a coffee', kind: 'use', react: 'watch' },
  sink: { name: 'kitchen sink', icon: '🚰', label: 'Turn the tap on', off: 'Turn the tap off', kind: 'toggle', react: null },
  stove: { name: 'cooktop', icon: '🔥', label: 'Turn the stove on', off: 'Turn the stove off', kind: 'toggle', react: null },
  fridge: { name: 'fridge', icon: '🧊', label: 'Open the fridge', kind: 'use', react: 'comeSit' },
  treats: { name: 'treat jar', icon: '🦴', label: 'Get treats', kind: 'use', react: 'comeSit' },
  water: { name: 'water bowl', icon: '💧', label: 'Fill her bowl', kind: 'use', react: null },
  shower: { name: 'shower', icon: '🚿', label: 'Turn on the shower', kind: 'use', react: 'wanderIn' },
  teeth: { name: 'toothbrush', icon: '🪥', label: 'Brush your teeth', kind: 'use', react: null },
  toilet: { name: 'toilet', icon: '🚽', label: 'Use the toilet', kind: 'use', react: 'wanderIn' },
  dress: { name: 'wardrobe', icon: '👕', label: 'Change clothes', kind: 'use', react: null },
  makeup: { name: 'mirror', icon: '💄', label: 'Do your make-up', kind: 'use', react: null },
  computer: { name: 'computer', icon: '💻', label: 'Work', kind: 'use', react: 'wanderIn' },
  washer: { name: 'washing machine', icon: '🧺', label: 'Start a load', kind: 'use', react: 'wanderIn' },
  letterbox: { name: 'letterbox', icon: '📬', label: 'Check the mail', kind: 'use', react: null },
  doorbell: { name: 'doorbell', icon: '🔔', label: 'Ring the bell', kind: 'use', react: 'comeSit' },
  ball: { name: 'ball', icon: '🎾', label: 'Throw the ball', kind: 'ball', react: 'fetch' },
  tug: { name: 'tug toy', icon: '🪢', label: 'Play tug', kind: 'use', react: 'tug' },
  hose: { name: 'hose', icon: '💦', label: 'Turn on the hose', off: 'Turn it off', kind: 'toggle', react: 'snap' },
  pool: { name: 'pool', icon: '🏊', label: null, kind: 'swim', react: null },
};
export const DEFS = overlay(DEFS_EN, ZH.DEFS);
export const IDS = Object.keys(DEFS);
export const WORK_EN = {
  desk: 'Work', phone: 'On your phone', meeting: 'Morning meeting', call: 'Afternoon call', leave: 'Leave', later: 'Later', takes: 'takes {n} min',
  listening: 'Listening…', clear: 'All quiet. Nothing needs you.', heard: 'They heard her!', nudge: "She's nudging you",
  meetingOn: 'Your meeting is on!', callOn: 'Your call is on!', late: 'Sorry I\'m late!', meetingMissed: 'Missed the meeting', callMissed: 'Missed the call',
  coffee: 'Coffee time ☕',
};
export const WORK = overlay(WORK_EN, ZH.WORK);
export const MAIL_EN = ['A postcard!', 'Just flyers.'];
export const MAIL = overlay(MAIL_EN, ZH.MAIL);
export const SAY_EN = { washer: 'All done!', doorbell: 'Ding-dong!', fetchOnLead: 'Take her lead off to play fetch',
  noTug: "She's not up for tug", jog: 'Drag further to go faster' };
export const SAY = overlay(SAY_EN, ZH.SAY);

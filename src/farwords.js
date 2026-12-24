import { overlay } from './lang.js?v=e8f617c';
import * as ZH from './zh/farwords.js?v=e8f617c';

export const FAR_WORDS_EN = {
  watch: ["I'm not watching. I'm watering.", "That's twice you've been past. I keep a count.", "Third couch that yard's had. I've got a list."],
  alone: ["No dog today. I'd noticed. I notice everything."],
  two: ['Morning. Nice day for it.', 'Quiet street, this. Mostly.'],
  tradie: ['Yeah. Nah. That\'s a big job, that.', 'Back tomorrow.'],
  walk: ["It's a dead end. Everyone finds out the same way."],
  lot: ['That lot over the back had the music on till all hours.', "Don't mind the smoke. It's that lot over the back."],
  her: { couch: 'A couch. Outside. Finally, people who get it.', bath: 'A bath with nobody making me get in. Lovely.', lane: 'Forty dogs. One of them was a cat.' },
};
export const FAR_WORDS = overlay(FAR_WORDS_EN, ZH.FAR_WORDS);

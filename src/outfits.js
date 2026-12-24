export const PYJAMAS = 0, EVERYDAY = 1, DRESSED_BY = 9;
export const OUTFITS = {
  victor: [{ top: '#9a9fa4', sleeve: 'short', hood: false, legs: '#33405a', shorts: true, shoe: '#4a4d52' }, {},
    { top: '#e9e8e3', sleeve: 'short', hood: false, legs: '#2f3e5a', shorts: true },
    { top: '#2f3e5a', sleeve: 'long', hood: false, legs: '#a8986f' }],
  emily: [{ top: '#f1ede4', sleeve: 'short', legs: '#9bb7d4', shorts: true, shoe: '#e6d6cb' }, {},
    { top: '#26272a', sleeve: 'long', legs: '#3d4e6a', shorts: false },
    { top: '#e4b7b0', sleeve: 'short', legs: '#efe4d0', shorts: true }],
};
export const outfitsOf = who => OUTFITS[who] || OUTFITS.victor;
export const outfitAt = hour => (hour < DRESSED_BY ? PYJAMAS : EVERYDAY);

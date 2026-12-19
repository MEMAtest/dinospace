// New writing never overwrites an older project or a generated book.
export function loadCreative(key, fresh, valid, storage) {
  try {
    const raw = (storage ?? localStorage).getItem(key);
    if (raw === null) return {value:fresh, raw};
    const value = JSON.parse(raw);
    if (valid(value)) return {value,raw};
  } catch { /* Keep an unreadable copy intact. */ }
  return {value:fresh,blocked:true};
}

export function saveCreative(key, prior, value, storage) {
  try {
    const target = storage ?? localStorage;
    if (!prior.blocked && target.getItem(key) === prior.raw) {
      const raw = JSON.stringify(value);
      target.setItem(key,raw);
      if (target.getItem(key) === raw) return {value,raw};
    }
  } catch { /* Keep unsaved edits visible for copying. */ }
  return {...prior,value,failed:true};
}

export const planets = ['Earth','Mars','Saturn'];
export const cardWords = text => text.trim().split(/\s+/u).filter(word=>/[\p{L}\p{N}]/u.test(word)).length;
export const blankCard = i => ({planet:planets[i%3],message:'',stamped:false});
export function validCards(value) {
  return Number.isInteger(value?.at) && value.at >= 0 && Array.isArray(value.cards) &&
    value.at < value.cards.length && value.cards.every(c=>c && planets.includes(c.planet) &&
      typeof c.message==='string' && c.message.length<=220 && typeof c.stamped==='boolean' &&
      (!c.stamped || cardWords(c.message)>=4));
}

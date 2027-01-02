// From the Block Builder straight to Code Cadets: which of his creations he wants to program.
let waiting = null;
export const bring = (id) => {
  waiting = id;
};
export const brought = () => waiting;
export const taken = () => {
  waiting = null;
};

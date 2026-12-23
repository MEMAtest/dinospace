// Who is waiting, who is on the train and where they want to go.
export const PETS = ['kitten', 'puppy', 'bunny', 'chick', 'panda'];
export const HOME_TARGET = { little: 8, big: 12 };

const pick = (list, random) => list[Math.floor(random() * list.length) % list.length];

export function waitingAt(station, stations, seats, big, random = Math.random) {
  const count = Math.min(seats, 1 + Math.floor(random() * (big ? 3 : 2)));
  const start = Math.floor(random() * PETS.length);
  const others = Array.from({ length: stations }, (_, i) => i).filter((i) => i !== station);
  return Array.from({ length: Math.max(1, count) }, (_, i) => ({ pet: PETS[(start + i) % PETS.length], to: big ? pick(others, random) : null }));
}

export const newTrip = (stations, seats, big, random) => ({
  waiting: Array.from({ length: stations }, (_, i) => waitingAt(i, stations, seats, big, random)),
  seats: Array(seats).fill(null),
});

// Everyone whose stop this is gets off. With no ticket, the next stop will do.
export function alight(trip, station) {
  const off = [], here = (rider) => rider && (rider.to === null || rider.to === station);
  trip.seats.forEach((rider, seat) => { if (here(rider)) off.push({ seat, pet: rider.pet }); });
  return { off, trip: { ...trip, seats: trip.seats.map((rider) => (here(rider) ? null : rider)) } };
}

export function board(trip, station, index) {
  const rider = trip.waiting[station]?.[index], seat = trip.seats.indexOf(null);
  if (!rider || seat < 0) return null;
  const waiting = trip.waiting.map((list, i) => (i === station ? list.map((pet, j) => (j === index ? null : pet)) : list));
  return { seat, trip: { waiting, seats: trip.seats.map((old, i) => (i === seat ? rider : old)) } };
}

export const canBoard = (trip, station) => trip.seats.includes(null) && trip.waiting[station].some(Boolean);

// New faces arrive once the train has pulled away.
export const refill = (trip, station, big, random) => ({
  ...trip,
  waiting: trip.waiting.map((list, i) => (i === station && !list.some(Boolean) ? waitingAt(station, trip.waiting.length, trip.seats.length, big, random) : list)),
});

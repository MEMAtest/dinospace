// What is said in Car Town, and the names of its places.
export const STOP_PIC = Object.freeze({ garage: '🔧', fuel: '⛽', wash: '🧽', signs: '🚸', digger: '🏗️', bus: '🚌', ramp: '🏁', parking: '🅿️', beach: '🏖️' }); // prettier-ignore
export const STOP_NAME = Object.freeze({
  garage: 'Garage',
  fuel: 'Fuel station',
  wash: 'Car wash',
  tyres: 'Tyre shop',
  signs: 'Driving school',
  digger: 'Building site',
  bus: 'Bus station',
  ramp: 'Test track',
  parking: 'Car park',
  beach: 'Beach',
});
// On his first visit.
export const STOP_SAY = Object.freeze({
  garage: 'This is your garage. Here you can see how a car works inside!',
  fuel: 'The fuel station! Some cars drink petrol, and some cars need a plug.',
  wash: 'The car wash! Water, soap and big brushes.',
  tyres: 'The tyre shop! Soft tyres full of air make the ride smooth.',
  signs: 'The driving school! Road signs talk to drivers with pictures.',
  digger: 'The building site! Strong machines are at work here.',
  bus: 'The bus station! One bus can carry as many people as lots of cars.',
  ramp: 'The test track! Here we find out how far a car can roll.',
  parking: 'The car park! Every car needs a space to rest.',
  beach: 'The beach! Can you hear the sea?',
});
export const KIND_NAME = Object.freeze({
  mini: 'Little car',
  electric: 'Electric car',
  sports: 'Sports car',
  jeep: 'Jeep',
  bus: 'Bus',
  tipper: 'Tipper lorry',
  tractor: 'Tractor',
  icecream: 'Ice cream van',
});
export const KIND_SAY = Object.freeze({
  mini: 'A little car! It burns petrol in its engine, and it fits into small spaces.',
  electric: 'An electric car! It has a big battery and no smoke at all.',
  sports: 'A sports car! It is low and smooth, so the air slides over it.',
  jeep: 'A jeep! All four wheels push, so it can drive through mud.',
  bus: 'A bus! It has seats for lots of people.',
  tipper: 'A tipper lorry! Its back goes up, and the sand slides out.',
  tractor: 'A tractor! Its huge wheels do not sink into the field.',
  icecream: 'An ice cream van! There is a freezer inside to keep it cold.',
});
export const TOW_NAME = Object.freeze({ caravan: 'Caravan', boat: 'Boat', pony: 'Pony' });
export const TOW_SAY = Object.freeze({
  caravan: 'A caravan! It is a little house on wheels.',
  boat: 'A boat! It rides behind you to the sea.',
  pony: 'A pony! Drive gently, please.',
});
export const SAY = Object.freeze({
  hello: 'Welcome to Car Town! Press the green button, and your car will go.',
  back: 'Your car is waiting! Where shall we drive today?',
  go: 'Press the green button to drive!',
  job: 'Tap the round picture. There is something to do here!',
  way: 'Left or right? Tap an arrow!',
  wish: 'Can you take me there, please?',
  aboard: 'Hop in! Look at the picture, that is where we are going.',
  thanks: 'We are here! Thank you for driving me!',
  red: 'Red light! Red means stop.',
  green: 'Green light! Off you go!',
  walk: 'Stop! Somebody wants to cross the road.',
  walked: 'Now the road is free. Off you go!',
  wait: 'Not yet! Wait until it is safe.',
  ring: 'A roundabout! Round and round we go.',
  map: 'This is your town. Tap a place, and your car will find the way.',
  chosen: 'Good choice! Now press the green button.',
  car: 'Which car do you want to drive?',
  stamp: 'A gold stamp for your driving pass!',
  all: 'All ten gold stamps! You are a real driver, and you get the golden paint!',
  ride: 'Beep beep! Here we go!',
});
export const TOWN_LINES = Object.freeze([STOP_SAY, KIND_SAY, TOW_SAY, SAY].flatMap((one) => Object.values(one)));

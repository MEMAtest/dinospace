// Trails use museum catalogue traits. Mixed or uncertain diets accept both samples.
// The nest station stands for family life, including live birth in the sea.
const traits = {
  trex: ['meat','My thick teeth could crush bone.','Two strong legs carried me. My tail kept me balanced.','Young T. rex had longer, slimmer legs for their size.','My fossils come from western North America.'],
  trike: ['plants','My beak snipped plants. Rows of teeth sliced them up.','I walked on four sturdy legs.','Baby Triceratops had tiny horns that grew as they grew.','I lived alongside T. rex in North America.'],
  spino: ['fish','My long jaws and cone-shaped teeth caught slippery fish.','My deep tail could push against the water.','Like other dinosaurs, I started life in an egg.','I lived near rivers in northern Africa.'],
  stego: ['plants','I nibbled plants with a small beak.','My back legs were longer than my front legs.','Young Stegosaurus had smaller plates than adults.','I lived long before T. rex appeared.'],
  brachio: ['plants','My long neck let me browse high in trees.','My front legs were longer than my back legs.','Even giant dinosaurs began inside eggs.','People found my bones in Colorado.'],
  ankyl: ['plants','I cropped low plants with a broad beak.','Four legs supported my wide, heavy body.','My dinosaur family laid eggs on land.','I lived in North America near the end of dinosaur times.'],
  para: ['plants','I ground up plants with many little teeth.','I could move on two legs or four.','My head crest grew longer as I grew up.','My hollow crest may have helped me make deep sounds.'],
  raptor: ['meat','Small animals were on my menu.','I balanced on two legs with a stiff tail.','My close relatives sat on their eggs like birds.','Feather marks show up on my arm bones.'],
  allo: ['meat','My teeth had little edges like a saw.','My long tail balanced my head as I walked.','Young Allosaurus had slimmer bodies than adults.','Many of my bones were found in Utah.'],
  dillo: ['meat','I had curved teeth for eating meat.','I walked on two legs.','I hatched from an egg, like other dinosaurs.','My fossils were found in Arizona.'],
  carno: ['meat','My deep, short jaws held sharp teeth.','Strong muscles joined my legs to my tail.','I began inside an egg.','Scientists found my bones in Argentina.'],
  cory: ['plants','My broad beak gathered plants.','I could walk on four legs or stand on two.','My head crest grew as I got bigger.','My fossils were found in Canada.'],
  pachy: ['plants','Small teeth could chew soft plants.','I walked on two back legs.','My round skull may have thickened as I grew.','Fossils of my skull come from North America.'],
  iguano: ['plants','My broad beak could crop leaves.','I could move on two legs or four.','I hatched from an egg on land.','A whole group of us was found in a Belgian mine.'],
  galli: ['both','Plants and small animals are both possible foods.','My long legs helped me run on two feet.','Like other dinosaurs, I hatched from an egg.','My bones were found in the Gobi Desert.'],
  compy: ['meat','A little lizard was found inside one of my fossils.','I ran on two legs.','I started life in an egg.','People found my fossils in Germany and France.'],
  theri: ['plants','I probably pulled leafy branches towards me.','I walked on two legs with broad feet.','Like other dinosaurs, I hatched from an egg.','My fossils were found in Mongolia.'],
  sauro: ['plants','My small teeth could cut soft leaves.','I walked close to the ground on four legs.','I hatched on land from an egg.','Long spikes protected my shoulders.'],
  ovira: ['both','I may have eaten plants and small animals.','I stood on two legs like a big bird.','My relatives sat on nests to protect their eggs.','The first Oviraptor was found in Mongolia.'],
  elasmo: ['fish','My pointed teeth could catch small fish.','Four flippers helped me swim.','A fossil shows that a relative gave birth to a live baby.','A sea once covered Kansas, where my bones were found.'],
  mosa: ['fish','I ate fish and other sea animals.','I steered with four paddle-shaped limbs.','Baby mosasaurs were born in the water.','I was a sea-going relative of lizards.'],
  ichthyosaurus: ['fish','I hunted fish and squid-like animals.','My tail swung from side to side.','My babies were born alive in the water.','My big eyes helped me see underwater.'],
  ptero: ['fish','I could catch small animals such as fish.','One long finger supported each wing.','Flying reptiles laid eggs with thin shells.','My fossils were found in Germany.'],
  pteranodon: ['fish','I caught fish with my long beak.','I could glide over the sea on long wings.','My flying reptile family laid eggs.','I had a beak without teeth.'],
};

export function expeditionFor(creature) {
  const [food, meal, movement, young, range] = traits[creature.id];
  const sea = ['elasmo','mosa','ichthyosaurus'].includes(creature.id);
  const sky = ['ptero','pteranodon'].includes(creature.id);
  return {
    food, biome: sea ? 'sea' : sky ? 'sky' : creature.id === 'spino' ? 'river' : 'land',
    facts: { food: meal, tracks: movement, egg: young, fossil: creature.feature, lookout: range },
  };
}

export function discover(trail, target) {
  if (['fish','meat','plants'].includes(target)) {
    if (trail.food !== 'both' && target !== trail.food) return null;
    return 'food';
  }
  return Object.hasOwn(trail.facts, target) ? target : null;
}

const journalKey = (player,id) => player + '_expedition_v1_' + id;
export function readTrail(storage,player,id) {
  const entries = JSON.parse(storage.getItem(journalKey(player,id)) ?? '[]');
  if (!Array.isArray(entries) || !entries.every(key => typeof key === 'string')) throw Error('Unreadable discoveries');
  return [...new Set(entries)];
}
export function recordFind(storage,player,id,key) {
  const entries = readTrail(storage,player,id);
  if (!entries.includes(key)) {
    entries.push(key);
    storage.setItem(journalKey(player,id),JSON.stringify(entries));
  }
  return entries;
}

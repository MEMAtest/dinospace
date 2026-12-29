// Eight friends to colour, drawn with round, simple shapes. Later regions sit on top of earlier ones.
const region = (id, name, d) => ({ id, name, d });
const ring = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const disk = (id, name, x, y, r) => region(id, name, ring(x, y, r));
const soft = (x, y, w, h, r) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
const eye = (x, y, r) => [
  { d: ring(x, y, r), fill: '#263044' },
  { d: ring(x + r * 0.32, y - r * 0.36, r * 0.34), fill: '#ffffff' },
];

export const FRIEND_COLOURING_PICTURES = {
  fish: {
    label: 'Fish',
    regions: [
      region('tail', 'Tail', 'M300 352 Q220 300 150 190 Q80 230 120 350 Q80 470 150 512 Q220 405 300 352 Z'),
      region('top-fin', 'Top fin', 'M410 230 Q440 90 600 96 Q700 104 690 230 Z'),
      region('low-fin', 'Lower fin', 'M450 480 Q470 604 590 612 Q640 560 610 474 Z'),
      region('body', 'Body', 'M250 352 Q390 188 590 190 Q800 200 868 352 Q800 508 590 514 Q390 516 250 352 Z'),
      region('stripe-one', 'Back stripe', 'M392 246 Q452 352 392 458 L458 494 Q526 352 458 210 Z'),
      region('stripe-two', 'Front stripe', 'M560 191 Q630 352 560 513 L630 511 Q704 352 630 193 Z'),
      region('side-fin', 'Side fin', 'M496 340 Q420 330 396 392 Q440 430 510 392 Z'),
    ],
    details: [...eye(766, 306, 27), { d: 'M790 398 q30 6 44 -20 M420 372 q30 -8 60 -4', width: 6 }],
  },
  octopus: {
    label: 'Octopus',
    regions: [
      region('back-arms', 'Back arms', 'M390 420 Q330 500 352 602 Q372 668 432 640 Q466 612 426 584 Q418 510 474 446 Z M610 420 Q670 500 648 602 Q628 668 568 640 Q534 612 574 584 Q582 510 526 446 Z'),
      region('left-arm', 'Left arm', 'M340 364 Q214 404 164 520 Q138 616 222 620 Q288 610 246 552 Q288 480 416 440 Z'),
      region('right-arm', 'Right arm', 'M660 364 Q786 404 836 520 Q862 616 778 620 Q712 610 754 552 Q712 480 584 440 Z'),
      region('middle-arm', 'Middle arm', 'M452 424 Q440 560 464 626 Q500 672 536 626 Q560 560 548 424 Z'),
      region('head', 'Head', 'M500 66 C322 66 270 214 306 342 Q334 446 500 446 Q666 446 694 342 C730 214 678 66 500 66 Z'),
      region('spots', 'Spots', `${ring(392, 156, 30)} ${ring(470, 112, 20)} ${ring(622, 146, 26)}`),
      region('cheeks', 'Cheeks', `${ring(372, 330, 30)} ${ring(628, 330, 30)}`),
      region('eyes', 'Eyes', `${ring(430, 256, 48)} ${ring(570, 256, 48)}`),
    ],
    details: [...eye(438, 262, 23), ...eye(562, 262, 23), { d: 'M452 346 q48 46 96 0', width: 7 }],
  },
  whale: {
    label: 'Whale',
    regions: [
      region('spout', 'Water', 'M592 196 Q590 118 520 112 Q536 54 602 86 Q632 34 676 82 Q748 58 742 118 Q668 122 650 196 Z'),
      region('tail', 'Tail', 'M232 386 Q196 330 198 276 Q104 286 66 196 Q150 164 214 224 Q262 152 356 176 Q338 262 262 290 Q272 330 312 358 Z'),
      region('body', 'Body', 'M210 368 Q318 186 580 184 Q858 188 890 384 Q884 564 630 580 H458 Q262 562 210 368 Z'),
      region('belly', 'Tummy', 'M372 540 Q560 420 889 404 Q872 566 630 580 H458 Q408 574 372 540 Z'),
      region('fin', 'Fin', 'M520 452 Q470 570 548 646 Q628 590 630 452 Z'),
    ],
    details: [...eye(752, 330, 25), { d: 'M800 414 q34 14 62 -14 M480 520 q90 -44 190 -62 M660 540 q80 -30 180 -46', width: 6 }],
  },
  car: {
    label: 'Racing car',
    regions: [
      region('wing', 'Back wing', 'M96 296 H262 V330 H226 L240 372 H150 L138 330 H96 Z'),
      region('body', 'Car body', 'M104 474 Q104 382 214 366 L318 354 Q404 222 530 222 Q658 222 722 346 L838 374 Q910 392 910 470 Q908 520 872 520 H146 Q104 520 104 474 Z'),
      region('window', 'Windows', 'M506 258 V350 H374 Q424 262 506 258 Z M544 258 Q628 264 672 350 H544 Z'),
      region('stripe', 'Stripe', 'M122 408 H868 Q904 424 908 452 H106 Q108 424 122 408 Z'),
      disk('badge', 'Badge', 522, 430, 46),
      region('lights', 'Light', 'M838 378 Q890 384 902 414 L846 410 Z'),
      region('wheels', 'Tyres', `${ring(268, 520, 80)} ${ring(742, 520, 80)}`),
      region('hubs', 'Wheel hubs', `${ring(268, 520, 40)} ${ring(742, 520, 40)}`),
    ],
    details: [
      { d: 'M522 402 l8 18 20 2 -15 13 5 20 -18 -11 -18 11 5 -20 -15 -13 20 -2 Z', fill: '#263044' },
      { d: 'M268 496 v48 M244 520 h48 M742 496 v48 M718 520 h48 M566 382 h40', width: 6 },
    ],
  },
  robot: {
    label: 'Robot',
    regions: [
      region('aerial', 'Aerial', `M488 78 H512 V130 H488 Z ${ring(500, 52, 28)}`),
      region('ears', 'Ears', `${soft(318, 176, 50, 90, 20)} ${soft(632, 176, 50, 90, 20)}`),
      region('arms', 'Arms', `${soft(238, 366, 92, 172, 44)} ${soft(670, 366, 92, 172, 44)}`),
      region('hands', 'Hands', `${ring(284, 560, 42)} ${ring(716, 560, 42)}`),
      region('legs', 'Legs', `${soft(388, 540, 78, 92, 16)} ${soft(534, 540, 78, 92, 16)}`),
      region('feet', 'Feet', `${soft(352, 612, 130, 54, 26)} ${soft(518, 612, 130, 54, 26)}`),
      region('body', 'Body', soft(320, 342, 360, 226, 46)),
      region('head', 'Head', soft(350, 112, 300, 216, 56)),
      region('face', 'Face', soft(386, 150, 228, 140, 40)),
      region('panel', 'Front panel', soft(374, 384, 252, 110, 26)),
      region('buttons', 'Buttons', `${ring(428, 438, 24)} ${ring(500, 438, 24)} ${ring(572, 438, 24)}`),
    ],
    details: [...eye(452, 212, 23), ...eye(548, 212, 23), { d: 'M462 256 q38 26 76 0 M400 528 h200 M452 328 v14 M548 328 v14', width: 6 }],
  },
  dragon: {
    label: 'Dragon',
    regions: [
      region('fire', 'Fire', 'M822 206 Q884 160 966 196 Q922 212 956 246 Q884 268 816 236 Z'),
      region('tail', 'Tail', 'M388 472 Q250 566 146 470 Q104 424 96 372 L48 384 L92 282 L170 350 L136 362 Q160 430 226 440 Q290 438 372 380 Z'),
      region('wing', 'Wing', 'M452 356 Q392 166 194 130 Q236 186 214 238 Q276 236 288 292 Q346 290 366 398 Z'),
      region('spikes', 'Spikes', 'M470 240 L392 216 L462 180 Z M486 176 L430 114 L512 124 Z M536 122 L526 50 L590 98 Z'),
      region('back-leg', 'Back leg', 'M394 512 Q376 604 352 646 H484 Q498 600 492 546 Z'),
      region('body', 'Body', 'M348 432 Q346 290 494 268 Q642 280 654 432 Q656 592 502 600 Q352 592 348 432 Z'),
      region('belly', 'Tummy', 'M556 316 Q658 372 646 470 Q628 576 534 594 Q592 470 536 356 Z'),
      region('front-leg', 'Front leg', 'M534 528 Q556 604 544 646 H672 Q660 580 616 520 Z'),
      region('head', 'Head', 'M478 306 Q432 142 562 98 Q656 74 716 130 Q820 146 830 208 Q826 270 710 264 Q672 316 600 322 Q530 330 478 306 Z'),
      region('arm', 'Arm', 'M592 396 Q690 372 716 416 Q718 456 612 452 Z'),
    ],
    details: [...eye(640, 170, 23), { d: ring(790, 188, 6), fill: '#263044' }, { d: 'M720 236 q50 12 96 -14 M584 416 q34 -8 52 0 M592 470 q30 -8 48 0 M584 524 q26 -8 42 0 M382 630 v14 M418 630 v14 M582 630 v14 M618 630 v14', width: 6 }],
  },
  balloon: {
    label: 'Hot air balloon',
    regions: [
      region('left', 'Left stripe', 'M500 44 C316 44 232 156 240 268 C250 390 380 456 436 510 C382 432 346 342 344 262 C344 158 414 78 500 44 Z'),
      region('left-middle', 'Second stripe', 'M500 44 C414 78 344 158 344 262 C346 342 382 432 436 510 L478 510 C454 420 440 340 440 262 C440 160 466 86 500 44 Z'),
      region('middle', 'Middle stripe', 'M500 44 C466 86 440 160 440 262 C440 340 454 420 478 510 L522 510 C546 420 560 340 560 262 C560 160 534 86 500 44 Z'),
      region('right-middle', 'Fourth stripe', 'M500 44 C586 78 656 158 656 262 C654 342 618 432 564 510 L522 510 C546 420 560 340 560 262 C560 160 534 86 500 44 Z'),
      region('right', 'Right stripe', 'M500 44 C684 44 768 156 760 268 C750 390 620 456 564 510 C618 432 654 342 656 262 C656 158 586 78 500 44 Z'),
      region('rim', 'Rim', soft(424, 502, 152, 30, 14)),
      region('ropes', 'Ropes', 'M438 530 H450 L456 586 H444 Z M550 530 H562 L556 586 H544 Z M494 530 H506 V586 H494 Z'),
      region('basket', 'Basket', soft(430, 582, 140, 84, 22)),
    ],
    details: [{ d: 'M436 610 h128 M436 636 h128 M466 584 v80 M500 584 v80 M534 584 v80', width: 5 }],
  },
  unicorn: {
    label: 'Unicorn',
    regions: [
      region('tail', 'Tail', 'M318 372 Q212 300 170 410 Q164 500 96 540 Q226 598 268 484 Q276 432 336 430 Z'),
      region('far-legs', 'Far legs', 'M362 480 L352 632 H414 L432 490 Z M592 480 L606 632 H668 L668 470 Z'),
      region('horn', 'Horn', 'M690 130 L748 22 L750 142 Z'),
      region('body', 'Body', 'M296 414 Q300 314 420 312 L560 308 Q590 216 640 160 Q692 104 768 142 Q800 166 862 238 Q884 284 836 300 Q790 304 754 278 Q720 318 704 402 Q700 506 584 512 H396 Q298 504 296 414 Z'),
      region('ear', 'Ear', 'M664 150 L656 84 L712 124 Z'),
      region('mane', 'Mane', 'M690 118 Q560 124 556 238 Q486 278 520 372 Q604 366 610 298 Q656 268 648 214 Q706 186 726 126 Z'),
      region('near-legs', 'Near legs', 'M304 450 L292 632 H362 L384 500 Z M534 500 L542 632 H612 L624 490 Z'),
      region('hooves', 'Hooves', 'M288 612 H366 V650 H288 Z M352 612 H352 M538 612 H616 V650 H538 Z'),
    ],
    details: [...eye(762, 206, 18), { d: 'M822 274 q18 0 26 -14 M704 104 l40 16 M718 78 l28 12 M560 250 q34 -14 50 -44 M546 320 q34 -8 52 -36 M200 420 q-6 60 -50 100 M842 246 h1', width: 6 }],
  },
};

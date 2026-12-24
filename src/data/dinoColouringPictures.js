// Three dinosaurs to colour. Later regions sit on top of earlier ones.
const region = (id, name, d) => ({ id, name, d });
const disk = (id, name, x, y, r) => region(id, name, `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`);

export const DINO_COLOURING_PICTURES = {
  trex: {
    label: 'T-rex',
    regions: [
      region('ground', 'Grass', 'M110 610 Q180 560 250 605 Q340 565 430 608 Q540 570 640 608 Q750 565 890 610 L890 650 L110 650 Z'),
      region('far-leg', 'Back leg', 'M468 452 L450 560 Q405 570 405 604 L512 604 L540 470 Z'),
      region('tail', 'Tail', 'M400 350 Q260 370 120 280 Q170 450 330 480 Q390 495 440 470 Z'),
      region('body', 'Body', 'M360 370 Q390 270 490 260 L520 170 Q600 190 660 290 Q670 420 590 485 Q500 540 410 495 Q345 450 360 370 Z'),
      region('head', 'Head', 'M490 262 Q455 120 560 82 Q640 55 760 90 Q850 110 846 180 Q840 215 790 218 L660 230 L780 262 Q790 310 720 315 Q640 325 600 290 Q545 300 490 262 Z'),
      region('belly', 'Tummy', 'M620 315 Q664 350 645 418 Q610 505 510 512 Q560 440 563 378 Q568 320 620 315 Z'),
      region('leg', 'Front leg', 'M455 410 Q540 390 570 455 Q585 510 545 540 L548 580 Q612 576 620 610 L478 610 L482 540 Q425 500 455 410 Z'),
      region('arm', 'Little arm', 'M618 342 Q680 330 712 372 L738 372 L718 388 L732 410 L705 403 Q668 382 620 388 Q596 366 618 342 Z'),
      disk('eye', 'Eye', 632, 142, 27),
    ],
    details: [
      { d: 'M638 146 a9 9 0 1 0 0.1 0 Z', fill: '#263044' },
      { d: 'M660 230 L678 248 L694 227 L712 244 L730 223 L748 240 L766 221 L790 218 M668 232 Q695 258 735 262 M792 135 q12 -10 22 0 M574 108 q45 -22 92 -5', width: 5 },
      { region: 'body', d: 'M430 330 q22 -14 40 2 M395 395 q22 -12 40 4 M470 372 q16 -12 34 -2 M250 410 q22 -4 36 12', width: 6 },
      { d: 'M560 610 v-18 M590 610 v-16 M430 604 v-14', width: 5 },
    ],
  },
  stegosaurus: {
    label: 'Stegosaurus',
    regions: [
      region('sun', 'Sun', 'M790 70 a58 58 0 1 0 0.1 0 Z'),
      region('ground', 'Grass', 'M90 590 Q190 545 290 588 Q400 548 500 590 Q620 548 720 588 Q820 550 910 590 L910 645 L90 645 Z'),
      region('plate-one', 'Small back plate', 'M262 320 L236 232 L312 214 L338 292 Z'),
      region('plate-two', 'Back plate', 'M330 282 L338 146 L430 196 L430 262 Z'),
      region('plate-three', 'Big back plate', 'M420 252 L482 110 L560 236 Z'),
      region('plate-four', 'Front plate', 'M552 256 L648 164 L668 298 Z'),
      region('plate-five', 'Little front plate', 'M650 310 L734 266 L724 366 Z'),
      region('far-legs', 'Far legs', 'M352 460 L340 586 L408 586 L424 470 Z M590 465 L606 586 L674 586 L660 450 Z'),
      region('tail', 'Tail', 'M300 345 Q190 390 100 345 Q150 470 330 485 Z'),
      region('spikes', 'Tail spikes', 'M122 362 L78 290 L150 352 Z M165 385 L150 302 L196 376 Z M128 395 L60 420 L150 418 Z'),
      region('body', 'Body', 'M265 390 Q300 245 500 240 Q690 245 730 390 Q745 500 500 512 Q260 505 265 390 Z'),
      region('head', 'Head', 'M690 360 Q760 340 790 380 Q870 370 885 425 Q895 478 830 485 Q780 490 755 455 Q720 470 695 445 Z'),
      region('legs', 'Near legs', 'M300 440 Q370 420 390 480 L385 600 L305 600 L312 520 Q285 490 300 440 Z M620 470 Q660 420 715 440 Q720 490 695 520 L705 600 L625 600 Z'),
    ],
    details: [
      { d: 'M838 408 a10 10 0 1 0 0.1 0 Z', fill: '#263044' },
      { d: 'M835 450 q25 14 48 -4 M325 598 v-18 M355 598 v-18 M645 598 v-18 M675 598 v-18', width: 5 },
      { region: 'body', d: 'M370 340 a22 18 0 1 0 0.1 0 M470 385 a28 22 0 1 0 0.1 0 M560 320 a20 16 0 1 0 0.1 0 M630 385 a18 15 0 1 0 0.1 0', width: 5 },
    ],
  },
  longneck: {
    label: 'Long neck',
    regions: [
      region('cloud', 'Cloud', 'M140 170 Q110 110 180 105 Q205 55 270 85 Q340 60 355 120 Q410 135 380 180 Z'),
      region('water', 'Pond', 'M95 585 Q180 550 265 585 T435 585 T605 585 T775 585 T905 578 L905 650 L95 650 Z'),
      region('far-legs', 'Far legs', 'M330 455 L318 575 L382 575 L400 470 Z M548 460 L560 575 L624 575 L614 440 Z'),
      region('tail', 'Tail', 'M290 370 Q180 360 90 450 Q70 490 95 500 Q190 430 320 475 Z'),
      region('neck', 'Long neck', 'M530 370 Q640 330 650 200 Q655 90 735 75 L760 140 Q725 150 728 230 Q730 420 610 470 Z'),
      region('body', 'Body', 'M255 420 Q270 290 440 288 Q620 290 645 405 Q660 520 450 525 Q250 525 255 420 Z'),
      region('head', 'Head', 'M720 78 Q750 40 820 55 Q890 72 885 122 Q878 168 815 160 Q765 155 745 140 Q700 130 720 78 Z'),
      region('legs', 'Near legs', 'M300 455 Q360 440 390 480 L385 595 L305 595 Z M520 465 Q570 420 620 450 L605 595 L525 595 Z'),
      region('leaf', 'Snack leaf', 'M862 138 Q930 110 952 160 Q905 205 862 138 Z'),
    ],
    details: [
      { d: 'M804 88 a11 11 0 1 0 0.1 0 Z', fill: '#263044' },
      { d: 'M835 132 q22 10 42 -8 M868 143 L930 168 M325 593 v-18 M360 593 v-18 M545 593 v-18 M580 593 v-18 M140 615 q30 -12 60 0 M700 618 q30 -12 60 0', width: 5 },
      { region: 'body', d: 'M330 350 q25 -30 55 -8 M410 338 q25 -30 55 -8 M495 345 q25 -30 55 -6 M672 250 h34 M668 300 h38 M660 350 h36', width: 6 },
    ],
  },
};

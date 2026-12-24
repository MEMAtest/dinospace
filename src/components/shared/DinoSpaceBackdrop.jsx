import './dinoSpaceBackdrop.css';

// Animated living background using real 3D-rendered DinoSpace assets:
// glowing 3D Earth & Saturn, soaring 3D Rocket, strolling 3D Dinosaur,
// cruising 3D Fire Truck, and twinkling starlight over plush atmospheric skies.
const STARS = [
  { left: '5%', top: '7%', size: 7, delay: '0s' },
  { left: '15%', top: '14%', size: 5, delay: '1.1s' },
  { left: '28%', top: '5%', size: 9, delay: '0.5s' },
  { left: '43%', top: '10%', size: 6, delay: '1.8s' },
  { left: '58%', top: '6%', size: 8, delay: '0.9s' },
  { left: '72%', top: '12%', size: 5, delay: '2.2s' },
  { left: '85%', top: '8%', size: 9, delay: '0.3s' },
  { left: '94%', top: '17%', size: 6, delay: '1.5s' },
  { left: '11%', top: '26%', size: 5, delay: '2.6s' },
  { left: '52%', top: '19%', size: 7, delay: '1.3s' },
  { left: '80%', top: '24%', size: 6, delay: '0.7s' },
];

const DinoSpaceBackdrop = ({ variant = 'home' }) => (
  <div className={`ds-backdrop ds-backdrop--${variant}`} aria-hidden="true">
    {/* Soft layered atmospheric sky aurora */}
    <div className="ds-backdrop__glow ds-backdrop__glow--a" />
    <div className="ds-backdrop__glow ds-backdrop__glow--b" />
    <div className="ds-backdrop__glow ds-backdrop__glow--c" />

    {/* Twinkling upper starlight */}
    <div className="ds-backdrop__stars">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="ds-star"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            animationDelay: s.delay,
          }}
        />
      ))}
    </div>

    {/* Real 3D-rendered planets floating gently in the sky */}
    <img src="/models/solar-v1/saturn.png" alt="" className="ds-3d ds-3d--saturn" loading="eager" />
    <img src="/models/solar-v3/earth.png" alt="" className="ds-3d ds-3d--earth" loading="eager" />

    {/* Real 3D Rocket soaring smoothly across the sky */}
    <div className="ds-rocket-track">
      <img src="/art/catalog-v3/game-rocketbuilder.webp" alt="" className="ds-3d ds-3d--rocket" loading="eager" />
    </div>

    {/* Soft atmospheric horizon + real 3D Dinosaur & Fire Truck parade */}
    <div className="ds-horizon">
      <div className="ds-horizon__mist" />
      <div className="ds-parade ds-parade--dino">
        <img src="/art/catalog-v3/game-dino.webp" alt="" className="ds-3d ds-3d--dino" loading="eager" />
      </div>
      <div className="ds-parade ds-parade--truck">
        <img src="/art/catalog-v3/game-firerescue.webp" alt="" className="ds-3d ds-3d--truck" loading="eager" />
      </div>
      <div className="ds-parade ds-parade--train">
        <img src="/art/catalog-v3/game-trainbuilder.webp" alt="" className="ds-3d ds-3d--train" loading="eager" />
      </div>
    </div>
  </div>
);

export default DinoSpaceBackdrop;

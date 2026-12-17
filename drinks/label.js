// One wrap, with the seam at the back of the can. Distances are print pixels.
const inks = [
  { light:'#ffae29', base:'#ff6314', deep:'#eb3911', rind:'#ffb709', pulp:'#fa4324', pulp2:'#ff7018', ink:'#60170d', green:'#115739' },
  { light:'#ffaeb7', base:'#ff6387', deep:'#de2e63', rind:'#ffb645', pulp:'#fa315c', pulp2:'#ff8072', ink:'#640e36', green:'#075647' },
  { light:'#cfe839', base:'#83c934', deep:'#1c9b66', rind:'#a8cc1c', pulp:'#bddd22', pulp2:'#e0ed61', ink:'#073e27', green:'#01674c' },
];
const cream = '#fff8ce';
const tau = 2 * Math.PI;

function surface(width, height) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width,height);
  return Object.assign(document.createElement('canvas'), {width,height});
}

export function drawLabel(index, name, logo) {
  const sheet = surface(2048,1408);
  const g = sheet.getContext('2d', { alpha: false });
  const c = inks[index];
  let seed = 1729;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  function paint(path, colour) {
    g.fillStyle = colour;
    g.fill(new Path2D(path));
  }

  function disk(x, y, r, colour) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.fillStyle = colour;
    g.fill();
  }

  function place(x, y, angle, scale, draw) {
    g.save();
    g.translate(x,y);
    g.rotate(angle);
    g.scale(scale,scale);
    draw();
    g.restore();
  }

  function text(content, x, y, font, colour, spacing = 0) {
    g.font = font;
    g.fillStyle = colour;
    g.textAlign = 'center';
    g.letterSpacing = spacing + 'px';
    g.fillText(content,x,y);
  }

  function spark(x, y, size, colour = cream) {
    place(x,y,.18,size,() => paint('M0 -1 Q.12 -.12 .82 0 Q.12 .12 0 1 Q-.12 .12 -.82 0 Q-.12 -.12 0 -1Z',colour));
  }

  function leaf(x, y, angle, scale, tone) {
    place(x,y,angle,scale,() => {
      paint('M0 0 Q-18 -158 209 -123 Q189 37 0 0',tone);
      paint('M0 0 Q81 -74 176 -105 Q84 -60 0 9',c.light);
    });
  }

  function bloom(x,y,angle,size) {
    place(x,y,angle,size,() => {
      for(let i=0; i<6; i++) {
        g.rotate(tau/6);
        paint('M0 2 C-68 -72 -20 -114 0 -85 C29 -113 63 -68 0 2',cream);
      }
      disk(0,0,23,c.rind);
      disk(0,0,13,c.deep);
    });
  }

  function citrus() {
    disk(0,0,211,c.deep);
    disk(-6,1,203,c.rind);
    disk(-9,2,182,cream);
    g.translate(-9,2);
    for (let i=0; i<9; i++) {
      g.rotate(tau/9);
      paint('M35 -6 Q14 -15 32 -24 L129 -95 C153 -114 188 -9 160 -9Z',i%2 ? c.pulp : c.pulp2);
      paint('M70 -25 Q136 -60 140 -51 Q157 -37 70 -25',c.light);
      if(i%3===1) paint('M78 -45 Q111 -81 110 -61 Q99 -50 78 -45',cream);
    }
  }

  const base = g.createLinearGradient(0,0,0,sheet.height);
  base.addColorStop(0,c.light);
  base.addColorStop(.34,c.base);
  base.addColorStop(.7,c.deep);
  base.addColorStop(1,c.base);
  g.fillStyle=base;
  g.fillRect(0,0,sheet.width,sheet.height);
  g.translate(1024,0);

  // Large cut-paper waves continue around the shoulders into the side panels.
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    paint('M125 1010 Q338 941 380 658 Q435 462 686 482 Q484 601 510 857 Q548 1141 253 1265 Q392 1029 125 1010',c.light);
    paint('M89 1097 Q318 1070 438 820 Q577 522 759 687 Q571 715 543 931 Q513 1214 222 1350 Q295 1178 89 1097',c.base);
    paint('M305 1300 Q579 1045 670 1126 Q789 1189 754 1334 Q554 1209 305 1300',c.light);
    spark(319,234,33);
    disk(376,307,12,cream);
    spark(514,319,71);
    bloom(470,987,.4,.91);
    g.restore();
  }

  place(-691,690,-Math.PI/2,1,() => {
    text('F R U I T   •   H E R B S   •   F I Z Z',0,0,'900 36px "DM Sans"',cream,1);
  });
  place(708,690,Math.PI/2,1,() => {
    text('S M A L L   B A T C H   S O D A',0,0,'900 36px "DM Sans"',cream,1);
  });

  text('SPARKLING BOTANICAL SODA',0,205,'900 32px "DM Sans"',c.ink,3.3);
  const mark = surface(854,284);
  const m = mark.getContext('2d');
  m.drawImage(logo,0,0,854,284);
  m.globalCompositeOperation = 'source-in';
  place(0,386,-.125,1,() => {
    // Keep both ends of the wordmark on the readable part of the cylinder.
    g.scale(.85,.96);
    for (const [colour, dy] of [[c.ink,20],[c.ink,11],[cream,0]]) {
      m.fillStyle = colour;
      m.fillRect(0,0,854,284);
      g.drawImage(mark,-427,dy-142);
    }
  });

  leaf(45,716,-.21,1.29,c.green);
  leaf(-59,758,-1.94,1,c.green);
  leaf(165,890,.09,1.11,c.green);
  leaf(-149,830,-2.43,1.25,c.green);
  place(-18,801,-.25,1,citrus);
  bloom(174,920,.1,.97);
  bloom(251,859,.1,.42);
  leaf(72,985,.65,.88,c.green);
  leaf(-139,950,-2.92,1,c.green);
  spark(-236,623,58);
  spark(308,552,34);
  spark(-308,698,24);
  spark(306,986,55);
  spark(-285,1052,28);
  for(const [x,y,r] of [[267,672,10],[-302,566,12],[-223,976,12],[209,565,7],[-339,933,9],[-332,1113,15],[337,776,9]]) disk(x,y,r,cream);

  const [fruit,herb] = name.toUpperCase().split(' & ');
  text(fruit,0,1138,index===1?'69px Anton':'86px Anton',c.ink,1);
  text('& ' + herb,0,1223,'81px Anton',c.ink,1);
  text('330 ML    •    SOFT DRINK',0,1290,'800 25px "DM Sans"',c.ink,2.8);

  // Split the back artwork over both ends of the flat wrap.
  for (const seam of [-1024, 1024]) {
    place(seam,0,0,1,() => {
      g.drawImage(mark,-183,221,366,122);
      spark(0,387,27);
      text('WILD BY',0,505,'96px Anton',c.ink,1);
      text('NATURE.',0,608,'96px Anton',c.ink,1);
      g.fillStyle=cream;
      g.beginPath();
      g.roundRect(-200,657,400,360,24);
      g.fill();
      text('A LITTLE RITUAL',0,733,'900 36px "DM Sans"',c.ink,1);
      ['Chill your can.', 'Fill a glass with ice.', 'Pour slowly and finish', 'with a twist of peel.'].forEach((line,i) => {
        text(line,0,801+47*i,'700 32px "DM Sans"',c.ink);
      });
      text('330 ML    •    RECYCLE ME',0,1105,'900 26px "DM Sans"',cream,1.8);
      leaf(0,1245,-.2,.5,c.green);
      leaf(0,1245,-1.91,.45,c.green);
    });
  }

  // Condensation has a shaded top, a bright caustic below, and two softbox reflections.
  const bead = surface(64,64);
  const b=bead.getContext('2d');
  const lens=b.createRadialGradient(31,44,1,31,30,26);
  for(const [stop,rgba] of [[0,'#fffad9d9'],[.34,'#fffac655'],[.71,'#4f180522'],[.92,'#4c140860'],[1,'#ffffff6a']])
    lens.addColorStop(stop,rgba);
  b.shadowColor='#52150599';
  b.shadowBlur=5;
  b.shadowOffsetY=4;
  b.beginPath();
  b.arc(31,30,25,0,tau);
  b.fillStyle=lens;
  b.fill();
  b.shadowColor='transparent';
  b.fillStyle='white';
  b.beginPath();
  b.ellipse(21,14,8,3.8,-.63,0,tau);
  b.ellipse(45,17,2,3,-.6,0,tau);
  b.fill();
  for(let i=0; i<3700; i++) {
    const x = random()*2030-1015;
    const y = random()*1320+41;
    const size = 3+random()**6*30;
    const onText = Math.abs(x)<320 && (y<525 || y>1035) || Math.abs(x)>810 && y<1130;
    if(onText && size>11) continue;
    g.globalAlpha=.5+random()*.5;
    g.drawImage(bead,x,y,size,size*(1+random()*.34));
  }
  g.globalAlpha=1;
  return sheet;
}

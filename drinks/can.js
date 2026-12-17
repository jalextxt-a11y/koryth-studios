import { drawLabel } from './label.js';

// A panoramic studio with dark flags separating tall luminous panels. Three
// prefilters this once for the different roughnesses of the lid and the ink.
function studio(T) {
  const w=512, h=256;
  const data=new Uint16Array(w*h*4);
  const half=T.DataUtils.toHalfFloat;
  function box(t,centre,width,softness) {
    return Math.min(1,Math.max(0,(width-Math.abs(t-centre))/softness+.5));
  }
  for(let i=0;i<w;i++) {
    const a=2*Math.PI*(i/w-.5);
    const walls=box(a,2.45,.275,.1)*3.25 + box(a,2.06,.045,.02)*2.4
      + box(a,.4,.21,.06)*2.1 + box(a,.04,.039,.025)*4.1
      + box(a,-.81,.66,.15)*3.2 + box(a,-2.4,.31,.1)*2.7;
    for(let j=0;j<h;j++) {
      const y=j/h;
      const v=.095 + walls*box(y,.56,.302,.09)
        + box(y,.86,.045,.015)*3.7 + box(y,.995,.05,.024)*2.9
        + box(y,.19,.035,.02)*2.4 + box(y,.06,.07,.017)*.85;
      const k=(j*w+i)*4;
      data[k]=half(v);
      data[k+1]=half(v*.995);
      data[k+2]=half(v*.99);
      data[k+3]=half(1);
    }
  }
  const map = new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}

function buildCan(T) {
  const can=new T.Group();
  const bare=new T.MeshStandardMaterial({color:0xaaa8a7,metalness:1,roughness:.21});
  const satin=bare.clone();
  satin.roughness=.39;
  const dark=bare.clone();
  dark.color.set(0x777775);
  const printed=new T.MeshStandardMaterial({roughness:.368,metalness:.225});

  function mesh(geometry,material) {
    const object=new T.Mesh(geometry,material);
    can.add(object);
    return object;
  }
  function lathe(points,material) {
    const geom=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),112);
    return mesh(geom,material);
  }
  function roll(radius,y,wire,material) {
    const bead=mesh(new T.TorusGeometry(radius,wire,12,112),material);
    bead.rotation.x=Math.PI/2;
    bead.position.y=y;
    return bead;
  }

  const body=lathe([
    [.826,-2.16],[.845,-2.147],[.854,-2.119],[.874,-2.095],[.969,-2.02],
    [.986,-1.996],[.997,-1.955],[1,-1.91],[1,1.79],[.999,1.84],[.992,1.882],
    [.979,1.916],[.951,1.956],[.893,2.034],[.874,2.065],[.861,2.1],
    [.86,2.12],[.863,2.131],[.868,2.14],[.868,2.16]
  ],printed);
  // Use physical height for v so that the rows of the print stay even at the neck.
  const {uv,position}=body.geometry.attributes;
  for(let i=0;i<uv.count;i++) uv.setY(i,(position.getY(i)+2.16)/4.32);
  body.rotation.y=Math.PI;

  lathe([[0,-2.105],[.695,-2.105],[.748,-2.14],[.77,-2.206],[.792,-2.23],
    [.837,-2.23],[.857,-2.215],[.865,-2.19],[.865,-2.158],[.875,-2.126],[.89,-2.092],
    [.905,-2.07]],bare);
  roll(.871,-2.124,.009,dark);
  roll(.843,-2.211,.014,bare);
  lathe([[.854,2.112],[.871,2.12],[.89,2.14],[.894,2.162],[.894,2.211],
    [.887,2.229],[.872,2.24],[.836,2.24],[.814,2.225],[.812,2.16],
    [.796,2.108],[.769,2.089],[.757,2.121],[.731,2.158],[.71,2.159],[.69,2.14],
    [0,2.14]],bare);
  roll(.875,2.14,.012,dark);
  roll(.884,2.158,.011,bare);
  roll(.866,2.222,.019,bare);
  roll(.781,2.115,.018,dark);
  roll(.709,2.154,.009,satin);
  const seal=roll(.255,2.148,.008,dark);
  seal.position.z=-.37;
  seal.scale.x=1.25;
  const tab=roll(.169,2.184,.048,satin);
  tab.scale.set(1,1.57,.42);
  tab.position.z=.164;
  const pin=mesh(new T.CylinderGeometry(.062,.082,.064,24),bare);
  pin.position.y=2.177;
  return {can,printed};
}

export async function makeRenderer(canvas, names, logo) {
  const gl = canvas.getContext('webgl2', {alpha:true,antialias:true});
  if (!gl) return;
  // Three.js r170 is served with the page and only needed on WebGL 2 devices.
  const T = await import('./vendor/three.module.min.js');

  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(17,1,.5,40);
  camera.position.z=17.6;
  scene.environment=studio(T);
  scene.environmentIntensity=.695;
  scene.add(new T.HemisphereLight(0xfff6ee,0xffdfcc,.44));
  const key=new T.DirectionalLight(0xfff6e7,1.72);
  key.position.set(-1.5,3,5);
  scene.add(key);
  const rim=new T.DirectionalLight(0xfff6fa,1.45);
  rim.position.set(3,1,-3);
  scene.add(rim);
  const {can,printed}=buildCan(T);
  scene.add(can);

  const labels=[];
  function label(index) {
    if (labels[index]) return labels[index];
    const map = new T.CanvasTexture(drawLabel(index,names[index],logo));
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    labels[index]=map;
    return map;
  }

  let previousSize;
  return function render(index, spin, x, y, t, size) {
    const {width,height,dpr}=size;
    if (!previousSize || width !== previousSize.width || height !== previousSize.height || dpr !== previousSize.dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
      previousSize=size;
    }
    printed.map=label(index);
    can.rotation.set(.206+.12*y+.019*Math.sin(t*.67),
      spin+.29*x+.19*Math.sin(t*.64), -.225+.066*x+.025*Math.sin(t*.85),'ZXY');
    can.position.y=.054*Math.sin(t*1.3);
    renderer.render(scene,camera);
  };
}

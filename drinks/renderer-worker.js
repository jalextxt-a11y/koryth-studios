import {makeRenderer} from './can.js';

let render;
async function init({canvas, names, logo}) {
  canvas.addEventListener('webglcontextlost', () => postMessage('unavailable'));
  // Worker canvases have their own font set.
  const [draw, display, sans] = await Promise.all([
    makeRenderer(canvas, names, logo),
    new FontFace('Anton','url(./fonts/anton.woff2)').load(),
    new FontFace('DM Sans','url(./fonts/dm-sans.woff2)', {weight:'100 1000'}).load()
  ]);
  self.fonts.add(display);
  self.fonts.add(sans);
  render = draw;
  postMessage(render ? 'ready' : 'unavailable');
}

self.onmessage = ({data}) => {
  if (data.canvas) {
    init(data).catch(() => postMessage('unavailable'));
  } else {
    render(...data);
    postMessage('drawn');
  }
};

/* Extrai os sprites definidos em G.pixel para JSON, sem navegador.
   Uso: node tools/dump_sprites.js js/pixel.js js/art_heroes.js [mais arquivos...]
   Saída: /tmp/opencode/sprites.json */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

function fakeCanvas() {
  const c = {
    width: 0,
    height: 0,
    _pixels: [],
    _ctx: null,
    getContext() {
      if (this._ctx) return this._ctx;
      const self = this;
      this._ctx = {
        fillStyle: '#000',
        imageSmoothingEnabled: true,
        fillRect(x, y, w, h) {
          self._pixels.push([x, y, w, h, this.fillStyle]);
        },
        save() {}, restore() {}, translate() {}, scale() {}, drawImage() {}
      };
      return this._ctx;
    }
  };
  return c;
}

const G = {};
const sandbox = {
  window: { G },
  document: { createElement: () => fakeCanvas() },
  console
};

const files = process.argv.slice(2);
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: f });
}

const out = {};
const sprites = sandbox.window.G.pixel; // não expõe o mapa; recolhemos pelos canvases via define
// G.pixel.get(name) devolve o registro; precisamos dos nomes: capturamos dos defines via monkey patch retroativo?
// Solução: pixel.js guarda em closure. Reexecutamos os art files com um pixel.js levemente modificado?

// Alternativa simples: pixel.js expõe get(name); os nomes estão nos defines.
// Vamos interceptar define antes de rodar os art files: já rodamos tudo, então
// reexecutamos art files num contexto novo com define interceptado.
const names = [];
const G2 = {};
const sandbox2 = {
  window: { G: G2 },
  document: { createElement: () => fakeCanvas() },
  console
};
vm.runInNewContext(fs.readFileSync('js/pixel.js', 'utf8'), sandbox2, { filename: 'js/pixel.js' });
const originalDefine = G2.pixel.define;
G2.pixel.define = function (name, def) {
  names.push(name);
  return originalDefine.call(G2.pixel, name, def);
};
for (const f of files.filter(f => !f.endsWith('pixel.js'))) {
  vm.runInNewContext(fs.readFileSync(f, 'utf8'), sandbox2, { filename: f });
}

for (const name of names) {
  const s = G2.pixel.get(name);
  const frames = s.frames.map(fr => {
    const grid = [];
    for (let y = 0; y < fr.height; y++) {
      grid.push(new Array(fr.width).fill(null));
    }
    for (const [x, y, w, h, color] of fr._pixels) {
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          if (grid[yy] && xx < fr.width) grid[yy][xx] = color;
        }
      }
    }
    return grid;
  });
  out[name] = { w: s.w, h: s.h, fps: s.fps, frames };
}

const dest = process.env.OUT || '/tmp/opencode/sprites.json';
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out));
console.log('sprites:', Object.keys(out).join(', '));
console.log('salvo em', dest);

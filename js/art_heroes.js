/* Sprites dos heróis em pixel art (matrizes com paleta).
   Frames compostos por camadas (capa, pernas, tronco, cabeça, arma) para
   manter consistência entre poses. */
(function (G) {
	'use strict';

	var PAL = {
		'.': null,
		k: '#0b0806', // contorno
		c: '#1d1712', // capa escura
		C: '#2f251a', // capa
		G: '#4a3826', // capa clara
		h: '#33200f', // couro escuro
		H: '#5c3a1e', // couro
		l: '#8a5a2e', // couro claro
		L: '#b07a3e', // couro brilho
		f: '#d8a065', // pele
		F: '#9a6438', // pele sombra
		b: '#f0e4c4', // chifre
		B: '#b8a478', // chifre sombra
		r: '#6e2018', // cachecol escuro
		R: '#a83526', // cachecol
		S: '#d65a3a', // cachecol claro
		m: '#6e7684', // metal
		M: '#b8c0cc', // metal claro
		g: '#c9a15a', // ouro
		e: '#ffd24a', // olho
		w: '#fff6d8', // brilho
		s: '#241a10', // perna
		t: '#3c2a16', // perna clara
		u: '#14100c'  // casco
	};

	var W = 24, H = 36;

	function compose(layers) {
		var grid = [], y, x;
		for (y = 0; y < H; y++) {
			var row = [];
			for (x = 0; x < W; x++) row.push('.');
			grid.push(row);
		}
		layers.forEach(function (lay) {
			var part = lay[0], ox = lay[1], oy = lay[2];
			for (var py = 0; py < part.length; py++) {
				var line = part[py];
				for (var px = 0; px < line.length; px++) {
					var ch = line.charAt(px);
					if (ch === '.') continue;
					var gx = ox + px, gy = oy + py;
					if (gy >= 0 && gy < H && gx >= 0 && gx < W) grid[gy][gx] = ch;
				}
			}
		});
		return grid.map(function (r) { return r.join(''); });
	}

	/* ---------- Cabeça / chifres ---------- */

	// Chifre esquerdo (sweep para trás), 6 de largura.
	var HORN_L = [
		'kk....',
		'kbbk..',
		'.kbbk.',
		'..kbBk',
		'...kbB',
		'....kB'
	];
	var HORN_R = HORN_L.map(function (r) {
		return r.split('').reverse().join('');
	});

	// Orelha de cabra.
	var EAR_L = ['kffk', '.kfk', '..kk'];
	var EAR_R = EAR_L.map(function (r) { return r.split('').reverse().join(''); });

	// Capuz com rosto na sombra e olhos brilhantes (14x13).
	var HOOD = [
		'.....kkkkkkk..',
		'...kkcccccck..',
		'..kccCCCCCCck.',
		'.kcCCCCCCCCcck',
		'.kcCCkkkkkkcck',
		'kccCkeekkeekCk',
		'kccCkkkkkkkkCk',
		'kccCCkkkkkkCCk',
		'.kcCCCCCCCCcck',
		'.kccCCCCCCcck.',
		'..kkcccccckk..',
		'....kkkkkk....'
	];

	/* ---------- Tronco ---------- */

	// Cachecol (banda + ponta esquerda).
	var SCARF = [
		'..krrrrrrrrrrk.',
		'.kRRRrrrrrrrRk.',
		'kSSk.krrrrrk...',
		'kSk...kkkkk....',
		'krk............',
		'krk............'
	];

	// Tronco: ombros, gibão de couro, cinto dourado (16 de largura).
	var TORSO = [
		'.....kkkkkkkkkk.....',
		'...kkcccccccccctk...',
		'..kccCCCCCCCCCCck...',
		'..kcCCCHHHHHHCCCck..',
		'..kcCCHHllllHHCCck..',
		'..kcCCHHllllHHCCck..',
		'..kcCCHHHHHHHHCCck..',
		'..kcCCCHHHHHHCCCck..',
		'..kkcCCCHHHHCCCckk..',
		'....khhhhhhhhhk.....',
		'....kgLgLgLgLgk.....',
		'....khhhhhhhhhk.....'
	];

	// Capa atrás (assimétrica, esvoaçando à esquerda).
	var CLOAK = [
		'kk.................',
		'kCkk...............',
		'kCCkk..............',
		'kCCCCkk............',
		'kCCcCCCkk..........',
		'kCCcCCCCkk.........',
		'kCCcCcCCCCk........',
		'kCcCccCcCCkk.......',
		'kCcC.ccCcCCk.......',
		'kCc..cccCcCk.......',
		'kCc...cccCck.......',
		'kCc...cc.cck.......',
		'kcc....c..ck.......',
		'kk.....k..kk.......'
	];

	/* ---------- Pernas ---------- */

	var LEGS_IDLE = [
		'......kttk..kttk....',
		'......kttk..kttk....',
		'......kttk..kttk....',
		'......kstk..kstk....',
		'......kstk..kstk....',
		'......kssk..kssk....',
		'......kssk..kssk....',
		'.....kussk..kssuk...',
		'.....kuuuk..kuuuk...',
		'.....kkkkk..kkkkk...'
	];
	var LEGS_RUN_A = [
		'.....kttk....kttk...',
		'....kttk......kttk..',
		'....kttk......kttk..',
		'...kstk........kstk.',
		'...kstk........kstk.',
		'..kssk..........kssk',
		'..kssk..........kssk',
		'.kussk..........kssuk',
		'.kuuuk..........kuuuk',
		'.kkkkk..........kkkkk'
	];
	var LEGS_RUN_B = [
		'......kttk..kttk....',
		'......kttk..kttk....',
		'......kttk..kttk....',
		'.....kstk..kstk.....',
		'.....kstk..kstk.....',
		'....kssk....kssk....',
		'...kssk......kssk...',
		'..kussk......kssuk..',
		'..kuuuk......kuuuk..',
		'..kkkkk......kkkkk..'
	];

	/* ---------- Braço e espada ---------- */

	var ARM_FRONT = [
		'kfk',
		'kffk',
		'kfFk',
		'kFFk',
		'.kk.'
	];

	// Espada para baixo ao lado do corpo.
	var SWORD_DOWN = [
		'kgk',
		'kMk',
		'kMk',
		'kMk',
		'kMk',
		'kMk',
		'kMk',
		'kMk',
		'kkk'
	];

	/* ---------- Montagem ---------- */

	function ruffFrame(legs, opts) {
		opts = opts || {};
		var layers = [];
		layers.push([CLOAK, 1, 15 + (opts.cloakDy || 0)]);
		layers.push([HORN_L, 2, 1]);
		layers.push([HORN_R, 16, 1]);
		layers.push([EAR_L, 0, 8]);
		layers.push([EAR_R, 20, 8]);
		layers.push([legs, 4, 26]);
		layers.push([TORSO, 4, 14]);
		layers.push([SCARF, 4, 9 + (opts.scarfDy || 0)]);
		layers.push([HOOD, 5, 0 + (opts.headDy || 0)]);
		layers.push([ARM_FRONT, 18, 20]);
		layers.push([SWORD_DOWN, 19, 24]);
		return compose(layers);
	}

	G.art = G.art || {};
	G.art.palette = PAL;

	G.pixel.define('ruff_idle', {
		pal: PAL, fps: 3,
		frames: [
			ruffFrame(LEGS_IDLE),
			ruffFrame(LEGS_IDLE, { headDy: 1, scarfDy: 1, cloakDy: 1 })
		]
	});

	G.pixel.define('ruff_run', {
		pal: PAL, fps: 10,
		frames: [
			ruffFrame(LEGS_RUN_A),
			ruffFrame(LEGS_RUN_B, { headDy: 1 }),
			ruffFrame(LEGS_RUN_A, { headDy: 1 }),
			ruffFrame(LEGS_RUN_B)
		]
	});

	G.pixel.define('ruff_jump', {
		pal: PAL, fps: 0,
		frames: [ruffFrame(LEGS_RUN_B, { headDy: 1 })]
	});

	G.pixel.define('ruff_fall', {
		pal: PAL, fps: 0,
		frames: [ruffFrame(LEGS_RUN_A, { headDy: 1 })]
	});
})(window.G);

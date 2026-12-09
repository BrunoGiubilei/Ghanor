/* Mundo do jogo: 4 zonas em tiles ASCII, portas de habilidade, santuários,
   coletáveis, inimigos e desenho procedural do cenário. */
(function (G) {
	'use strict';

	var T = function () { return G.TILE; };
	function rep(ch, n) { return new Array(n + 1).join(ch); }

	var ZW = 80, ZH = 36; // dimensões de cada zona em tiles
	var WORLD_W = ZW * 2, WORLD_H = ZH * 2;
	G.ZONE_W = ZW;
	G.ZONE_H = ZH;

	// Progresso persistente (habilidades, vida máxima, santuário, bênçãos).
	G.progress = {
		abilities: { doubleJump: false, dash: false, wallJump: false },
		maxHp: 5,
		shrine: null,
		bossDefeated: false,
		blessings: {}
	};

	// Santos dos santuários: cada zona tem um santo protetor.
	G.saints = {
		arnaldo: { name: 'São Arnaldo', boon: 'Bênção da Guarda', desc: '+1 coração máximo', glyph: '✚', color: '#c9a15a' },
		imuen: { name: 'Santa Imuen', boon: 'Véu da Santa', desc: 'ficar parado esconde você dos inimigos', glyph: '◌', color: '#7fa86a' },
		crysnia: { name: 'Santa Crysnia', boon: 'Silêncio Sagrado', desc: 'invulnerabilidade maior após o dano', glyph: '☾', color: '#7ee8ff' },
		amelia: { name: 'Santa Amélia', boon: 'Olho do Saber', desc: 'revela o mapa da região', glyph: '✦', color: '#e8a24e' }
	};
	var SHRINE_SAINT = { mosteiro: 'arnaldo', pantanoso: 'imuen', abismo: 'crysnia', cidade: 'amelia' };

	var ZONES = [
		{
			id: 'mosteiro', name: 'Mosteiro de São Arnaldo', ox: 0, oy: 0, ambient: 110,
			theme: { bg0: '#17110c', bg1: '#2a2017', rock: '#4a3a2e', rockTop: '#6b5644', rockDark: '#2f241c', accent: '#c9a15a', glow: 'rgba(201,161,90,0.12)' }
		},
		{
			id: 'cidade', name: 'Cidade de Ghanor', ox: ZW, oy: 0, ambient: 82,
			theme: { bg0: '#140e14', bg1: '#261a21', rock: '#3c3036', rockTop: '#645256', rockDark: '#241b20', accent: '#e8a24e', glow: 'rgba(232,162,78,0.10)' }
		},
		{
			id: 'pantanoso', name: 'Pântanos Cinzentos', ox: 0, oy: ZH, ambient: 65,
			theme: { bg0: '#0a120d', bg1: '#152419', rock: '#2c3a2a', rockTop: '#47613f', rockDark: '#1b2419', accent: '#7fa86a', glow: 'rgba(127,168,106,0.10)' }
		},
		{
			id: 'abismo', name: 'Abismo Sereno', ox: ZW, oy: ZH, ambient: 55,
			theme: { bg0: '#0a0712', bg1: '#161028', rock: '#2a2140', rockTop: '#4a3a6e', rockDark: '#1a1429', accent: '#7ee8ff', glow: 'rgba(126,232,255,0.10)' }
		}
	];

	/* ---------- Mapas das zonas ----------
	   . vazio   # sólido   = plataforma atravessável   ^ espinho   ~ água
	   P spawn   S santuário   H vida extra
	   A pulo duplo   D dash   W wall jump
	   b porta azul (pulo duplo)  r vermelha (dash)  k preta (wall jump)
	   1 morto-vivo  2 morcego  3 familiar atirador  4 anjo de Mubruk  5 soldado
	   u Ulma  h Madre Helène  p Velho da Ponte  z Cabeça de Zamir  d A Morte
	   Z chefe   T tocha   C cristal   M estátua                          */

	var mosteiro = [
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#' + rep('.', 33) + '2',
		'#',
		'#' + rep('.', 4) + 'A',
		'#' + rep('.', 2) + rep('=', 5),
		'#',
		'#',
		'#' + rep('.', 8) + rep('=', 5),
		'#',
		'#' + rep('.', 37) + '##' + rep('.', 16) + rep('#', 5),
		'#' + rep('.', 2) + rep('=', 5) + rep('.', 30) + '##' + rep('.', 16) + rep('#', 5),
		'#' + rep('.', 37) + '##' + rep('.', 16) + rep('#', 5),
		'#' + rep('.', 37) + '##',
		'#' + rep('.', 37) + '##' + rep('.', 10) + 'T' + rep('.', 3) + '1' + rep('.', 2) + rep('b', 5) + rep('.', 11) + 'H',
		'#' + rep('.', 37) + '##' + rep('.', 6) + rep('#', 34),
		'#' + rep('.', 29) + '##' + rep('.', 6) + '##',
		'#' + rep('.', 2) + rep('=', 5) + rep('.', 22) + '##' + rep('.', 6) + '##',
		'#' + rep('.', 29) + '##' + rep('.', 6) + '##',
		'#' + rep('.', 8) + 'u' + rep('.', 2) + 'T' + rep('.', 2) + 'P' + rep('.', 4) + 'S' + rep('.', 3) + 'M' + rep('.', 5) + 'h' + rep('.', 19) + '1',
		'######....' + rep('#', 70),
		'######....'.padEnd(ZW, '#'),
		'######....'.padEnd(ZW, '#'),
		'######....'.padEnd(ZW, '#'),
		'######....'.padEnd(ZW, '#'),
		'######....'.padEnd(ZW, '#')
	];

	var pantanoso = [
		'#',
		'#',
		'#',
		'#',
		'#',
		'#' + rep('.', 11) + 'S',
		'#' + rep('#', 15),
		'#',
		'#' + rep('.', 19) + rep('=', 7) + rep('.', 19) + '2',
		'#',
		'#' + rep('.', 49) + rep('#', 17),
		'#' + rep('.', 65) + '#',
		'#' + rep('.', 65) + '#',
		'#' + rep('.', 49) + 'b' + rep('.', 4) + 'p' + rep('.', 4) + 'D' + rep('.', 5) + '#',
		'#' + rep('.', 43) + rep('#', 23),
		'#' + rep('.', 30) + '1',
		'#' + rep('.', 27) + rep('=', 5),
		'#',
		'#' + rep('.', 37) + rep('=', 5) + rep('.', 23) + '3',
		'#' + rep('.', 67) + rep('#', 12),
		'#' + rep('.', 19) + rep('=', 5),
		'#',
		'#',
		'#' + rep('.', 67) + rep('r', 12),
		'#' + rep('.', 57) + rep('=', 5) + rep('.', 5) + rep('#', 12),
		'#' + rep('.', 12) + '1',
		'#' + rep('.', 9) + rep('=', 7),
		'#',
		'#' + rep('.', 21) + rep('=', 7),
		'#',
		rep('#', 6) + rep('~', 32) + rep('#', 7) + rep('~', 17) + rep('#', 18),
		rep('#', 6) + rep('~', 32) + rep('#', 7) + rep('~', 17) + rep('#', 18),
		rep('#', 6) + rep('~', 32) + rep('#', 7) + rep('~', 17) + rep('#', 18),
		rep('#', 6) + rep('~', 32) + rep('#', 7) + rep('~', 17) + rep('#', 18),
		rep('#', ZW),
		'#'
	];

	var abismo = [
		'#',
		'#',
		'#',
		'#' + rep('.', 69) + rep('k', 4),
		'#',
		'#' + rep('.', 19) + 'C' + rep('.', 13) + '3',
		'#' + rep('.', 65) + rep('=', 7),
		'#',
		'#' + rep('.', 17) + 'W',
		'#' + rep('.', 15) + rep('=', 5) + rep('.', 37) + rep('=', 7),
		'#' + rep('.', 51) + 'C',
		'#',
		'#' + rep('.', 23) + rep('=', 5) + rep('.', 27) + rep('=', 7),
		'#',
		'#',
		'#' + rep('.', 15) + rep('=', 5) + rep('.', 23) + rep('=', 7),
		'#',
		'#',
		'#' + rep('.', 23) + rep('=', 5) + rep('.', 21) + rep('=', 7),
		'#',
		'#',
		'#' + rep('.', 15) + rep('=', 5) + rep('.', 19) + rep('=', 7),
		'#',
		'#' + rep('.', 4) + 'd' + rep('.', 2) + 'S',
		'#' + rep('#', 12),
		'#' + rep('.', 39) + '2',
		'#' + rep('.', 59) + 'C',
		'#' + rep('.', 31) + '4' + rep('.', 1) + 'H',
		'#' + rep('.', 29) + rep('=', 7),
		'#',
		'#',
		'#' + rep('.', 9) + rep('^', 10),
		'#',
		'#',
		'#',
		'#'
	];

	var cidade = [
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#',
		'#' + rep('.', 29) + '2',
		'#' + rep('.', 13) + 'H',
		'#' + rep('.', 11) + rep('=', 7),
		'#',
		'#',
		'#',
		'#' + rep('.', 23) + rep('=', 7),
		'#',
		'#',
		'#',
		'#' + rep('.', 9) + rep('=', 7),
		'#',
		'#',
		'#',
		'#',
		'#' + rep('.', 19) + 'Z' + rep('.', 13) + 'M' + rep('.', 2) + 'z' + rep('.', 6) + '5' + rep('.', 5) + 'T' + rep('.', 9) + 'S',
		'#' + rep('#', 69) + rep('.', 4) + rep('#', 6),
		'#' + rep('#', 69) + rep('.', 4) + rep('#', 6),
		'#' + rep('#', 69) + rep('.', 4) + rep('#', 6),
		'#' + rep('#', 69) + rep('.', 4) + rep('#', 6),
		'#' + rep('#', 69) + rep('.', 4) + rep('#', 6),
		'#'
	];

	var ZONE_MAPS = { mosteiro: mosteiro, pantanoso: pantanoso, abismo: abismo, cidade: cidade };

	// Corredores que ligam as zonas (coordenadas do mundo em tiles).
	var CONNECTIONS = [
		{ x0: 6, x1: 9, y0: 33, y1: 39 },     // Mosteiro <-> Pântanos
		{ x0: 78, x1: 81, y0: 56, y1: 59 },   // Pântanos <-> Abismo
		{ x0: 150, x1: 153, y0: 30, y1: 38 }  // Abismo <-> Cidade
	];

	function zoneAtTile(tx, ty) {
		for (var i = 0; i < ZONES.length; i++) {
			var z = ZONES[i];
			if (tx >= z.ox && tx < z.ox + ZW && ty >= z.oy && ty < z.oy + ZH) return z;
		}
		return ZONES[0];
	}

	G.level = {
		w: WORLD_W,
		h: WORLD_H,
		tiles: null,
		spawn: { x: 0, y: 0 },
		shrines: [],
		pickups: [],
		enemySpawns: [],
		npcSpawns: [],
		bossSpawn: null,
		decor: [],

		build: function () {
			var self = this;
			var w = WORLD_W, h = WORLD_H;
			this.tiles = new Uint8Array(w * h);
			this.shrines = [];
			this.pickups = [];
			this.enemySpawns = [];
			this.npcSpawns = [];
			this.decor = [];
			this.bossSpawn = null;

			// começa tudo sólido e escava as zonas
			for (var i = 0; i < w * h; i++) this.tiles[i] = G.T_SOLID;

			ZONES.forEach(function (z) {
				var rows = ZONE_MAPS[z.id];
				for (var y = 0; y < ZH; y++) {
					var row = rows[y] || '';
					for (var x = 0; x < ZW; x++) {
						var ch = x < row.length ? row[x] : '.';
						self.stamp(z, x, y, ch);
					}
				}
				// perímetro fechado (as ligações são escavadas depois)
				for (var k = 0; k < ZW; k++) {
					self.set(z.ox + k, z.oy, G.T_SOLID);
					self.set(z.ox + k, z.oy + ZH - 1, G.T_SOLID);
				}
				for (k = 0; k < ZH; k++) {
					self.set(z.ox, z.oy + k, G.T_SOLID);
					self.set(z.ox + ZW - 1, z.oy + k, G.T_SOLID);
				}
			});

			CONNECTIONS.forEach(function (c) {
				for (var y = c.y0; y <= c.y1; y++)
					for (var x = c.x0; x <= c.x1; x++)
						self.set(x, y, G.T_EMPTY);
			});
		},

		// Interpreta um caractere do mapa de uma zona.
		stamp: function (z, x, y, ch) {
			var tx = z.ox + x, ty = z.oy + y;
			var px = tx * T(), py = ty * T();
			var kinds = { '.': G.T_EMPTY, '#': G.T_SOLID, '=': G.T_ONEWAY, '^': G.T_SPIKE, '~': G.T_WATER };
			if (kinds[ch] !== undefined) { this.set(tx, ty, kinds[ch]); return; }

			this.set(tx, ty, G.T_EMPTY);
			var self = this;
			function pushGate(kind) {
				self.set(tx, ty, kind);
				// portas sobem até 6 tiles (ou até bater no teto) formando uma barreira
				for (var up = 1; up <= 5; up++) {
					if (self.get(tx, ty - up) !== G.T_EMPTY) break;
					self.set(tx, ty - up, kind);
				}
			}

			switch (ch) {
				case 'P': this.spawn = { x: px, y: py }; break;
				case 'S': this.shrines.push({ x: px + T() / 2, y: py + T(), id: z.id, name: z.name, saint: SHRINE_SAINT[z.id] }); break;
				case 'A': this.pickups.push(this.makePickup('doubleJump', 'Salto de Santo Otto', 'Pulo duplo', px + T() / 2, py + T() / 2)); break;
				case 'D': this.pickups.push(this.makePickup('dash', 'Ímpeto de Ghanor', 'Dash', px + T() / 2, py + T() / 2)); break;
				case 'W': this.pickups.push(this.makePickup('wallJump', 'Garras do Devorador', 'Escalar paredes', px + T() / 2, py + T() / 2)); break;
				case 'H': this.pickups.push(this.makePickup('health', 'Relíquia sagrada', 'Vida extra', px + T() / 2, py + T() / 2)); break;
				case 'b': pushGate(G.T_GATE_B); break;
				case 'r': pushGate(G.T_GATE_R); break;
				case 'k': pushGate(G.T_GATE_K); break;
				case '1': case '2': case '3': case '4': case '5':
					this.enemySpawns.push({ type: +ch, x: px + T() / 2, y: py + T() / 2 });
					break;
				case 'u': this.npcSpawns.push({ id: 'ulma', x: px + T() / 2, y: py + T() }); break;
				case 'h': this.npcSpawns.push({ id: 'helene', x: px + T() / 2, y: py + T() }); break;
				case 'p': this.npcSpawns.push({ id: 'ponte', x: px + T() / 2, y: py + T() }); break;
				case 'z': this.npcSpawns.push({ id: 'zamir', x: px + T() / 2, y: py + T() }); break;
				case 'd': this.npcSpawns.push({ id: 'morte', x: px + T() / 2, y: py + T() }); break;
				case 'Z': this.bossSpawn = { x: px + T() / 2, y: py + T() }; break;
				case 'T': this.decor.push({ type: 'torch', x: px + T() / 2, y: py + T() / 2 }); break;
				case 'C': this.decor.push({ type: 'crystal', x: px + T() / 2, y: py + T() / 2 }); break;
				case 'M': this.decor.push({ type: 'statue', x: px + T() / 2, y: py + T() / 2 }); break;
			}
		},

		makePickup: function (kind, name, short, x, y) {
			return { kind: kind, name: name, short: short, x: x, y: y, taken: false };
		},

		get: function (tx, ty) {
			if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return G.T_EMPTY;
			return this.tiles[ty * this.w + tx];
		},
		set: function (tx, ty, v) {
			if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return;
			this.tiles[ty * this.w + tx] = v;
		},
		tileAt: function (tx, ty) { return this.get(tx, ty); },

		isSolidTile: function (kind) { return kind === G.T_SOLID; },

		solidAt: function (tx, ty) {
			var k = this.get(tx, ty);
			if (k === G.T_SOLID) return true;
			var ab = G.progress.abilities;
			if (k === G.T_GATE_B) return !ab.doubleJump;
			if (k === G.T_GATE_R) return !ab.dash;
			if (k === G.T_GATE_K) return !ab.wallJump;
			return false;
		},

		spikeAt: function (px, py) { return this.get(Math.floor(px / T()), Math.floor(py / T())) === G.T_SPIKE; },
		waterAt: function (px, py) { return this.get(Math.floor(px / T()), Math.floor(py / T())) === G.T_WATER; },

		zoneAt: function (px, py) {
			return zoneAtTile(Math.floor(px / T()), Math.floor(py / T()));
		},

		resetPickups: function () {
			this.pickups.forEach(function (p) { p.taken = false; });
		},

		/* ---------- Desenho ---------- */

		hash: function (x, y) {
			var n = x * 374761393 + y * 668265263;
			n = (n ^ (n >> 13)) * 1274126177;
			return ((n ^ (n >> 16)) >>> 0) / 4294967295;
		},

		drawBackground: function (ctx, cam, time) {
			var z = this.zoneAt(cam.x + cam.vw / 2, cam.y + cam.vh / 2);
			var th = z.theme;
			var g = ctx.createLinearGradient(0, 0, 0, cam.vh);
			g.addColorStop(0, th.bg0);
			g.addColorStop(1, th.bg1);
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, cam.vw, cam.vh);

			// círculo de brilho distante (parallax lento)
			var cx = cam.vw / 2 - cam.x * 0.08;
			var cy = cam.vh * 0.35 - cam.y * 0.05;
			var rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, cam.vw * 0.45);
			rg.addColorStop(0, th.glow);
			rg.addColorStop(1, 'rgba(0,0,0,0)');
			ctx.fillStyle = rg;
			ctx.fillRect(0, 0, cam.vw, cam.vh);

			// silhuetas distantes
			ctx.fillStyle = 'rgba(0,0,0,0.22)';
			var par = 0.25;
			var startX = Math.floor((cam.x * par) / 160) * 160;
			for (var i = -2; i < cam.vw / 160 + 2; i++) {
				var sx = startX + i * 160 - cam.x * par;
				var hgt = 90 + this.hash(i, z.ox) * 160;
				if (z.id === 'mosteiro') {
					ctx.beginPath();
					ctx.moveTo(sx, cam.vh - cam.y * 0.1);
					ctx.lineTo(sx + 55, cam.vh - hgt - cam.y * 0.1);
					ctx.lineTo(sx + 110, cam.vh - cam.y * 0.1);
					ctx.fill();
					ctx.fillRect(sx + 40, cam.vh - hgt * 0.55 - cam.y * 0.1, 30, hgt * 0.55);
				} else if (z.id === 'pantanoso') {
					ctx.fillRect(sx + 70, cam.vh - hgt - cam.y * 0.1, 8, hgt);
					ctx.beginPath();
					ctx.arc(sx + 74, cam.vh - hgt - cam.y * 0.1, 34, 0, Math.PI * 2);
					ctx.fill();
				} else if (z.id === 'abismo') {
					ctx.beginPath();
					ctx.moveTo(sx, cam.vh - cam.y * 0.1);
					ctx.lineTo(sx + 45, cam.vh - hgt - cam.y * 0.1);
					ctx.lineTo(sx + 70, cam.vh - cam.y * 0.1);
					ctx.fill();
					ctx.beginPath();
					ctx.moveTo(sx + 80, cam.vh - cam.y * 0.1);
					ctx.lineTo(sx + 105, cam.vh - hgt * 0.7 - cam.y * 0.1);
					ctx.lineTo(sx + 140, cam.vh - cam.y * 0.1);
					ctx.fill();
				} else {
					ctx.fillRect(sx + 20, cam.vh - hgt - cam.y * 0.1, 60, hgt);
					ctx.beginPath();
					ctx.moveTo(sx + 10, cam.vh - hgt - cam.y * 0.1);
					ctx.lineTo(sx + 50, cam.vh - hgt - 45 - cam.y * 0.1);
					ctx.lineTo(sx + 90, cam.vh - hgt - cam.y * 0.1);
					ctx.fill();
				}
			}
		},

		draw: function (ctx, cam, time) {
			var t = T();
			var x0 = Math.max(0, Math.floor(cam.x / t) - 1);
			var x1 = Math.min(this.w - 1, Math.ceil((cam.x + cam.vw) / t) + 1);
			var y0 = Math.max(0, Math.floor(cam.y / t) - 1);
			var y1 = Math.min(this.h - 1, Math.ceil((cam.y + cam.vh) / t) + 1);

			for (var ty = y0; ty <= y1; ty++) {
				for (var tx = x0; tx <= x1; tx++) {
					var k = this.get(tx, ty);
					if (k === G.T_EMPTY) continue;
					var z = zoneAtTile(tx, ty);
					var th = z.theme;
					var px = tx * t, py = ty * t;

					if (k === G.T_SOLID) {
						ctx.fillStyle = th.rock;
						ctx.fillRect(px, py, t, t);
						if (this.get(tx, ty - 1) !== G.T_SOLID) {
							ctx.fillStyle = th.rockTop;
							ctx.fillRect(px, py, t, 5);
						}
						if (this.get(tx, ty + 1) !== G.T_SOLID) {
							ctx.fillStyle = th.rockDark;
							ctx.fillRect(px, py + t - 5, t, 5);
						}
						var hv = this.hash(tx, ty);
						if (hv > 0.72) {
							ctx.fillStyle = 'rgba(0,0,0,0.18)';
							ctx.fillRect(px + hv * 20, py + this.hash(ty, tx) * 20, 6, 6);
						} else if (hv > 0.45) {
							ctx.fillStyle = 'rgba(255,255,255,0.05)';
							ctx.fillRect(px + hv * 24, py + 8, 4, 4);
						}
					} else if (k === G.T_ONEWAY) {
						ctx.fillStyle = z.id === 'pantanoso' ? '#5c4a2e' : th.rockTop;
						ctx.fillRect(px, py, t, 10);
						ctx.fillStyle = 'rgba(0,0,0,0.25)';
						ctx.fillRect(px, py + 10, t, 3);
					} else if (k === G.T_SPIKE) {
						ctx.fillStyle = '#8a8f9a';
						for (var s = 0; s < 4; s++) {
							ctx.beginPath();
							ctx.moveTo(px + s * 8, py + t);
							ctx.lineTo(px + s * 8 + 4, py + 8);
							ctx.lineTo(px + s * 8 + 8, py + t);
							ctx.fill();
						}
					} else if (k === G.T_WATER) {
						var wave = Math.sin(time * 2 + tx * 0.7) * 2;
						ctx.fillStyle = 'rgba(70,130,160,0.35)';
						ctx.fillRect(px, py + 6 + wave, t, t - 6);
						if (this.get(tx, ty - 1) !== G.T_WATER) {
							ctx.fillStyle = 'rgba(160,220,255,0.35)';
							ctx.fillRect(px, py + 6 + wave, t, 3);
						}
					} else if (k >= G.T_GATE_B && k <= G.T_GATE_K) {
						this.drawGate(ctx, px, py, k, time);
					}
				}
			}

			this.drawDecor(ctx, cam, time);
			this.drawShrines(ctx, time);
			this.drawPickups(ctx, time);
		},

		drawGate: function (ctx, px, py, k, time) {
			var open = (k === G.T_GATE_B && G.progress.abilities.doubleJump) ||
				(k === G.T_GATE_R && G.progress.abilities.dash) ||
				(k === G.T_GATE_K && G.progress.abilities.wallJump);
			var color = k === G.T_GATE_B ? '#5aa9ff' : k === G.T_GATE_R ? '#ff5a4a' : '#b06aff';
			var t = T();
			if (open) {
				ctx.globalAlpha = 0.15;
				ctx.fillStyle = color;
				ctx.fillRect(px, py, t, t);
				ctx.globalAlpha = 1;
				return;
			}
			var pulse = 0.55 + Math.sin(time * 3 + px * 0.05) * 0.15;
			ctx.globalAlpha = pulse;
			ctx.fillStyle = color;
			ctx.fillRect(px, py, t, t);
			ctx.globalAlpha = 1;
			ctx.strokeStyle = 'rgba(255,255,255,0.55)';
			ctx.lineWidth = 1;
			ctx.strokeRect(px + 2.5, py + 2.5, t - 5, t - 5);
			ctx.beginPath();
			ctx.arc(px + t / 2, py + t / 2, 6 + Math.sin(time * 4 + px) * 2, 0, Math.PI * 2);
			ctx.stroke();
		},

		drawDecor: function (ctx, cam, time) {
			var z = this.zoneAt(cam.x + cam.vw / 2, cam.y + cam.vh / 2);
			for (var i = 0; i < this.decor.length; i++) {
				var d = this.decor[i];
				if (d.x < cam.x - 64 || d.x > cam.x + cam.vw + 64 || d.y < cam.y - 64 || d.y > cam.y + cam.vh + 64) continue;
				if (d.type === 'torch') {
					ctx.fillStyle = '#3a2e22';
					ctx.fillRect(d.x - 2, d.y - 6, 4, 16);
					var f = 4 + Math.sin(time * 9 + d.x) * 2;
					ctx.fillStyle = 'rgba(255,170,60,0.85)';
					ctx.beginPath();
					ctx.arc(d.x, d.y - 10, f, 0, Math.PI * 2);
					ctx.fill();
					ctx.fillStyle = 'rgba(255,240,160,0.9)';
					ctx.beginPath();
					ctx.arc(d.x, d.y - 11, f * 0.45, 0, Math.PI * 2);
					ctx.fill();
					ctx.fillStyle = 'rgba(255,170,60,0.06)';
					ctx.beginPath();
					ctx.arc(d.x, d.y - 8, 42 + Math.sin(time * 5) * 4, 0, Math.PI * 2);
					ctx.fill();
				} else if (d.type === 'crystal') {
					var c = z.id === 'pantanoso' ? '#9fe07a' : z.id === 'abismo' ? '#7ee8ff' : '#e8a24e';
					ctx.fillStyle = c;
					ctx.globalAlpha = 0.9;
					ctx.beginPath();
					ctx.moveTo(d.x, d.y - 12);
					ctx.lineTo(d.x + 6, d.y);
					ctx.lineTo(d.x, d.y + 12);
					ctx.lineTo(d.x - 6, d.y);
					ctx.fill();
					ctx.globalAlpha = 0.15;
					ctx.beginPath();
					ctx.arc(d.x, d.y, 20 + Math.sin(time * 2 + d.y) * 3, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalAlpha = 1;
				} else if (d.type === 'statue') {
					ctx.fillStyle = '#4f463c';
					ctx.fillRect(d.x - 10, d.y + 6, 20, 8);
					ctx.fillRect(d.x - 6, d.y - 10, 12, 16);
					ctx.beginPath();
					ctx.arc(d.x, d.y - 14, 6, 0, Math.PI * 2);
					ctx.fill();
					ctx.fillStyle = 'rgba(0,0,0,0.25)';
					ctx.fillRect(d.x - 8, d.y - 6, 16, 10);
				}
			}
		},

		drawShrines: function (ctx, time) {
			for (var i = 0; i < this.shrines.length; i++) {
				var s = this.shrines[i];
				var active = G.progress.shrine === s.id;
				ctx.fillStyle = '#57493a';
				ctx.fillRect(s.x - 14, s.y - 10, 28, 10);
				ctx.fillRect(s.x - 8, s.y - 26, 16, 16);
				ctx.fillStyle = active ? '#ffd97a' : '#8a7a5a';
				ctx.beginPath();
				ctx.arc(s.x, s.y - 30, 5, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = active ? 'rgba(255,217,122,0.12)' : 'rgba(138,122,90,0.06)';
				ctx.beginPath();
				ctx.arc(s.x, s.y - 30, 24 + Math.sin(time * 2 + i) * 3, 0, Math.PI * 2);
				ctx.fill();
			}
		},

		drawPickups: function (ctx, time) {
			for (var i = 0; i < this.pickups.length; i++) {
				var p = this.pickups[i];
				if (p.taken) continue;
				var bob = Math.sin(time * 3 + i) * 3;
				var color = p.kind === 'health' ? '#ff6a6a' :
					p.kind === 'doubleJump' ? '#5aa9ff' :
					p.kind === 'dash' ? '#ff5a4a' : '#b06aff';
				ctx.globalAlpha = 0.14;
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.arc(p.x, p.y + bob, 20, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = 1;
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.arc(p.x, p.y + bob, 7, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = 'rgba(255,255,255,0.85)';
				ctx.beginPath();
				ctx.arc(p.x - 2, p.y + bob - 2, 2.5, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	};
})(window.G);

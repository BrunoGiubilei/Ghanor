/* Física base: constantes, helpers matemáticos e colisão com tiles. */
window.G = window.G || {};
(function (G) {
	'use strict';

	G.TILE = 32;

	// Tipos de tile
	G.T_EMPTY = 0;
	G.T_SOLID = 1;
	G.T_ONEWAY = 2;
	G.T_SPIKE = 3;
	G.T_WATER = 4;
	G.T_GATE_B = 5; // azul  - exige pulo duplo
	G.T_GATE_R = 6; // vermelho - exige dash
	G.T_GATE_K = 7; // preto - exige wall jump

	G.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
	G.lerp = function (a, b, t) { return a + (b - a) * t; };
	G.sign = function (v) { return v < 0 ? -1 : v > 0 ? 1 : 0; };
	G.rand = function (a, b) { return a + Math.random() * (b - a); };
	G.approach = function (v, target, delta) {
		return v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
	};

	G.aabb = function (a, b) {
		return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
	};

	// Resolve colisão horizontal contra tiles sólidos.
	function resolveX(e, level) {
		var T = G.TILE;
		var x0 = Math.floor(e.x / T), x1 = Math.floor((e.x + e.w - 1) / T);
		var y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 1) / T);
		for (var ty = y0; ty <= y1; ty++) {
			for (var tx = x0; tx <= x1; tx++) {
				if (level.solidAt(tx, ty)) {
					if (e.vx > 0) e.x = tx * T - e.w;
					else if (e.vx < 0) e.x = (tx + 1) * T;
					e.vx = 0;
					return true;
				}
			}
		}
		return false;
	}

	// Resolve colisão vertical (inclui plataformas atravessáveis quando caindo).
	function resolveY(e, level, prevBottom) {
		var T = G.TILE;
		var x0 = Math.floor(e.x / T), x1 = Math.floor((e.x + e.w - 1) / T);
		var y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 1) / T);
		for (var ty = y0; ty <= y1; ty++) {
			for (var tx = x0; tx <= x1; tx++) {
				var kind = level.tileAt(tx, ty);
				var solid = level.solidAt(tx, ty);
				var oneWay = kind === G.T_ONEWAY && e.vy >= 0 &&
					prevBottom <= ty * T + 2 && !e.dropThrough;
				if (solid || oneWay) {
					if (e.vy > 0) { e.y = ty * T - e.h; return 'ground'; }
					if (e.vy < 0 && solid) { e.y = (ty + 1) * T; return 'ceiling'; }
				}
			}
		}
		return null;
	}

	// Move uma entidade (x, y, w, h, vx, vy) com colisão no level.
	G.moveEntity = function (e, dt, level) {
		var flags = { ground: false, ceiling: false, left: false, right: false };
		var prevBottom = e.y + e.h;
		var dir = e.vx;

		e.x += e.vx * dt;
		if (resolveX(e, level)) {
			if (dir > 0) flags.right = true;
			else if (dir < 0) flags.left = true;
		}

		e.y += e.vy * dt;
		var hitY = resolveY(e, level, prevBottom);
		if (hitY === 'ground') { flags.ground = true; e.vy = 0; }
		else if (hitY === 'ceiling') { flags.ceiling = true; e.vy = 0; }

		return flags;
	};
})(window.G);

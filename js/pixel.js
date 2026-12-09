/* Motor de pixel art: sprites desenhados como matrizes de caracteres com
   paleta. Cada frame é "assado" uma vez num canvas offscreen (1 px = 1 px
   lógico) e depois desenhado com imageSmoothing desligado.

   Formato:
     G.pixel.define('ruff_idle', {
       pal: { '.': null, 'k': '#120d0a', ... },
       fps: 4,
       frames: [ [ '..kk..', ... ], [ ... ] ]
     });

   As âncoras de desenho são: x = centro horizontal, y = pés (embaixo). */
(function (G) {
	'use strict';

	var sprites = {};

	function bakeFrame(def, rows) {
		var h = rows.length, w = 0, y, x;
		for (y = 0; y < h; y++) w = Math.max(w, rows[y].length);
		var c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		var ctx = c.getContext('2d');
		for (y = 0; y < h; y++) {
			var row = rows[y];
			for (x = 0; x < row.length; x++) {
				var color = def.pal[row.charAt(x)];
				if (!color) continue;
				ctx.fillStyle = color;
				ctx.fillRect(x, y, 1, 1);
			}
		}
		return c;
	}

	G.pixel = {
		define: function (name, def) {
			var frames = def.frames.map(function (rows) { return bakeFrame(def, rows); });
			var first = frames[0];
			sprites[name] = {
				w: first.width,
				h: first.height,
				frames: frames,
				fps: def.fps || 0
			};
			return sprites[name];
		},

		has: function (name) { return !!sprites[name]; },

		get: function (name) { return sprites[name] || null; },

		frameIndex: function (s, time) {
			if (!s.fps || s.frames.length < 2) return 0;
			var i = Math.floor(time * s.fps) % s.frames.length;
			return i < 0 ? i + s.frames.length : i;
		},

		/* Desenha o sprite com os pés em (x, y). opts:
		   flip, time (escolhe o frame), frame (força um frame), alpha. */
		draw: function (ctx, name, x, y, opts) {
			var s = sprites[name];
			if (!s) return;
			opts = opts || {};
			var fi = opts.frame != null ? opts.frame : this.frameIndex(s, opts.time || 0);
			if (fi >= s.frames.length) fi = s.frames.length - 1;
			if (fi < 0) fi = 0;
			var flip = opts.flip ? -1 : 1;

			ctx.save();
			if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
			ctx.translate(Math.round(x), Math.round(y));
			ctx.scale(flip, 1);
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(s.frames[fi], -Math.round(s.w / 2), -s.h);
			ctx.restore();
		}
	};
})(window.G);

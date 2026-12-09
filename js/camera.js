/* Câmera com suavização, limites do mapa e tremor de tela. */
(function (G) {
	'use strict';

	G.camera = {
		x: 0, y: 0,
		vw: 0, vh: 0,
		shakeT: 0, shakeDur: 0, shakeMag: 0,
		ox: 0, oy: 0,

		resize: function (w, h) { this.vw = w; this.vh = h; },

		follow: function (target, level, dt, snap) {
			var tx = target.x + target.w / 2 - this.vw / 2;
			var ty = target.y + target.h / 2 - this.vh / 2;
			var maxX = level.w * G.TILE - this.vw;
			var maxY = level.h * G.TILE - this.vh;
			tx = maxX <= 0 ? maxX / 2 : G.clamp(tx, 0, maxX);
			ty = maxY <= 0 ? maxY / 2 : G.clamp(ty, 0, maxY);

			if (snap) {
				this.x = tx;
				this.y = ty;
			} else {
				var k = 1 - Math.pow(0.0005, dt);
				this.x = G.lerp(this.x, tx, k);
				this.y = G.lerp(this.y, ty, k);
			}

			if (this.shakeT > 0) {
				this.shakeT -= dt;
				var m = this.shakeMag * Math.max(0, this.shakeT / this.shakeDur);
				this.ox = (Math.random() * 2 - 1) * m;
				this.oy = (Math.random() * 2 - 1) * m;
			} else {
				this.ox = this.oy = 0;
			}
		},

		shake: function (mag, time) {
			this.shakeMag = mag;
			this.shakeT = time;
			this.shakeDur = time;
		},

		apply: function (ctx) {
			ctx.translate(-Math.round(this.x + this.ox), -Math.round(this.y + this.oy));
		}
	};
})(window.G);

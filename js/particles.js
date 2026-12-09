/* Sistema simples de partículas (poeira, faíscas, rastros, explosões). */
(function (G) {
	'use strict';

	var list = [];
	var MAX = 600;

	G.particles = {
		clear: function () { list.length = 0; },

		spawn: function (o) {
			if (list.length >= MAX) list.shift();
			list.push({
				x: o.x, y: o.y,
				vx: o.vx || 0, vy: o.vy || 0,
				life: o.life || 0.5,
				max: o.life || 0.5,
				size: o.size || 3,
				color: o.color || '#fff',
				gravity: o.gravity || 0,
				drag: o.drag == null ? 0.99 : o.drag,
				shape: o.shape || 'rect'
			});
		},

		dust: function (x, y, dir) {
			for (var i = 0; i < 5; i++) {
				this.spawn({
					x: x + G.rand(-6, 6), y: y - 2,
					vx: (dir || 0) * G.rand(10, 60) + G.rand(-40, 40),
					vy: G.rand(-60, -10),
					life: G.rand(0.25, 0.5), size: G.rand(2, 4),
					color: 'rgba(200,190,170,0.8)', gravity: 120
				});
			}
		},

		burst: function (x, y, color, n) {
			for (var i = 0; i < n; i++) {
				var a = Math.random() * Math.PI * 2;
				var sp = G.rand(40, 220);
				this.spawn({
					x: x, y: y,
					vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
					life: G.rand(0.25, 0.7), size: G.rand(2, 5),
					color: color, gravity: 260, drag: 0.96
				});
			}
		},

		trail: function (x, y, color) {
			this.spawn({
				x: x + G.rand(-4, 4), y: y + G.rand(-10, 10),
				vx: G.rand(-20, 20), vy: G.rand(-20, 20),
				life: 0.3, size: G.rand(3, 6),
				color: color, drag: 0.94
			});
		},

		update: function (dt) {
			for (var i = list.length - 1; i >= 0; i--) {
				var p = list[i];
				p.life -= dt;
				if (p.life <= 0) { list.splice(i, 1); continue; }
				p.vy += p.gravity * dt;
				p.vx *= Math.pow(p.drag, dt * 60);
				p.vy *= Math.pow(p.drag, dt * 60);
				p.x += p.vx * dt;
				p.y += p.vy * dt;
			}
		},

		draw: function (ctx) {
			for (var i = 0; i < list.length; i++) {
				var p = list[i];
				var t = p.life / p.max;
				ctx.globalAlpha = Math.max(0, Math.min(1, t * 1.4));
				ctx.fillStyle = p.color;
				ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
			}
			ctx.globalAlpha = 1;
		}
	};
})(window.G);

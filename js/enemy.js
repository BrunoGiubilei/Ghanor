/* Inimigos: morto-vivo patrulhador, morcego, familiar atirador, anjo de Mubruk
   e soldado hobgoblin a serviço de Zamir. */
(function (G) {
	'use strict';

	var TYPES = {
		1: { name: 'Morto-vivo', w: 22, h: 30, hp: 2, color: '#cfc3a8' },
		2: { name: 'Morcego espectral', w: 22, h: 16, hp: 1, color: '#9a7aff' },
		3: { name: 'Familiar', w: 22, h: 26, hp: 2, color: '#ff8a5a' },
		4: { name: 'Anjo de Mubruk', w: 26, h: 30, hp: 3, color: '#ffd97a' },
		5: { name: 'Soldado de Zamir', w: 22, h: 30, hp: 3, color: '#d08a5a' }
	};

	function Enemy(type, x, y) {
		var d = TYPES[type] || TYPES[1];
		this.type = type;
		this.name = d.name;
		this.w = d.w;
		this.h = d.h;
		this.x = x - this.w / 2;
		this.y = y - this.h / 2;
		this.homeX = this.x;
		this.homeY = this.y;
		this.vx = 0;
		this.vy = 0;
		this.hp = d.hp;
		this.maxHp = d.hp;
		this.dead = false;
		this.hurtT = 0;
		this.hitFlash = 0;
		this.dir = Math.random() < 0.5 ? -1 : 1;
		this.t = Math.random() * 10;
		this.cd = G.rand(0.5, 2);
		this.charging = 0;
		this.grounded = false;
	}

	Enemy.prototype = {
		update: function (dt, level, player) {
			this.t += dt;
			if (this.hurtT > 0) this.hurtT -= dt;
			if (this.hitFlash > 0) this.hitFlash -= dt;
			this.cd -= dt;

			var px = player.x + player.w / 2;
			var py = player.y + player.h / 2;
			var dx = px - (this.x + this.w / 2);
			var dy = py - (this.y + this.h / 2);
			var dist = Math.sqrt(dx * dx + dy * dy);

			if (this.type === 1) {
				// patrulhador
				this.vx = this.dir * 55;
				this.vy = Math.min(this.vy + 2000 * dt, 900);
				var flags = G.moveEntity(this, dt, level);
				this.grounded = flags.ground;
				if (flags.left) this.dir = 1;
				if (flags.right) this.dir = -1;
				// vira na borda
				if (this.grounded) {
					var aheadX = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
					var tx = Math.floor(aheadX / G.TILE);
					var ty = Math.floor((this.y + this.h + 4) / G.TILE);
					if (!level.solidAt(tx, ty)) this.dir *= -1;
				}
				if (this.y > level.h * G.TILE + 100) this.dead = true;
			} else if (this.type === 2) {
				// morcego
				var sees2 = dist < 260 && !player.dead && !player.invisible;
				var target = sees2 ? { x: px, y: py } :
					{ x: this.homeX + Math.sin(this.t * 0.7) * 90, y: this.homeY + Math.sin(this.t * 2.1) * 26 };
				var sp = sees2 ? 110 : 50;
				var ddx = target.x - (this.x + this.w / 2);
				var ddy = target.y - (this.y + this.h / 2);
				var dl = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
				this.vx = G.lerp(this.vx, ddx / dl * sp, dt * 3);
				this.vy = G.lerp(this.vy, ddy / dl * sp, dt * 3);
				this.x += this.vx * dt;
				this.y += this.vy * dt;
			} else if (this.type === 3) {
				// atirador
				this.y = this.homeY + Math.sin(this.t * 1.6) * 10;
				if (dist < 440 && this.cd <= 0 && !player.dead && !player.invisible) {
					this.cd = 2.2;
					var ddx2 = px - (this.x + this.w / 2);
					var ddy2 = py - (this.y + this.h / 2);
					var dl2 = Math.sqrt(ddx2 * ddx2 + ddy2 * ddy2) || 1;
					G.game.projectiles.push({
						x: this.x + this.w / 2, y: this.y + this.h / 2,
						vx: ddx2 / dl2 * 190, vy: ddy2 / dl2 * 190,
						r: 5, life: 4, owner: 'enemy', color: '#ff8a5a'
					});
					G.audio.denied();
				}
			} else if (this.type === 4) {
				// anjo: investe quando o jogador está perto
				if (this.charging > 0) {
					this.charging -= dt;
					this.x += this.vx * dt;
					this.y += this.vy * dt;
					if (this.charging <= 0) {
						this.vx = 0;
						this.vy = 0;
						this.cd = 1.6;
					}
				} else {
					this.y = this.homeY + Math.sin(this.t * 2) * 14;
					if (dist < 340 && this.cd <= 0 && !player.dead && !player.invisible) {
						var ddx3 = px - (this.x + this.w / 2);
						var ddy3 = py - (this.y + this.h / 2);
						var dl3 = Math.sqrt(ddx3 * ddx3 + ddy3 * ddy3) || 1;
						this.vx = ddx3 / dl3 * 380;
						this.vy = ddy3 / dl3 * 380;
						this.charging = 0.45;
						G.audio.gate();
					}
				}
			} else if (this.type === 5) {
				// soldado: patrulha e avança com a lança quando vê o jogador
				var sees = dist < 240 && Math.abs(dy) < 80 && !player.dead && !player.invisible;
				if (sees) this.dir = dx > 0 ? 1 : -1;
				this.vx = this.dir * (sees ? 95 : 45);
				this.vy = Math.min(this.vy + 2000 * dt, 900);
				var flags5 = G.moveEntity(this, dt, level);
				this.grounded = flags5.ground;
				if (flags5.left) this.dir = 1;
				if (flags5.right) this.dir = -1;
				// vira na borda
				if (this.grounded) {
					var aheadX5 = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
					var tx5 = Math.floor(aheadX5 / G.TILE);
					var ty5 = Math.floor((this.y + this.h + 4) / G.TILE);
					if (!level.solidAt(tx5, ty5)) this.dir *= -1;
				}
				if (this.y > level.h * G.TILE + 100) this.dead = true;
			}
		},

		hit: function (dmg, dir) {
			this.hp -= dmg;
			this.hurtT = 0.18;
			this.hitFlash = 0.12;
			if (this.type === 1 || this.type === 4 || this.type === 5) {
				this.vx = dir * 180;
				this.vy = -140;
			} else {
				this.x += dir * 14;
			}
			if (this.hp <= 0) this.dead = true;
			var col = TYPES[this.type].color;
			G.particles.burst(this.x + this.w / 2, this.y + this.h / 2, col, 10);
		},

		box: function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; },

		draw: function (ctx, time) {
			var cx = this.x + this.w / 2;
			var flash = this.hitFlash > 0;
			ctx.save();
			ctx.translate(cx, this.y + this.h);
			if (this.type === 1) {
				ctx.fillStyle = flash ? '#fff' : '#cfc3a8';
				ctx.fillRect(-6, -18, 12, 12);
				ctx.fillRect(-8, -4, 5, 4);
				ctx.fillRect(3, -4, 5, 4);
				ctx.beginPath();
				ctx.arc(0, -24, 7, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#1a1410';
				ctx.fillRect(-4, -26, 3, 3);
				ctx.fillRect(2, -26, 3, 3);
				ctx.fillRect(-2, -21, 4, 2);
			} else if (this.type === 2) {
				var flap = Math.sin(time * 14 + this.t) * 6;
				ctx.fillStyle = flash ? '#fff' : '#7a5fd0';
				ctx.beginPath();
				ctx.moveTo(0, -8);
				ctx.lineTo(-16, -8 - flap);
				ctx.lineTo(-6, 0);
				ctx.fill();
				ctx.beginPath();
				ctx.moveTo(0, -8);
				ctx.lineTo(16, -8 - flap);
				ctx.lineTo(6, 0);
				ctx.fill();
				ctx.fillStyle = flash ? '#fff' : '#3a2a5a';
				ctx.beginPath();
				ctx.arc(0, -8, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#ff6a8a';
				ctx.fillRect(-3, -10, 2, 2);
				ctx.fillRect(1, -10, 2, 2);
			} else if (this.type === 3) {
				ctx.fillStyle = flash ? '#fff' : '#4a2a22';
				ctx.beginPath();
				ctx.moveTo(-9, 0);
				ctx.lineTo(0, -26);
				ctx.lineTo(9, 0);
				ctx.fill();
				ctx.fillStyle = flash ? '#fff' : '#ff8a5a';
				ctx.beginPath();
				ctx.arc(0, -12, 3.5, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = 0.2;
				ctx.beginPath();
				ctx.arc(0, -12, 9 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = 1;
			} else if (this.type === 5) {
				// hobgoblin soldado: elmo, escudo e lança
				var step = Math.sin(time * 10 + this.t) * 2;
				ctx.fillStyle = flash ? '#fff' : '#6a4a2e';
				ctx.fillRect(-7, -16, 14, 12);
				ctx.fillRect(-6 + step, -4, 5, 4);
				ctx.fillRect(1 - step, -4, 5, 4);
				ctx.fillStyle = flash ? '#fff' : '#8a6a4a';
				ctx.beginPath();
				ctx.arc(0, -20, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#9aa2b0';
				ctx.fillRect(-7, -26, 14, 5);
				ctx.fillStyle = '#b08a4a';
				ctx.beginPath();
				ctx.arc(-9, -12, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = '#d8c8a8';
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.moveTo(9, -2);
				ctx.lineTo(9, -30);
				ctx.stroke();
				ctx.fillStyle = '#c0c4cc';
				ctx.beginPath();
				ctx.moveTo(9, -34);
				ctx.lineTo(6, -28);
				ctx.lineTo(12, -28);
				ctx.fill();
			} else {
				var wf = Math.sin(time * 6 + this.t) * 4;
				ctx.fillStyle = flash ? '#fff' : '#ffd97a';
				ctx.beginPath();
				ctx.moveTo(0, -16);
				ctx.lineTo(-18, -22 - wf);
				ctx.lineTo(-8, -6);
				ctx.fill();
				ctx.beginPath();
				ctx.moveTo(0, -16);
				ctx.lineTo(18, -22 - wf);
				ctx.lineTo(8, -6);
				ctx.fill();
				ctx.fillStyle = flash ? '#fff' : '#e8c890';
				ctx.fillRect(-5, -18, 10, 14);
				ctx.beginPath();
				ctx.arc(0, -22, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#fff';
				ctx.beginPath();
				ctx.arc(0, -28, 3 + Math.sin(time * 4) * 1, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.restore();

			// barra de vida para inimigos mais fortes
			if (this.maxHp > 1 && this.hp < this.maxHp && this.hp > 0) {
				ctx.fillStyle = 'rgba(0,0,0,0.6)';
				ctx.fillRect(this.x, this.y - 8, this.w, 3);
				ctx.fillStyle = '#ff5a4a';
				ctx.fillRect(this.x, this.y - 8, this.w * this.hp / this.maxHp, 3);
			}
		}
	};

	G.Enemy = Enemy;
})(window.G);

/* Chefe: Zamir, o demônio-leão. Acorda quando o jogador entra na arena,
   persegue com saltos e, na segunda fase, cospe projéteis. */
(function (G) {
	'use strict';

	var T = G.TILE;

	function Boss(x, y) {
		this.w = 56;
		this.h = 48;
		this.x = x - this.w / 2;
		this.y = y - this.h;
		this.vx = 0;
		this.vy = 0;
		this.hp = 22;
		this.maxHp = 22;
		this.active = false;
		this.awake = false;
		this.dead = false;
		this.hurtT = 0;
		this.hitFlash = 0;
		this.cd = 1.2;
		this.t = 0;
		this.facing = -1;
		this.grounded = false;
		this.arenaX0 = this.x - 13 * T;
		this.arenaX1 = this.x + this.w + 15 * T;
	}

	Boss.prototype = {
		update: function (dt, level, player) {
			this.t += dt;
			if (this.hurtT > 0) this.hurtT -= dt;
			if (this.hitFlash > 0) this.hitFlash -= dt;
			if (this.dead) return;

			var px = player.x + player.w / 2;
			var cx = this.x + this.w / 2;

			if (!this.active) {
				if (Math.abs(px - cx) < 12 * T && !player.dead) {
					this.active = true;
					this.awake = true;
					G.camera.shake(6, 0.5);
					G.audio.boss();
				}
				return;
			}

			// trava o jogador na arena
			player.x = G.clamp(player.x, this.arenaX0 + 8, this.arenaX1 - player.w - 8);

			this.facing = px < cx ? -1 : 1;
			this.cd -= dt;

			// gravidade
			this.vy = Math.min(this.vy + 2000 * dt, 1000);

			// decisões quando no chão
			if (this.grounded && this.cd <= 0) {
				var phase2 = this.hp < this.maxHp / 2;
				if (phase2 && Math.random() < 0.4) {
					// cospe 3 projéteis
					this.cd = 1.6;
					G.audio.hurt();
					for (var i = -1; i <= 1; i++) {
						var dx = px - cx, dy = (player.y + 16) - (this.y + 20);
						var dl = Math.sqrt(dx * dx + dy * dy) || 1;
						var ang = Math.atan2(dy, dx) + i * 0.3;
						G.game.projectiles.push({
							x: cx, y: this.y + 20,
							vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230,
							r: 6, life: 5, owner: 'boss', color: '#ff4a6a'
						});
					}
				} else {
					// salto na direção do jogador
					this.cd = G.rand(1.1, 1.9);
					this.vx = this.facing * G.rand(160, 260);
					this.vy = -620;
					this.grounded = false;
					G.particles.dust(this.x + this.w / 2, this.y + this.h, 0);
				}
			}

			if (this.grounded) this.vx = G.approach(this.vx, 0, 900 * dt);

			var flags = G.moveEntity(this, dt, level);
			this.grounded = flags.ground;
			if (flags.left || flags.right) {
				this.vx = 0;
				this.x = G.clamp(this.x, this.arenaX0, this.arenaX1 - this.w);
			}
			this.x = G.clamp(this.x, this.arenaX0, this.arenaX1 - this.w);

			// dano por contato
			if (G.aabb(player, this) && player.inv <= 0) {
				player.hurt(1, this.x + this.w / 2);
			}
		},

		hit: function (dmg, dir) {
			if (this.dead) return;
			this.hp -= dmg;
			this.hurtT = 0.15;
			this.hitFlash = 0.1;
			this.vx += dir * 60;
			G.particles.burst(this.x + this.w / 2, this.y + this.h / 2, '#ff8a6a', 12);
			if (this.hp <= 0) {
				this.hp = 0;
				this.dead = true;
				G.camera.shake(10, 0.6);
				for (var i = 0; i < 5; i++) {
					G.particles.burst(this.x + G.rand(0, this.w), this.y + G.rand(0, this.h), i % 2 ? '#ffd97a' : '#ff6a4a', 18);
				}
			}
		},

		box: function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; },

		draw: function (ctx, time) {
			if (this.dead) return;
			var cx = this.x + this.w / 2;
			var flash = this.hitFlash > 0;

			// barreira da arena
			if (this.active) {
				ctx.globalAlpha = 0.25 + Math.sin(time * 5) * 0.1;
				ctx.fillStyle = '#ff4a6a';
				ctx.fillRect(this.arenaX0, this.y - 400, 6, 600);
				ctx.fillRect(this.arenaX1 - 6, this.y - 400, 6, 600);
				ctx.globalAlpha = 1;
			}

			ctx.save();
			ctx.translate(cx, this.y + this.h);
			if (this.facing > 0) ctx.scale(-1, 1);

			// sombra
			ctx.fillStyle = 'rgba(0,0,0,0.35)';
			ctx.beginPath();
			ctx.ellipse(0, 2, this.w / 2, 6, 0, 0, Math.PI * 2);
			ctx.fill();

			// corpo
			ctx.fillStyle = flash ? '#ffffff' : '#6a2418';
			ctx.beginPath();
			ctx.ellipse(0, -22, 26, 20, 0, 0, Math.PI * 2);
			ctx.fill();

			// juba
			ctx.fillStyle = flash ? '#ffffff' : '#3a120c';
			for (var i = 0; i < 9; i++) {
				var a = -Math.PI + i * (Math.PI / 8);
				ctx.beginPath();
				ctx.moveTo(Math.cos(a) * 18, -28 + Math.sin(a) * 14);
				ctx.lineTo(Math.cos(a) * 34, -28 + Math.sin(a) * 26);
				ctx.lineTo(Math.cos(a + 0.2) * 18, -28 + Math.sin(a + 0.2) * 14);
				ctx.fill();
			}

			// cabeça
			ctx.fillStyle = flash ? '#ffffff' : '#8a3220';
			ctx.beginPath();
			ctx.ellipse(0, -34, 16, 13, 0, 0, Math.PI * 2);
			ctx.fill();

			// chifres
			ctx.fillStyle = '#d8c8a8';
			ctx.beginPath();
			ctx.moveTo(-10, -44);
			ctx.lineTo(-18, -56);
			ctx.lineTo(-4, -46);
			ctx.fill();
			ctx.beginPath();
			ctx.moveTo(10, -44);
			ctx.lineTo(18, -56);
			ctx.lineTo(4, -46);
			ctx.fill();

			// olhos
			ctx.fillStyle = this.active ? '#ffdd55' : '#7a5a3a';
			ctx.beginPath();
			ctx.arc(-6, -36, 3, 0, Math.PI * 2);
			ctx.arc(6, -36, 3, 0, Math.PI * 2);
			ctx.fill();
			if (this.active) {
				ctx.fillStyle = 'rgba(255,221,85,0.18)';
				ctx.beginPath();
				ctx.arc(0, -36, 18 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
				ctx.fill();
			}

			// patas
			ctx.fillStyle = flash ? '#ffffff' : '#4a180f';
			ctx.fillRect(-22, -8, 12, 8);
			ctx.fillRect(10, -8, 12, 8);

			ctx.restore();
		}
	};

	G.Boss = Boss;
})(window.G);

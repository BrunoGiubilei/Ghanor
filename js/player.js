/* Jogador (Ruff): movimento, pulo com coyote time/buffer, pulo duplo, dash,
   wall slide/jump, ataque de espada, água, dano e morte. */
(function (G) {
	'use strict';

	function Player(x, y) {
		this.x = x;
		this.y = y;
		this.w = 20;
		this.h = 32;
		this.vx = 0;
		this.vy = 0;
		this.facing = 1;
		this.grounded = false;
		this.coyote = 0;
		this.jumpBuf = 0;
		this.airJumps = 0;
		this.dashT = 0;
		this.dashCd = 0;
		this.dashDir = 1;
		this.wallDir = 0;
		this.wallSliding = false;
		this.attackT = 0;
		this.attackCd = 0;
		this.attackHits = [];
		this.inv = 0;
		this.hurtT = 0;
		this.maxHp = G.progress.maxHp;
		this.hp = this.maxHp;
		this.inWater = false;
		this.surfaceCd = 0;
		this.dead = false;
		this.animT = 0;
		this.squash = 1;
		this.stillT = 0;
		this.invisible = false;
		this.prevVy = 0;
		this.dropThrough = false;
		this.respawn = { x: x, y: y };
	}

	Player.prototype = {
		get abilities() { return G.progress.abilities; },

		update: function (dt, level) {
			var inp = G.input;
			var ab = G.progress.abilities;
			this.animT += dt;
			this.prevVy = this.vy;

			if (this.inv > 0) this.inv -= dt;
			if (this.hurtT > 0) this.hurtT -= dt;
			if (this.dashCd > 0) this.dashCd -= dt;
			if (this.attackT > 0) this.attackT -= dt;
			if (this.attackCd > 0) this.attackCd -= dt;
			if (this.surfaceCd > 0) this.surfaceCd -= dt;

			var ax = (inp.down('right') ? 1 : 0) - (inp.down('left') ? 1 : 0);
			var inWater = level.waterAt(this.x + this.w / 2, this.y + this.h / 2);
			this.inWater = inWater;

			// Dash
			if (inp.justPressed('dash') && ab.dash && this.dashCd <= 0 && this.dashT <= 0 && this.hurtT <= 0) {
				this.dashT = 0.15;
				this.dashCd = 0.45;
				this.dashDir = ax !== 0 ? ax : this.facing;
				this.facing = this.dashDir;
				G.audio.dash();
			}
			if (this.dashT > 0) {
				this.dashT -= dt;
				this.vx = this.dashDir * 620;
				this.vy = 0;
				G.particles.trail(this.x + this.w / 2, this.y + this.h / 2, 'rgba(180,220,255,0.6)');
				if (this.dashT <= 0) this.vx *= 0.45;
			} else {
				// Movimento horizontal
				var maxSpeed = inWater ? 150 : 250;
				var accel = this.grounded ? 2400 : (inWater ? 1200 : 1700);
				if (ax !== 0) {
					this.vx = G.approach(this.vx, ax * maxSpeed, accel * dt);
					this.facing = ax;
				} else {
					this.vx = G.approach(this.vx, 0, (this.grounded ? 2600 : 300) * dt);
				}

				// Buffer e coyote
				if (inp.justPressed('jump')) this.jumpBuf = 0.12;
				if (this.jumpBuf > 0) this.jumpBuf -= dt;

				// Wall slide
				this.wallSliding = false;
				if (!this.grounded && this.wallDir !== 0 && ax === this.wallDir && this.vy > 40) {
					this.wallSliding = true;
					this.vy = Math.min(this.vy, ab.wallJump ? 120 : 240);
					if (Math.random() < 0.3) {
						G.particles.spawn({
							x: this.x + (this.wallDir > 0 ? this.w : 0), y: this.y + G.rand(4, this.h),
							vx: -this.wallDir * G.rand(10, 40), vy: G.rand(-20, 20),
							life: 0.3, size: 2, color: 'rgba(200,190,170,0.7)'
						});
					}
				}

				// Pulo
				if (this.jumpBuf > 0) {
					if (inWater && !this.grounded) {
						// braçada: mais forte perto da superfície, para sair da água
						var surface = !level.waterAt(this.x + this.w / 2, this.y - 6);
						this.vy = surface ? -620 : -420;
						this.jumpBuf = 0;
						this.squash = 0.8;
						G.audio.jump();
						G.particles.spawn({
							x: this.x + this.w / 2, y: this.y + 6,
							vx: G.rand(-50, 50), vy: G.rand(-70, -20),
							life: 0.45, size: 3, color: 'rgba(160,220,255,0.8)', gravity: 260
						});
					} else if (this.coyote > 0 || this.grounded) {
						this.vy = -720;
						this.jumpBuf = 0;
						this.coyote = 0;
						this.grounded = false;
						this.squash = 0.75;
						G.audio.jump();
						G.particles.dust(this.x + this.w / 2, this.y + this.h, 0);
					} else if (this.wallSliding && ab.wallJump) {
						this.vy = -690;
						this.vx = -this.wallDir * 320;
						this.facing = -this.wallDir;
						this.jumpBuf = 0;
						this.airJumps = 0;
						this.squash = 0.75;
						G.audio.wallJump();
						G.particles.burst(this.x + (this.wallDir > 0 ? this.w : 0), this.y + this.h / 2, '#cfc3a8', 6);
					} else if (this.airJumps < (ab.doubleJump ? 1 : 0)) {
						this.airJumps++;
						this.vy = -640;
						this.jumpBuf = 0;
						this.squash = 0.7;
						G.audio.doubleJump();
						G.particles.burst(this.x + this.w / 2, this.y + this.h, '#9fd8ff', 10);
					}
				}

				// Pulo variável
				if (!inWater && !inp.down('jump') && this.vy < -260) this.vy = -260;

				// Gravidade
				var grav = inWater ? 500 : 2000;
				var maxFall = inWater ? 140 : 1050;
				this.vy = Math.min(this.vy + grav * dt, maxFall);
				if (inWater && inp.down('jump') && this.vy > -240) {
					// nadar para cima segurando o pulo
					this.vy = G.approach(this.vy, -240, 1400 * dt);
				}
				if (inWater && inp.down('jump') && this.surfaceCd <= 0 &&
					!level.waterAt(this.x + this.w / 2, this.y - 10)) {
					// impulso automático ao chegar na superfície segurando o pulo
					this.vy = -620;
					this.surfaceCd = 0.45;
					G.particles.spawn({
						x: this.x + this.w / 2, y: this.y + 8,
						vx: G.rand(-40, 40), vy: G.rand(-50, -10),
						life: 0.4, size: 2, color: 'rgba(160,220,255,0.7)', gravity: 300
					});
				}
			}

			// Ataque
			if (inp.justPressed('attack') && this.attackCd <= 0 && this.dashT <= 0) {
				this.attackT = 0.2;
				this.attackCd = 0.32;
				this.attackHits = [];
				G.audio.swing();
			}

			// Movimento + colisão
			var wasGrounded = this.grounded;
			var flags = G.moveEntity(this, dt, level);
			this.grounded = flags.ground;
			if (flags.left) this.wallDir = -1;
			else if (flags.right) this.wallDir = 1;
			if (!flags.left && !flags.right && this.grounded) this.wallDir = 0;

			if (this.grounded) {
				this.coyote = 0.1;
				this.airJumps = 0;
				if (!wasGrounded && this.prevVy > 380) {
					G.particles.dust(this.x + this.w / 2, this.y + this.h, 0);
					this.squash = 1.25;
				}
			} else if (this.coyote > 0) {
				this.coyote -= dt;
			}

			this.squash = G.lerp(this.squash, 1, Math.min(1, dt * 14));

			// Véu da Santa Imuen: parado por um instante, some da vista dos inimigos
			var still = ax === 0 && Math.abs(this.vx) < 5 && this.grounded &&
				this.dashT <= 0 && this.attackT <= 0;
			this.stillT = still ? this.stillT + dt : 0;
			this.invisible = !!G.progress.blessings.imuen && this.stillT > 1.2;

			// Espinhos
			if (this.inv <= 0 && level.spikeAt(this.x + this.w / 2, this.y + this.h - 4)) {
				this.hurt(2, this.x);
			}

			if (this.y > level.h * G.TILE + 200) this.hurt(999, this.x);
		},

		attackBox: function () {
			if (this.attackT <= 0) return null;
			return {
				x: this.facing > 0 ? this.x + this.w - 6 : this.x - 26,
				y: this.y + 1,
				w: 26, h: 26
			};
		},

		hurt: function (dmg, fromX) {
			if (this.inv > 0 || this.dashT > 0 || this.dead) return;
			this.hp -= dmg;
			this.inv = G.progress.blessings.crysnia ? 1.6 : 1.0;
			this.hurtT = 0.28;
			var dir = (this.x + this.w / 2) < fromX ? -1 : 1;
			this.vx = dir * 300;
			this.vy = -340;
			this.attackT = 0;
			G.camera.shake(7, 0.3);
			G.audio.hurt();
			G.particles.burst(this.x + this.w / 2, this.y + this.h / 2, '#ff7a6a', 12);
			if (this.hp <= 0) {
				this.hp = 0;
				this.dead = true;
			}
		},

		heal: function (n) {
			this.maxHp += n;
			this.hp = this.maxHp;
		},

		respawnAt: function (x, y) {
			this.x = x; this.y = y;
			this.vx = this.vy = 0;
			this.hp = this.maxHp;
			this.dead = false;
			this.inv = 1.2;
			this.dashT = 0;
			this.dashCd = 0;
			this.attackT = 0;
			this.respawn = { x: x, y: y };
		},

		draw: function (ctx, time) {
			if (this.inv > 0 && Math.floor(this.inv * 14) % 2 === 0) return;

			var cx = this.x + this.w / 2;
			var feet = this.y + this.h;
			var flip = this.facing < 0;

			// escolhe a animação pelo estado
			var anim = 'ruff_idle';
			if (this.hurtT > 0.12) anim = 'ruff_hurt';
			else if (this.attackT > 0) anim = 'ruff_attack';
			else if (this.dashT > 0) anim = 'ruff_dash';
			else if (!this.grounded) anim = this.wallSliding ? 'ruff_wall' : (this.vy < 0 ? 'ruff_jump' : 'ruff_fall');
			else if (Math.abs(this.vx) > 20) anim = 'ruff_run';

			if (!G.pixel.has(anim)) anim = 'ruff_idle';

			ctx.save();
			if (this.invisible) ctx.globalAlpha = 0.25;
			ctx.imageSmoothingEnabled = false;
			G.pixel.draw(ctx, anim, cx, feet, { flip: flip, time: this.animT + time * 0 });

			// rastro de ataque
			if (this.attackT > 0) {
				var a = 1 - this.attackT / 0.2;
				ctx.globalAlpha = 0.7 * (1 - a * 0.5);
				ctx.strokeStyle = '#fff3c4';
				ctx.lineWidth = 3;
				ctx.beginPath();
				ctx.arc(cx + this.facing * 8, feet - 18, 16, -Math.PI / 2 + a * 1.4, Math.PI / 2 - a * 0.4);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			ctx.restore();

			// escudo em i-frames
			if (this.inv > 0.6) {
				ctx.globalAlpha = (this.inv - 0.6) * 0.4;
				ctx.strokeStyle = '#9fd8ff';
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(cx, this.y + this.h / 2, 24, 0, Math.PI * 2);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
		}
	};

	G.Player = Player;
})(window.G);

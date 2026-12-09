/* Interface: HUD, minimapa, telas (título, pausa, morte, vitória) e diálogos. */
(function (G) {
	'use strict';

	var hints = [];

	function wrap(ctx, text, maxW) {
		var words = text.split(' ');
		var lines = [], line = '';
		words.forEach(function (w) {
			var test = line ? line + ' ' + w : w;
			if (ctx.measureText(test).width > maxW && line) {
				lines.push(line);
				line = w;
			} else {
				line = test;
			}
		});
		if (line) lines.push(line);
		return lines;
	}

	function heart(ctx, x, y, s, filled) {
		ctx.beginPath();
		ctx.moveTo(x, y + s * 0.32);
		ctx.bezierCurveTo(x, y + s * 0.06, x - s * 0.46, y + s * 0.02, x - s * 0.46, y + s * 0.3);
		ctx.bezierCurveTo(x - s * 0.46, y + s * 0.58, x - s * 0.1, y + s * 0.78, x, y + s * 0.95);
		ctx.bezierCurveTo(x + s * 0.1, y + s * 0.78, x + s * 0.46, y + s * 0.58, x + s * 0.46, y + s * 0.3);
		ctx.bezierCurveTo(x + s * 0.46, y + s * 0.02, x, y + s * 0.06, x, y + s * 0.32);
		ctx.fill();
	}

	function drawCover(ctx, img, w, h) {
		var s = Math.max(w / img.width, h / img.height);
		var iw = img.width * s, ih = img.height * s;
		ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
	}

	G.ui = {
		dialogue: null,
		queue: [],
		zoneToast: 0,
		zoneName: '',

		say: function (lines) {
			this.queue = this.queue.concat(lines);
			if (!this.dialogue) this.advance();
		},
		advance: function () {
			this.dialogue = this.queue.shift() || null;
			return this.dialogue;
		},
		isTalking: function () { return !!this.dialogue; },

		hint: function (text) { hints = [{ text: text, timer: 2.6 }]; },
		update: function (dt) {
			for (var i = hints.length - 1; i >= 0; i--) {
				hints[i].timer -= dt;
				if (hints[i].timer <= 0) hints.splice(i, 1);
			}
			if (this.zoneToast > 0) this.zoneToast -= dt;
		},
		showZone: function (name) {
			this.zoneName = name;
			this.zoneToast = 3.2;
		},

		/* ---------- HUD ---------- */
		drawHUD: function (ctx, w, h, player, boss) {
			// corações
			var hp = player.hp, max = player.maxHp;
			for (var i = 0; i < max; i++) {
				ctx.fillStyle = i < hp ? '#e8483a' : 'rgba(80,40,40,0.6)';
				heart(ctx, 26 + i * 26, 20, 22, i < hp);
			}

			// ícones de habilidade
			var ab = G.progress.abilities;
			var icons = [];
			if (ab.doubleJump) icons.push({ glyph: '⇈', color: '#5aa9ff' });
			if (ab.dash) icons.push({ glyph: '»', color: '#ff5a4a' });
			if (ab.wallJump) icons.push({ glyph: '⇞', color: '#b06aff' });
			ctx.font = 'bold 15px monospace';
			ctx.textAlign = 'center';
			icons.forEach(function (ic, idx) {
				var ix = 26 + idx * 30, iy = 66;
				ctx.fillStyle = 'rgba(10,8,14,0.7)';
				ctx.fillRect(ix - 12, iy - 12, 24, 24);
				ctx.strokeStyle = ic.color;
				ctx.lineWidth = 1.5;
				ctx.strokeRect(ix - 12.5, iy - 12.5, 25, 25);
				ctx.fillStyle = ic.color;
				ctx.fillText(ic.glyph, ix, iy + 6);
			});

			// bênçãos dos santos
			var bx = 26 + icons.length * 30;
			Object.keys(G.saints).forEach(function (id) {
				if (!G.progress.blessings[id]) return;
				var st = G.saints[id];
				ctx.fillStyle = 'rgba(10,8,14,0.7)';
				ctx.fillRect(bx - 12, 54, 24, 24);
				ctx.strokeStyle = st.color;
				ctx.lineWidth = 1.5;
				ctx.strokeRect(bx - 12.5, 53.5, 25, 25);
				ctx.fillStyle = st.color;
				ctx.fillText(st.glyph, bx, 72);
				bx += 30;
			});
			ctx.textAlign = 'left';

			// nome da zona
			if (this.zoneToast > 0) {
				var a = Math.min(1, this.zoneToast * 1.6) * Math.min(1, (3.2 - this.zoneToast) * 3);
				ctx.globalAlpha = a;
				ctx.font = 'italic 30px Georgia, serif';
				ctx.textAlign = 'center';
				ctx.fillStyle = 'rgba(0,0,0,0.6)';
				ctx.fillText(this.zoneName, w / 2 + 2, 92);
				ctx.fillStyle = '#e8dcc0';
				ctx.fillText(this.zoneName, w / 2, 90);
				ctx.textAlign = 'left';
				ctx.globalAlpha = 1;
			}

			// barra do chefe
			if (boss && boss.active && !boss.dead) {
				var bw = Math.min(520, w * 0.5);
				var bx = (w - bw) / 2, by = h - 52;
				ctx.font = 'italic 16px Georgia, serif';
				ctx.textAlign = 'center';
				ctx.fillStyle = '#e8dcc0';
				ctx.fillText('Zamir, o Demônio-Leão', w / 2, by - 8);
				ctx.textAlign = 'left';
				ctx.fillStyle = 'rgba(0,0,0,0.65)';
				ctx.fillRect(bx - 2, by - 2, bw + 4, 14);
				ctx.fillStyle = '#5a1a14';
				ctx.fillRect(bx, by, bw, 10);
				ctx.fillStyle = '#e8483a';
				ctx.fillRect(bx, by, bw * boss.hp / boss.maxHp, 10);
				ctx.strokeStyle = '#c9a15a';
				ctx.lineWidth = 1;
				ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, 13);
			}

			// dicas
			hints.forEach(function (hn, idx) {
				ctx.globalAlpha = Math.min(1, hn.timer);
				ctx.font = 'italic 17px Georgia, serif';
				ctx.textAlign = 'center';
				ctx.fillStyle = '#e8dcc0';
				ctx.strokeStyle = 'rgba(0,0,0,0.8)';
				ctx.lineWidth = 3;
				ctx.strokeText(hn.text, w / 2, h - 90 - idx * 26);
				ctx.fillText(hn.text, w / 2, h - 90 - idx * 26);
				ctx.textAlign = 'left';
				ctx.globalAlpha = 1;
			});
		},

		/* ---------- Minimapa ---------- */
		drawMinimap: function (ctx, w, h, level, explored, player, boss) {
			var scale = 1.55;
			var mw = level.w * scale, mh = level.h * scale;
			var ox = w - mw - 18, oy = 16;

			ctx.globalAlpha = 0.8;
			ctx.fillStyle = 'rgba(5,4,10,0.85)';
			ctx.fillRect(ox - 5, oy - 5, mw + 10, mh + 10);
			ctx.strokeStyle = 'rgba(201,161,90,0.5)';
			ctx.strokeRect(ox - 5.5, oy - 5.5, mw + 11, mh + 11);

			for (var ty = 0; ty < level.h; ty++) {
				for (var tx = 0; tx < level.w; tx++) {
					if (!explored[ty * level.w + tx]) continue;
					var k = level.get(tx, ty);
					var c = null;
					if (k === G.T_SOLID) c = '#4a4258';
					else if (k === G.T_WATER) c = '#2e4a5a';
					else if (k === G.T_SPIKE) c = '#6a3a3a';
					else if (k === G.T_GATE_B) c = '#5aa9ff';
					else if (k === G.T_GATE_R) c = '#ff5a4a';
					else if (k === G.T_GATE_K) c = '#b06aff';
					else c = 'rgba(140,130,165,0.15)';
					ctx.fillStyle = c;
					ctx.fillRect(ox + tx * scale, oy + ty * scale, scale, scale);
				}
			}

			// santuários descobertos
			level.shrines.forEach(function (s) {
				var tx = Math.floor(s.x / G.TILE), ty = Math.floor(s.y / G.TILE);
				if (explored[ty * level.w + tx]) {
					ctx.fillStyle = '#ffd97a';
					ctx.fillRect(ox + tx * scale - 1, oy + ty * scale - 1, 4, 4);
				}
			});

			// chefe
			if (boss && !boss.dead) {
				var btx = Math.floor((boss.x + boss.w / 2) / G.TILE);
				var bty = Math.floor((boss.y + boss.h / 2) / G.TILE);
				if (explored[bty * level.w + btx]) {
					ctx.fillStyle = '#ff3a4a';
					ctx.fillRect(ox + btx * scale - 1, oy + bty * scale - 1, 4, 4);
				}
			}

			// jogador
			var px = Math.floor((player.x + player.w / 2) / G.TILE);
			var py = Math.floor((player.y + player.h / 2) / G.TILE);
			ctx.fillStyle = Math.sin(performance.now() / 200) > 0 ? '#fff' : '#ffd97a';
			ctx.fillRect(ox + px * scale - 1, oy + py * scale - 1, 4, 4);
			ctx.globalAlpha = 1;
		},

		/* ---------- Telas ---------- */
		drawTitle: function (ctx, w, h, time, hasSave) {
			var cover = G.sprites.get('cover');
			if (cover) {
				drawCover(ctx, cover, w, h);
				ctx.fillStyle = 'rgba(5,3,10,0.72)';
				ctx.fillRect(0, 0, w, h);
			} else {
				var g = ctx.createLinearGradient(0, 0, 0, h);
				g.addColorStop(0, '#140e14');
				g.addColorStop(1, '#2a1a10');
				ctx.fillStyle = g;
				ctx.fillRect(0, 0, w, h);
			}

			var cy = h * 0.32;
			ctx.textAlign = 'center';
			ctx.font = 'bold ' + Math.min(110, w * 0.12) + 'px Georgia, serif';
			ctx.fillStyle = 'rgba(0,0,0,0.7)';
			ctx.fillText('GHANOR', w / 2 + 4, cy + 4);
			var grad = ctx.createLinearGradient(0, cy - 80, 0, cy + 10);
			grad.addColorStop(0, '#f0d9a0');
			grad.addColorStop(1, '#a8762e');
			ctx.fillStyle = grad;
			ctx.fillText('GHANOR', w / 2, cy);

			ctx.font = 'italic 24px Georgia, serif';
			ctx.fillStyle = '#c9b48a';
			ctx.fillText('A Lenda do Devorador', w / 2, cy + 44);

			var blink = Math.sin(time * 3) > -0.3;
			if (blink) {
				ctx.font = '20px Georgia, serif';
				ctx.fillStyle = '#e8dcc0';
				ctx.fillText(hasSave ? 'ENTER  continuar jornada' : 'ENTER  iniciar jornada', w / 2, cy + 130);
			}
			if (hasSave) {
				ctx.font = '15px Georgia, serif';
				ctx.fillStyle = 'rgba(232,220,192,0.6)';
				ctx.fillText('N  nova jornada', w / 2, cy + 158);
			}

			ctx.font = '15px Georgia, serif';
			ctx.fillStyle = 'rgba(232,220,192,0.75)';
			ctx.fillText('A/D ou ←/→ mover    ESPAÇO/W pular    J atacar    E falar', w / 2, h - 74);
			ctx.fillText('K ou SHIFT dash    M mudo    ESC pausa', w / 2, h - 48);

			// ruff na base
			var ruff = G.sprites.get('ruff');
			if (ruff) {
				ctx.imageSmoothingEnabled = false;
				var bob = Math.sin(time * 2) * 4;
				ctx.drawImage(ruff, w / 2 - 30, h - 130 + bob, 60, 78);
			}
			ctx.textAlign = 'left';
		},

		drawPause: function (ctx, w, h) {
			ctx.fillStyle = 'rgba(5,3,10,0.75)';
			ctx.fillRect(0, 0, w, h);
			ctx.textAlign = 'center';
			ctx.font = 'bold 46px Georgia, serif';
			ctx.fillStyle = '#e8dcc0';
			ctx.fillText('Pausa', w / 2, h * 0.35);
			ctx.font = '17px Georgia, serif';
			ctx.fillStyle = '#c9b48a';
			var lines = [
				'A/D ou ←/→ mover      ESPAÇO/W pular',
				'J atacar      K/SHIFT dash      E falar',
				'M ' + (G.audio.isMuted() ? 'ativar som' : 'silenciar'),
				'',
				'ESC continuar'
			];
			lines.forEach(function (l, i) {
				ctx.fillText(l, w / 2, h * 0.35 + 50 + i * 28);
			});
			ctx.textAlign = 'left';
		},

		drawDeath: function (ctx, w, h) {
			var g = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, Math.max(w, h) * 0.7);
			g.addColorStop(0, 'rgba(30,0,0,0.35)');
			g.addColorStop(1, 'rgba(10,0,0,0.9)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, w, h);
			ctx.textAlign = 'center';
			ctx.font = 'bold 44px Georgia, serif';
			ctx.fillStyle = '#c03a2a';
			ctx.fillText('Você caiu na escuridão', w / 2, h * 0.44);
			ctx.font = '18px Georgia, serif';
			ctx.fillStyle = '#d8c0b0';
			ctx.fillText('ENTER para renascer no santuário', w / 2, h * 0.44 + 44);
			ctx.textAlign = 'left';
		},

		drawVictory: function (ctx, w, h, time) {
			ctx.fillStyle = 'rgba(10,6,14,0.82)';
			ctx.fillRect(0, 0, w, h);
			ctx.textAlign = 'center';
			ctx.font = 'bold 52px Georgia, serif';
			var grad = ctx.createLinearGradient(0, h * 0.35, 0, h * 0.45);
			grad.addColorStop(0, '#ffe9ad');
			grad.addColorStop(1, '#c98a2e');
			ctx.fillStyle = grad;
			ctx.fillText('Zamir foi derrotado', w / 2, h * 0.42);
			ctx.font = 'italic 22px Georgia, serif';
			ctx.fillStyle = '#e8dcc0';
			ctx.fillText('Ghanor respira aliviada... por enquanto.', w / 2, h * 0.42 + 46);
			ctx.font = '18px Georgia, serif';
			ctx.fillStyle = 'rgba(232,220,192,' + (0.5 + Math.sin(time * 3) * 0.25) + ')';
			ctx.fillText('ENTER para continuar', w / 2, h * 0.42 + 110);
			ctx.textAlign = 'left';
		},

		drawDialogue: function (ctx, w, h) {
			var d = this.dialogue;
			if (!d) return;
			var bh = 132;
			var by = h - bh - 24;
			ctx.fillStyle = 'rgba(8,6,12,0.92)';
			ctx.fillRect(24, by, w - 48, bh);
			ctx.strokeStyle = 'rgba(201,161,90,0.7)';
			ctx.lineWidth = 2;
			ctx.strokeRect(25, by + 1, w - 50, bh - 2);

			var tx = 44;
			// retrato
			if (d.portrait) {
				var img = G.sprites.get(d.portrait);
				ctx.save();
				ctx.beginPath();
				ctx.rect(36, by + 12, 104, bh - 24);
				ctx.clip();
				if (img) {
					ctx.drawImage(img, 36, by + 12, 104, bh - 24);
				} else {
					ctx.fillStyle = 'rgba(201,161,90,0.15)';
					ctx.fillRect(36, by + 12, 104, bh - 24);
				}
				ctx.restore();
				ctx.strokeStyle = 'rgba(201,161,90,0.5)';
				ctx.strokeRect(36.5, by + 12.5, 103, bh - 25);
				tx = 156;
			} else {
				// sigilo desenhado
				ctx.strokeStyle = 'rgba(201,161,90,0.6)';
				ctx.beginPath();
				ctx.arc(88, by + bh / 2, 28, 0, Math.PI * 2);
				ctx.stroke();
				ctx.beginPath();
				ctx.arc(88, by + bh / 2, 18, 0, Math.PI * 2);
				ctx.stroke();
				tx = 136;
			}

			if (d.name) {
				ctx.font = 'bold 16px Georgia, serif';
				ctx.fillStyle = '#c9a15a';
				ctx.fillText(d.name, tx, by + 30);
			}
			ctx.font = '18px Georgia, serif';
			ctx.fillStyle = '#e8dcc0';
			var lines = wrap(ctx, d.text, w - tx - 60);
			lines.slice(0, 3).forEach(function (l, i) {
				ctx.fillText(l, tx, by + 58 + i * 24);
			});

			ctx.font = '13px Georgia, serif';
			ctx.fillStyle = 'rgba(232,220,192,0.55)';
			ctx.textAlign = 'right';
			ctx.fillText('ENTER ▸', w - 46, by + bh - 12);
			ctx.textAlign = 'left';
		}
	};
})(window.G);

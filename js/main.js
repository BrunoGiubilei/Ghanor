/* Núcleo do jogo: loop de passo fixo, estados, combate, coletáveis, save e render. */
(function (G) {
	'use strict';

	var canvas = document.getElementById('game');
	var ctx = canvas.getContext('2d');
	var W = 0, H = 0, dpr = 1;

	// Mundo desenhado em baixa resolução e ampliado por um fator inteiro
	// (nearest-neighbor); HUD e textos ficam na resolução real.
	var world = document.createElement('canvas');
	var wctx = world.getContext('2d');
	var lowW = 0, lowH = 0, pixelScale = 1;
	var STEP = 1 / 60;
	var acc = 0, lastTs = 0, time = 0;
	var state = 'title';
	var debug = /debug/.test(location.search);
	var explored = null;
	var hitStop = 0;
	var pendingVictory = false;
	var bossIntroShown = false;
	var bossVictoryDone = false;
	var lastZoneId = null;
	var gateHintCd = 0;
	var shrineHintCd = 0;
	var SAVE_KEY = 'ghanor-save-v2';

	G.game = {
		level: G.level,
		player: null,
		enemies: [],
		npcs: [],
		projectiles: [],
		boss: null
	};

	/* ---------- Utilidades ---------- */

	function resize() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = window.innerWidth;
		H = window.innerHeight;
		canvas.width = Math.round(W * dpr);
		canvas.height = Math.round(H * dpr);
		canvas.style.width = W + 'px';
		canvas.style.height = H + 'px';

		// escala inteira para o visual pixel-perfect (base ~480x270)
		pixelScale = G.clamp(Math.floor(Math.min(W / 480, H / 270)), 1, 8);
		lowW = Math.ceil(W / pixelScale);
		lowH = Math.ceil(H / pixelScale);
		world.width = lowW;
		world.height = lowH;
		G.camera.resize(lowW, lowH);
	}

	function hasSave() {
		try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
	}

	function saveGame() {
		try {
			localStorage.setItem(SAVE_KEY, JSON.stringify({
				v: 2,
				abilities: G.progress.abilities,
				maxHp: G.progress.maxHp,
				shrine: G.progress.shrine,
				bossDefeated: G.progress.bossDefeated,
				blessings: G.progress.blessings,
				explored: Array.prototype.join.call(explored, ''),
				taken: G.level.pickups.map(function (p, i) { return p.taken ? i : -1; }).filter(function (i) { return i >= 0; })
			}));
		} catch (e) { /* sem storage */ }
	}

	function loadGame() {
		try {
			var data = JSON.parse(localStorage.getItem(SAVE_KEY));
			if (!data) return false;
			G.progress.abilities = data.abilities || { doubleJump: false, dash: false, wallJump: false };
			G.progress.maxHp = data.maxHp || 5;
			G.progress.shrine = data.shrine || null;
			G.progress.bossDefeated = !!data.bossDefeated;
			G.progress.blessings = data.blessings || {};
			if (data.explored) {
				for (var i = 0; i < explored.length && i < data.explored.length; i++) {
					explored[i] = data.explored[i] === '1' ? 1 : 0;
				}
			}
			(data.taken || []).forEach(function (idx) {
				if (G.level.pickups[idx]) G.level.pickups[idx].taken = true;
			});
			return true;
		} catch (e) { return false; }
	}

	function resetProgress() {
		G.progress.abilities = { doubleJump: false, dash: false, wallJump: false };
		G.progress.maxHp = 5;
		G.progress.shrine = null;
		G.progress.bossDefeated = false;
		G.progress.blessings = {};
	}

	function shrinePos() {
		if (G.progress.shrine) {
			for (var i = 0; i < G.level.shrines.length; i++) {
				if (G.level.shrines[i].id === G.progress.shrine) {
					var s = G.level.shrines[i];
					return { x: s.x - 10, y: s.y - 32 };
				}
			}
		}
		return { x: G.level.spawn.x + 6, y: G.level.spawn.y };
	}

	function revealAround(px, py) {
		var T = G.TILE;
		var c0 = Math.floor(px / T), r0 = Math.floor(py / T);
		var R = 8;
		for (var r = r0 - R; r <= r0 + R; r++) {
			for (var c = c0 - R; c <= c0 + R; c++) {
				if (c < 0 || r < 0 || c >= G.level.w || r >= G.level.h) continue;
				var dx = c - c0, dy = r - r0;
				if (dx * dx + dy * dy <= R * R) explored[r * G.level.w + c] = 1;
			}
		}
	}

	function revealZone(z) {
		for (var r = z.oy; r < z.oy + G.ZONE_H; r++) {
			for (var c = z.ox; c < z.ox + G.ZONE_W; c++) {
				if (c < 0 || r < 0 || c >= G.level.w || r >= G.level.h) continue;
				explored[r * G.level.w + c] = 1;
			}
		}
	}

	function grantBlessing(id) {
		var saint = G.saints[id];
		var player = G.game.player;
		G.progress.blessings[id] = true;
		if (id === 'arnaldo') {
			G.progress.maxHp += 1;
			player.maxHp = G.progress.maxHp;
			player.hp = player.maxHp;
		} else if (id === 'amelia') {
			revealZone(G.level.zoneAt(player.x, player.y));
		}
		G.audio.shrine();
		G.particles.burst(player.x + player.w / 2, player.y - 10, saint.color, 30);
		G.ui.say([{ name: saint.name, text: saint.boon + ': ' + saint.desc + '.' }]);
		saveGame();
	}

	function spawnEnemies() {
		G.game.enemies = G.level.enemySpawns.map(function (s) {
			return new G.Enemy(s.type, s.x, s.y);
		});
	}

	function spawnNpcs() {
		G.game.npcs = G.level.npcSpawns.map(function (s) {
			return new G.Npc(s.id, s.x, s.y);
		});
	}

	function spawnBoss() {
		if (G.progress.bossDefeated || !G.level.bossSpawn) { G.game.boss = null; return; }
		G.game.boss = new G.Boss(G.level.bossSpawn.x, G.level.bossSpawn.y);
		bossIntroShown = false;
		bossVictoryDone = false;
	}

	/* ---------- Início de jogo ---------- */

	function startGame(load) {
		G.level.build();
		G.level.resetPickups();
		if (load && hasSave()) loadGame();
		else resetProgress();

		G.particles.clear();
		G.game.projectiles = [];
		hitStop = 0;
		pendingVictory = false;
		lastZoneId = null;

		var pos = shrinePos();
		G.game.player = new G.Player(pos.x, pos.y);
		G.game.player.maxHp = G.progress.maxHp;
		G.game.player.hp = G.progress.maxHp;

		spawnEnemies();
		spawnNpcs();
		spawnBoss();
		G.camera.follow(G.game.player, G.level, 1, true);
		state = 'playing';

		var z = G.level.zoneAt(pos.x, pos.y);
		G.ui.showZone(z.name);
		G.audio.ambient(z.ambient);

		if (!load) {
			G.ui.say([
				{ name: 'Narrador', text: 'Os sinos do Mosteiro de São Arnaldo pararam de tocar. Ruff Ghanor acorda entre poeira e velas apagadas.' },
				{ name: 'Ruff Ghanor', text: 'Zamir... sinto o cheiro do óleo negro até daqui. Melhor achar minha espada e descer até os Pântanos.' }
			]);
		}
	}

	function respawn() {
		var pos = shrinePos();
		G.game.player.respawnAt(pos.x, pos.y);
		G.game.player.maxHp = G.progress.maxHp;
		G.game.projectiles = [];
		spawnEnemies();
		spawnNpcs();
		spawnBoss();
		G.camera.follow(G.game.player, G.level, 1, true);
		state = 'playing';
		var z = G.level.zoneAt(pos.x, pos.y);
		G.ui.showZone(z.name);
		G.audio.ambient(z.ambient);
	}

	/* ---------- Update ---------- */

	function updatePlaying(dt) {
		var player = G.game.player;
		var level = G.level;

		if (hitStop > 0) { hitStop -= dt; G.particles.update(dt); return; }

		player.update(dt, level);

		// inimigos
		for (var i = G.game.enemies.length - 1; i >= 0; i--) {
			var e = G.game.enemies[i];
			e.update(dt, level, player);
			if (e.dead) {
				G.particles.burst(e.x + e.w / 2, e.y + e.h / 2, '#cfc3a8', 14);
				G.game.enemies.splice(i, 1);
				continue;
			}
			if (!player.dead && G.aabb(player, e)) player.hurt(1, e.x + e.w / 2);
		}

		// chefe
		var boss = G.game.boss;
		if (boss) {
			boss.update(dt, level, player);
			if (boss.active && !bossIntroShown && !boss.dead) {
				bossIntroShown = true;
				G.ui.say([
					{ name: 'Zamir, o Demônio-Leão', text: 'O Devorador ainda late como um cão faminto? Ghanor é poeira sob minhas patas!' },
					{ name: 'Ruff Ghanor', text: 'Então este cão vai morder, demônio.' }
				]);
			}
			if (boss.dead && !bossVictoryDone) {
				bossVictoryDone = true;
				G.progress.bossDefeated = true;
				G.audio.victory();
				G.ui.say([
					{ name: 'Zamir', text: 'Impossível... o óleo negro... vai me chamar de volta...' },
					{ name: 'Ruff Ghanor', text: 'Então eu volto também. Ghanor não quebra.' }
				]);
				pendingVictory = true;
				saveGame();
			}
		}

		// projéteis
		updateProjectiles(dt, player);

		// espada
		var ab = player.attackBox();
		if (ab) {
			G.game.enemies.forEach(function (e) {
				if (e.dead || player.attackHits.indexOf(e) >= 0) return;
				if (G.aabb(ab, e.box())) {
					player.attackHits.push(e);
					e.hit(1, player.facing);
					G.audio.hit();
					G.camera.shake(3, 0.12);
					hitStop = 0.035;
				}
			});
			if (boss && !boss.dead && player.attackHits.indexOf(boss) < 0 && G.aabb(ab, boss.box())) {
				player.attackHits.push(boss);
				boss.hit(1, player.facing);
				G.audio.hit();
				G.camera.shake(4, 0.15);
				hitStop = 0.045;
			}
		}

		// coletáveis
		var pcx = player.x + player.w / 2, pcy = player.y + player.h / 2;
		G.level.pickups.forEach(function (p) {
			if (p.taken) return;
			var dx = p.x - pcx, dy = p.y - pcy;
			if (dx * dx + dy * dy < 30 * 30) {
				p.taken = true;
				if (p.kind === 'health') {
					G.progress.maxHp += 1;
					player.maxHp = G.progress.maxHp;
					player.hp = player.maxHp;
					G.audio.health();
					G.ui.say([{ name: p.name, text: 'Uma luz cálida fecha suas feridas. Vida máxima aumentada!' }]);
				} else {
					G.progress.abilities[p.kind] = true;
					G.audio.pickup();
					G.particles.burst(p.x, p.y, '#ffd97a', 24);
					var txt = p.kind === 'doubleJump' ? 'Agora você pode tocar o pulo de novo no ar para um segundo salto.' :
						p.kind === 'dash' ? 'Pressione K ou SHIFT para avançar num ímpeto, atravessando vãos.' :
						'Encoste na parede e pressione o pulo para escalar o Abismo.';
					G.ui.say([{ name: p.name, text: txt }]);
				}
				saveGame();
			}
		});

		// santuários
		shrineHintCd -= dt;
		G.level.shrines.forEach(function (s) {
			var dx = s.x - pcx, dy = (s.y - 20) - pcy;
			if (dx * dx + dy * dy >= 34 * 34) return;
			if (G.progress.shrine !== s.id) {
				G.progress.shrine = s.id;
				player.respawn = { x: s.x - 10, y: s.y - 32 };
				player.hp = player.maxHp;
				G.audio.shrine();
				G.particles.burst(s.x, s.y - 30, '#ffd97a', 20);
				G.ui.hint('Santuário salvo — ' + s.name);
				saveGame();
			}
			var saint = s.saint && G.saints[s.saint];
			if (saint && !G.progress.blessings[s.saint]) {
				if (G.input.justPressed('interact')) {
					grantBlessing(s.saint);
				} else if (shrineHintCd <= 0) {
					shrineHintCd = 3;
					G.ui.hint('Santuário de ' + saint.name + ' — E para rezar');
				}
			}
		});

		// npcs
		var nearNpc = null;
		G.game.npcs.forEach(function (n) {
			n.update(dt, player);
			if (n.near && !nearNpc) nearNpc = n;
		});
		if (nearNpc && G.input.justPressed('interact')) nearNpc.talk();

		// dicas de portas trancadas
		gateHintCd -= dt;
		if (gateHintCd <= 0) {
			var T = G.TILE;
			var cx = Math.floor(pcx / T), cy = Math.floor(pcy / T);
			var gate = 0;
			for (var gy = cy - 1; gy <= cy + 1; gy++) {
				for (var gx = cx - 1; gx <= cx + 1; gx++) {
					var k = G.level.get(gx, gy);
					if (k >= G.T_GATE_B && k <= G.T_GATE_K && G.level.solidAt(gx, gy)) gate = k;
				}
			}
			if (gate) {
				gateHintCd = 2.5;
				G.audio.denied();
				G.ui.hint(gate === G.T_GATE_B ? 'Selo azul — requer o Salto de Santo Otto' :
					gate === G.T_GATE_R ? 'Selo vermelho — requer o Ímpeto de Ghanor' :
					'Selo negro — requer as Garras do Devorador');
			}
		}

		// zona
		var z = G.level.zoneAt(pcx, pcy);
		if (z.id !== lastZoneId) {
			lastZoneId = z.id;
			G.ui.showZone(z.name);
			G.audio.ambient(z.ambient);
		}
		revealAround(pcx, pcy);

		// câmera e partículas
		G.camera.follow(player, level, dt, false);
		G.particles.update(dt);

		// morte
		if (player.dead) {
			state = 'dead';
			G.audio.death();
			G.camera.shake(9, 0.5);
		}
	}

	function updateProjectiles(dt, player) {
		var arr = G.game.projectiles;
		for (var i = arr.length - 1; i >= 0; i--) {
			var p = arr[i];
			p.life -= dt;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			var tx = Math.floor(p.x / G.TILE), ty = Math.floor(p.y / G.TILE);
			var dead = p.life <= 0 || G.level.solidAt(tx, ty);
			var box = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
			if (!dead && G.aabb(box, player)) {
				player.hurt(1, p.x);
				dead = true;
			}
			var ab = player.attackBox();
			if (!dead && ab && G.aabb(box, ab)) {
				dead = true;
				G.audio.hit();
			}
			if (dead) {
				G.particles.burst(p.x, p.y, p.color || '#fff', 6);
				arr.splice(i, 1);
			}
		}
	}

	function update(dt) {
		time += dt;
		G.ui.update(dt);
		if (G.input.justPressed('mute')) G.audio.toggleMute();

		if (state === 'title') {
			if (G.input.justPressed('confirm') || G.input.justPressed('jump') || G.input.justPressed('attack')) {
				startGame(hasSave());
			} else if (hasSave() && G.input.justPressed('newgame')) {
				startGame(false);
			}
		} else if (state === 'playing') {
			if (G.ui.isTalking()) {
				if (G.input.justPressed('confirm') || G.input.justPressed('jump') || G.input.justPressed('attack')) {
					if (!G.ui.advance()) {
						if (pendingVictory) { pendingVictory = false; state = 'victory'; }
					}
				}
				G.camera.follow(G.game.player, G.level, dt, false);
				G.particles.update(dt);
			} else if (G.input.justPressed('pause')) {
				state = 'paused';
			} else {
				updatePlaying(dt);
			}
		} else if (state === 'paused') {
			if (G.input.justPressed('pause') || G.input.justPressed('confirm')) state = 'playing';
		} else if (state === 'dead') {
			if (G.input.justPressed('confirm') || G.input.justPressed('jump')) respawn();
		} else if (state === 'victory') {
			if (G.input.justPressed('confirm') || G.input.justPressed('jump')) {
				if (G.game.player.dead) respawn();
				else state = 'playing';
			}
		}
	}

	/* ---------- Render ---------- */

	function drawDebug() {
		ctx.strokeStyle = '#0f0';
		ctx.lineWidth = 1;
		var sc = pixelScale;
		[[G.game.player]].forEach(function (arr) {
			arr.forEach(function (e) {
				if (!e) return;
				ctx.strokeRect((e.x - G.camera.x) * sc, (e.y - G.camera.y) * sc, e.w * sc, e.h * sc);
			});
		});
		G.game.enemies.forEach(function (e) {
			ctx.strokeRect((e.x - G.camera.x) * sc, (e.y - G.camera.y) * sc, e.w * sc, e.h * sc);
		});
		if (G.game.boss) ctx.strokeRect((G.game.boss.x - G.camera.x) * sc, (G.game.boss.y - G.camera.y) * sc, G.game.boss.w * sc, G.game.boss.h * sc);
		var ab = G.game.player && G.game.player.attackBox();
		if (ab) ctx.strokeRect((ab.x - G.camera.x) * sc, (ab.y - G.camera.y) * sc, ab.w * sc, ab.h * sc);
	}

	function render() {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);

		if (state === 'title') {
			G.ui.drawTitle(ctx, W, H, time, hasSave());
			return;
		}

		wctx.setTransform(1, 0, 0, 1, 0, 0);
		wctx.clearRect(0, 0, lowW, lowH);

		G.level.drawBackground(wctx, G.camera, time);
		wctx.save();
		G.camera.apply(wctx);
		G.level.draw(wctx, G.camera, time);

		G.game.enemies.forEach(function (e) { e.draw(wctx, time); });
		G.game.npcs.forEach(function (n) { n.draw(wctx, time); });
		if (G.game.boss) G.game.boss.draw(wctx, time);

		// projéteis
		G.game.projectiles.forEach(function (p) {
			wctx.globalAlpha = 0.25;
			wctx.fillStyle = p.color || '#fff';
			wctx.beginPath();
			wctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
			wctx.fill();
			wctx.globalAlpha = 1;
			wctx.fillStyle = '#fff';
			wctx.beginPath();
			wctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
			wctx.fill();
		});

		G.game.player.draw(wctx, time);
		G.particles.draw(wctx);
		wctx.restore();

		var player = G.game.player;

		// luz ao redor do jogador + vinheta (no mundo reduzido)
		var px = player.x + player.w / 2 - G.camera.x - G.camera.ox;
		var py = player.y + player.h / 2 - G.camera.y - G.camera.oy;
		var lg = wctx.createRadialGradient(px, py, 10, px, py, 120);
		lg.addColorStop(0, 'rgba(255,220,150,0.10)');
		lg.addColorStop(1, 'rgba(0,0,0,0)');
		wctx.fillStyle = lg;
		wctx.fillRect(0, 0, lowW, lowH);
		var vg = wctx.createRadialGradient(lowW / 2, lowH / 2, Math.min(lowW, lowH) * 0.36, lowW / 2, lowH / 2, Math.max(lowW, lowH) * 0.78);
		vg.addColorStop(0, 'rgba(0,0,0,0)');
		vg.addColorStop(1, 'rgba(0,0,0,0.38)');
		wctx.fillStyle = vg;
		wctx.fillRect(0, 0, lowW, lowH);

		// ampliação inteira, sem suavização
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(world, 0, 0, lowW, lowH, 0, 0, lowW * pixelScale, lowH * pixelScale);

		G.ui.drawHUD(ctx, W, H, player, G.game.boss);
		G.ui.drawMinimap(ctx, W, H, G.level, explored, player, G.game.boss);

		if (state === 'paused') G.ui.drawPause(ctx, W, H);
		if (state === 'dead') G.ui.drawDeath(ctx, W, H);
		if (state === 'victory') G.ui.drawVictory(ctx, W, H, time);
		if (G.ui.isTalking()) G.ui.drawDialogue(ctx, W, H);
		if (debug) drawDebug();
	}

	/* ---------- Loop principal ---------- */

	function frame(ts) {
		if (!lastTs) lastTs = ts;
		var dt = Math.min(0.1, (ts - lastTs) / 1000);
		lastTs = ts;
		acc += dt;
		G.input.poll();
		var steps = 0;
		while (acc >= STEP && steps < 6) {
			update(STEP);
			G.input.endFrame();
			acc -= STEP;
			steps++;
		}
		if (steps === 6) acc = 0;
		render();
		requestAnimationFrame(frame);
	}

	function boot() {
		G.level.build();
		G.game.level = G.level;
		explored = new Uint8Array(G.level.w * G.level.h);
		G.input.init();
		resize();
		window.addEventListener('resize', resize);

		if (debug) {
			window.addEventListener('keydown', function (e) {
				if (e.code === 'F2') {
					G.progress.abilities.doubleJump = G.progress.abilities.dash = G.progress.abilities.wallJump = true;
				}
				if (e.code === 'F3' && G.game.player) {
					G.game.player.hp = G.game.player.maxHp;
				}
			});
		}

		G.sprites.load(function () {
			requestAnimationFrame(frame);
		});
	}

	boot();
})(window.G);

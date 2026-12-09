/* Entrada: teclado + gamepad, com ações abstratas e detecção de "pressionou agora". */
(function (G) {
	'use strict';

	var codeMap = {
		ArrowLeft: 'left', KeyA: 'left',
		ArrowRight: 'right', KeyD: 'right',
		ArrowUp: 'up', KeyW: 'up',
		ArrowDown: 'down', KeyS: 'down',
		Space: 'jump',
		KeyJ: 'attack', KeyX: 'attack',
		KeyE: 'interact',
		KeyK: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash',
		Escape: 'pause', KeyP: 'pause',
		Enter: 'confirm',
		KeyM: 'mute',
		KeyR: 'rest',
		KeyN: 'newgame'
	};

	var padMap = { // índice do botão -> ação
		0: 'jump', 1: 'dash', 2: 'attack', 3: 'interact', 5: 'dash',
		9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right'
	};

	G.input = {
		keyDown: {},
		padDown: {},
		pressed: {},

		init: function () {
			var self = this;
			window.addEventListener('keydown', function (e) {
				var a = codeMap[e.code];
				if (!a) return;
				e.preventDefault();
				if (e.repeat) return;
				self.keyDown[a] = true;
				self.pressed[a] = true;
				if (G.audio) G.audio.unlock();
			});
			window.addEventListener('keyup', function (e) {
				var a = codeMap[e.code];
				if (!a) return;
				e.preventDefault();
				self.keyDown[a] = false;
			});
			window.addEventListener('blur', function () {
				self.keyDown = {};
				self.padDown = {};
			});
		},

		// Chamado uma vez por frame de animação (antes dos passos fixos).
		poll: function () {
			var pads = navigator.getGamepads ? navigator.getGamepads() : [];
			var pad = null;
			for (var i = 0; i < pads.length; i++) if (pads[i]) { pad = pads[i]; break; }

			var next = {};
			if (pad) {
				for (var b in padMap) {
					if (pad.buttons[b] && pad.buttons[b].pressed) next[padMap[b]] = true;
				}
				var ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
				if (ax < -0.4) next.left = true;
				if (ax > 0.4) next.right = true;
				if (ay < -0.5) next.up = true;
				if (ay > 0.5) next.down = true;
			}
			for (var k in next) {
				if (!this.padDown[k]) this.pressed[k] = true;
			}
			this.padDown = next;
		},

		down: function (a) { return !!(this.keyDown[a] || this.padDown[a]); },
		justPressed: function (a) { return !!this.pressed[a]; },
		endFrame: function () { this.pressed = {}; }
	};
})(window.G);

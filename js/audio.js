/* Áudio procedural via WebAudio: efeitos sonoros + drone ambiente por zona. */
(function (G) {
	'use strict';

	var ctx = null;
	var master = null;
	var muted = false;
	var noiseBuffer = null;
	var drone = null;
	var droneGain = null;
	var droneOscs = [];

	function ensure() {
		if (muted) return null;
		if (!ctx) {
			var AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) return null;
			ctx = new AC();
			master = ctx.createGain();
			master.gain.value = 0.45;
			master.connect(ctx.destination);
		}
		if (ctx.state === 'suspended') ctx.resume();
		return ctx;
	}

	function tone(freq, dur, type, vol, slideTo, delay) {
		if (muted) return;
		var c = ensure();
		if (!c) return;
		var t = c.currentTime + (delay || 0);
		var o = c.createOscillator();
		var g = c.createGain();
		o.type = type || 'square';
		o.frequency.setValueAtTime(freq, t);
		if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
		g.gain.setValueAtTime(vol || 0.12, t);
		g.gain.exponentialRampToValueAtTime(0.001, t + dur);
		o.connect(g);
		g.connect(master);
		o.start(t);
		o.stop(t + dur + 0.03);
	}

	function noise(dur, vol, freq) {
		if (muted) return;
		var c = ensure();
		if (!c) return;
		if (!noiseBuffer) {
			noiseBuffer = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
			var data = noiseBuffer.getChannelData(0);
			for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
		}
		var t = c.currentTime;
		var src = c.createBufferSource();
		src.buffer = noiseBuffer;
		var filter = c.createBiquadFilter();
		filter.type = 'lowpass';
		filter.frequency.value = freq || 2000;
		var g = c.createGain();
		g.gain.setValueAtTime(vol || 0.15, t);
		g.gain.exponentialRampToValueAtTime(0.001, t + dur);
		src.connect(filter);
		filter.connect(g);
		g.connect(master);
		src.start(t);
		src.stop(t + dur);
	}

	function stopDrone() {
		droneOscs.forEach(function (o) {
			try { o.stop(); } catch (e) { /* já parado */ }
		});
		droneOscs = [];
		if (droneGain) {
			try { droneGain.disconnect(); } catch (e) { /* ok */ }
			droneGain = null;
		}
	}

	G.audio = {
		unlock: function () { ensure(); },

		jump: function () { tone(300, 0.11, 'square', 0.07, 560); },
		doubleJump: function () { tone(430, 0.12, 'triangle', 0.09, 760); },
		wallJump: function () { tone(360, 0.1, 'square', 0.08, 620); },
		dash: function () { noise(0.14, 0.1, 1400); tone(160, 0.13, 'sawtooth', 0.05, 80); },
		swing: function () { noise(0.06, 0.05, 3500); },
		hit: function () { noise(0.07, 0.14, 2800); tone(150, 0.07, 'square', 0.07, 60); },
		hurt: function () { tone(210, 0.22, 'sawtooth', 0.12, 70); },
		pickup: function () {
			tone(523, 0.1, 'triangle', 0.11);
			tone(659, 0.1, 'triangle', 0.11, null, 0.08);
			tone(784, 0.18, 'triangle', 0.11, null, 0.16);
		},
		health: function () {
			tone(392, 0.1, 'sine', 0.12);
			tone(523, 0.16, 'sine', 0.12, null, 0.09);
		},
		shrine: function () {
			tone(262, 0.3, 'sine', 0.1);
			tone(392, 0.3, 'sine', 0.1, null, 0.12);
			tone(523, 0.45, 'sine', 0.1, null, 0.24);
		},
		gate: function () { tone(180, 0.4, 'triangle', 0.1, 540); noise(0.3, 0.06, 900); },
		denied: function () { tone(140, 0.15, 'square', 0.08, 90); },
		death: function () { tone(320, 0.7, 'sawtooth', 0.14, 40); noise(0.5, 0.08, 400); },
		boss: function () {
			tone(98, 0.5, 'sawtooth', 0.12);
			tone(73, 0.6, 'sawtooth', 0.12, null, 0.2);
		},
		victory: function () {
			[392, 523, 659, 784, 1046].forEach(function (f, i) {
				tone(f, 0.35, 'triangle', 0.1, null, i * 0.16);
			});
		},

		// Drone ambiente; muda de tom conforme a zona.
		ambient: function (freq) {
			if (!ensure()) return;
			if (!droneGain) {
				droneGain = ctx.createGain();
				droneGain.gain.value = 0;
				var filter = ctx.createBiquadFilter();
				filter.type = 'lowpass';
				filter.frequency.value = 320;
				droneGain.connect(filter);
				filter.connect(master);
				[0, 0.6, -0.35].forEach(function (detune, i) {
					var o = ctx.createOscillator();
					o.type = i === 0 ? 'sine' : 'triangle';
					o.frequency.value = freq * (1 + detune * 0.01);
					o.connect(droneGain);
					o.start();
					droneOscs.push(o);
				});
				droneGain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 2);
			} else {
				droneOscs.forEach(function (o) {
					o.frequency.linearRampToValueAtTime(freq, ctx.currentTime + 1.5);
				});
			}
		},
		silence: function () {
			if (droneGain && ctx) droneGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
		},

		toggleMute: function () {
			muted = !muted;
			if (muted && ctx) {
				master.gain.value = 0;
				stopDrone();
			} else if (ctx) {
				master.gain.value = 0.45;
			}
			return muted;
		},
		isMuted: function () { return muted; }
	};
})(window.G);

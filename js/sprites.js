/* Carregamento de imagens do projeto, com fallback quando o arquivo não existe. */
(function (G) {
	'use strict';

	var defs = {
		ruff: 'imagens/ruff_pequeno_sem_fundo.gif',
		cover: 'imagens/jamboeditora-a-lenda-de-ghanor-digital.jpg',
		herege: 'imagens/Herege.png',
		karydia: 'imagens/Karydia.png',
		tremor: 'imagens/Tremor.png',
		wyrd: 'imagens/Wyrd.png',
		ulfrestann: 'imagens/Ulfrestann.png',
		el: 'imagens/El.png',
		thor: 'imagens/tiny_thor.png'
	};

	var images = {};

	G.sprites = {
		load: function (done) {
			var names = Object.keys(defs);
			var left = names.length;
			if (!left) { done(); return; }
			names.forEach(function (n) {
				var img = new Image();
				img.onload = img.onerror = function () {
					if (--left === 0) done();
				};
				img.src = defs[n];
				images[n] = img;
			});
		},

		get: function (n) {
			var img = images[n];
			return img && img.complete && img.naturalWidth > 0 ? img : null;
		}
	};
})(window.G);

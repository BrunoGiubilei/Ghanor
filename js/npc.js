/* NPCs: figuras espalhadas pelas zonas, com diálogos ao interagir (tecla E). */
(function (G) {
	'use strict';

	var DEFS = {
		ulma: {
			name: 'Ulma',
			color: '#8a5ab0',
			lines: [
				{ name: 'Ulma', text: 'O óleo negro não é maldição nem bênção, garoto. É uma pergunta que a terra faz.' },
				{ name: 'Ulma', text: 'Os santos não respondem a quem reza com pressa. Acenda uma vela. Depois outra.' },
				{ name: 'Ulma', text: 'Se descer aos Pântanos, desconfie da água que não reflete o seu rosto.' }
			]
		},
		helene: {
			name: 'Madre Helène',
			color: '#5a7ab0',
			lines: [
				{ name: 'Madre Helène', text: 'Santa Helène deu a vida para que outros vivessem. Este mosteiro guarda a memória dela.' },
				{ name: 'Madre Helène', text: 'Santa Crysnia ouve os que se calam. Os monges calados sabem disso melhor que ninguém.' },
				{ name: 'Madre Helène', text: 'Reze no santuário. O santo certo talvez ouça. Ou talvez responda.' }
			]
		},
		ponte: {
			name: 'Velho da Ponte',
			color: '#6a8a5a',
			lines: [
				{ name: 'Velho da Ponte', text: 'Quer atravessar? Antes responda: o que é que quanto mais escuro, mais brilha?' },
				{ name: 'Velho da Ponte', text: 'Pensa... O óleo negro, ora. Tudo o que ele toca muda de cor por dentro.' },
				{ name: 'Velho da Ponte', text: 'Pois passe. Mas o pântano cobra pedágio de qualquer jeito.' }
			]
		},
		zamir: {
			name: 'Cabeça de Zamir',
			color: '#c04a3a',
			lines: [
				{ name: 'Cabeça de Zamir', text: 'Ainda respira, devorador? Meu corpo pode apodrecer aqui... mas o óleo lembra.' },
				{ name: 'Cabeça de Zamir', text: 'Cada santo que você desperta é uma ferida que você abre em mim.' },
				{ name: 'Cabeça de Zamir', text: 'Vá. Enfrente o que sobrou de mim. E dobre a espada antes que ela dobre você.' }
			]
		},
		morte: {
			name: 'A Morte',
			color: '#c8c8d8',
			lines: [
				{ name: 'A Morte', text: 'Você ainda não é meu, garoto-cabra. Mas caminha depressa.' },
				{ name: 'A Morte', text: 'Os espectros dos que caem servem a quem ainda luta. Lembre disso quando morrer.' },
				{ name: 'A Morte', text: 'Não tema o Abismo. Tema o que dorme debaixo dele.' }
			]
		}
	};

	function Npc(id, x, y) {
		var d = DEFS[id] || DEFS.ulma;
		this.id = id;
		this.def = d;
		this.name = d.name;
		this.w = 20;
		this.h = 30;
		this.x = x - this.w / 2;
		this.y = y - this.h;
		this.t = Math.random() * 10;
		this.near = false;
	}

	Npc.prototype = {
		update: function (dt, player) {
			this.t += dt;
			var dx = (player.x + player.w / 2) - (this.x + this.w / 2);
			var dy = (player.y + player.h / 2) - (this.y + this.h / 2);
			this.near = !player.dead && dx * dx + dy * dy < 56 * 56;
		},

		talk: function () {
			G.ui.say(this.def.lines.slice());
		},

		draw: function (ctx, time) {
			var bob = Math.sin(time * 2 + this.t) * 2;
			var cx = this.x + this.w / 2;
			var feet = this.y + this.h;
			ctx.save();
			ctx.translate(cx, feet + bob);

			// sombra
			ctx.fillStyle = 'rgba(0,0,0,0.3)';
			ctx.beginPath();
			ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
			ctx.fill();

			// manto
			ctx.fillStyle = this.def.color;
			ctx.beginPath();
			ctx.moveTo(-10, 0);
			ctx.lineTo(-6, -22);
			ctx.lineTo(6, -22);
			ctx.lineTo(10, 0);
			ctx.closePath();
			ctx.fill();

			// capuz e olhos
			ctx.fillStyle = '#2a2026';
			ctx.beginPath();
			ctx.arc(0, -26, 7, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = '#e8dcc0';
			ctx.fillRect(-3, -27, 2, 2);
			ctx.fillRect(1, -27, 2, 2);

			// sigilo flutuante
			ctx.globalAlpha = 0.5 + Math.sin(time * 3 + this.t) * 0.2;
			ctx.strokeStyle = this.def.color;
			ctx.beginPath();
			ctx.arc(0, -40, 4, 0, Math.PI * 2);
			ctx.stroke();
			ctx.globalAlpha = 1;

			// aviso de interação
			if (this.near) {
				ctx.fillStyle = 'rgba(8,6,12,0.85)';
				ctx.fillRect(-11, -60, 22, 16);
				ctx.strokeStyle = 'rgba(201,161,90,0.8)';
				ctx.lineWidth = 1;
				ctx.strokeRect(-10.5, -59.5, 21, 15);
				ctx.fillStyle = '#e8dcc0';
				ctx.font = 'bold 11px monospace';
				ctx.textAlign = 'center';
				ctx.fillText('E', 0, -48);
				ctx.textAlign = 'left';
			}

			ctx.restore();
		}
	};

	G.Npc = Npc;
	G.NPC_DEFS = DEFS;
})(window.G);

const app = {    
    mainCanvas: document.createElement('canvas'),
    mainCanvasContext: undefined,
    refreshTime: 16.67,
    gameClock: undefined,
    personHPosition: 0,
    personWPosition: 0,
    pressedKeys: {},
    jumping: false,
    constant: 5,
    runing: false,
    timeInit: undefined,
    init() {
        app.mainCanvasContext = app.mainCanvas.getContext('2d');
        app.makeBackground();

        app.gameClock = setInterval(() => {
            app.makeBackground();
            app.makeFloor();
            app.makePerson();
        }, app.refreshTime);
    },
    makeBackground() {
        app.mainCanvas.width = window.innerWidth;
        app.mainCanvas.height = window.innerHeight;
        app.mainCanvasContext.fillStyle = 'gray';
        app.mainCanvasContext.fillRect(0, 0, app.mainCanvas.width, app.mainCanvas.height);
    },
    makePerson() {
        app.mainCanvasContext.fillStyle = 'black';
        app.mainCanvasContext.fillRect((app.personWPosition + 10), (app.mainCanvas.height - (app.personHPosition + 50)), 10, 10);
        app.mainCanvasContext.fillStyle = 'black';
        app.mainCanvasContext.fillRect((app.personWPosition + 20), (app.mainCanvas.height - (app.personHPosition + 50)), 10, 10);
        app.mainCanvasContext.fillStyle = 'black';
        app.mainCanvasContext.fillRect((app.personWPosition + 30), (app.mainCanvas.height - (app.personHPosition + 50)), 10, 10);
        app.mainCanvasContext.fillStyle = 'white';
        app.mainCanvasContext.fillRect((app.personWPosition + 20), (app.mainCanvas.height - (app.personHPosition + 60)), 10, 10);
        app.mainCanvasContext.fillStyle = 'black';
        app.mainCanvasContext.fillRect((app.personWPosition + 20), (app.mainCanvas.height - (app.personHPosition + 40)), 10, 10);
        app.mainCanvasContext.fillStyle = 'black';
        app.mainCanvasContext.fillRect((app.personWPosition + 20), (app.mainCanvas.height - (app.personHPosition + 30)), 10, 10);
        app.mainCanvasContext.fillStyle = 'brown';
        app.mainCanvasContext.fillRect((app.personWPosition + 10), (app.mainCanvas.height - (app.personHPosition + 20)), 10, 10);
        app.mainCanvasContext.fillStyle = 'brown';
        app.mainCanvasContext.fillRect((app.personWPosition + 30), (app.mainCanvas.height - (app.personHPosition + 20)), 10, 10);
    },
    makeFloor() {
        app.mainCanvasContext.fillStyle = 'rgb(127, 185, 93)';
        app.mainCanvasContext.fillRect(0, (app.mainCanvas.height - 10), app.mainCanvas.width, 10);
    },
    jump() {
        if (!app.jumping) {
            app.jumping = true;
            
            app.personHPosition = app.personHPosition + (app.constant * 2);

            setTimeout(() => {
                app.personHPosition = app.personHPosition + (app.constant * 2);
            }, 100);

                setTimeout(() => {
                    app.personHPosition = app.personHPosition + (app.constant * 2);
                }, 200);

                    setTimeout(() => {
                        app.personHPosition = app.personHPosition - (app.constant * 2);
                    }, 270);

                setTimeout(() => {
                    app.personHPosition = app.personHPosition - (app.constant * 2);
                }, 350);
                
            setTimeout(() => {
                app.personHPosition = app.personHPosition - (app.constant * 2);
            }, 380);

            setTimeout(() => {
                app.jumping = false;
            }, 1000);
        }
    },
    goLeft() {
        app.personWPosition = app.personWPosition - app.constant;

        if (!app.runing) {
            app.runing = true;
            app.timeInit = new Date().getTime();

        } else if ((app.timeInit + 200) <= new Date().getTime()) {            
            app.runing = false;  
            
            setTimeout(() => {
                app.personWPosition = app.personWPosition - app.constant;
            }, 100);

                setTimeout(() => {
                    app.personWPosition = app.personWPosition - app.constant;
                }, 200);

                    setTimeout(() => {
                        app.personWPosition = app.personWPosition - app.constant;
                    }, 270); 
        } else {
            app.personWPosition = app.personWPosition - app.constant;
        }
    },
    goRight() {
        app.personWPosition = app.personWPosition + app.constant;

        if (!app.runing) {
            app.runing = true;
            app.timeInit = new Date().getTime();

        } else if ((app.timeInit + 200) <= new Date().getTime()) {            
            app.runing = false;

            setTimeout(() => {
                app.personWPosition = app.personWPosition + app.constant;
            }, 100);

                setTimeout(() => {
                    app.personWPosition = app.personWPosition + app.constant;
                }, 200);

                    setTimeout(() => {
                        app.personWPosition = app.personWPosition + app.constant;
                    }, 270);         
        } else {
            app.personWPosition = app.personWPosition + app.constant;
        }
    }
};

app.init();
document.body.appendChild(app.mainCanvas);

window.onresize = () => {
    app.makeBackground();
};

document.onkeyup = onkeyup;
document.onkeydown = onkeydown;
document.oninput = oninput;

oninput = onkeydown = onkeyup = function(e) {
    e = e || event;
    app.pressedKeys[e.keyCode] = e.type == 'keydown';
    
    if (app.pressedKeys[87]) {
        app.jump();
    }

    if (app.pressedKeys[65] && (app.personWPosition > - app.constant)) {
        app.goLeft();
    }

    if (app.pressedKeys[68] && (app.personWPosition < (app.mainCanvas.width - (app.constant * 4)))) {
        app.goRight();
    }
 
    if (app.pressedKeys[87] && app.pressedKeys[65] && (app.personWPosition > - app.constant)) {
        app.jump();
        app.goLeft();
    }

    if (app.pressedKeys[87] && app.pressedKeys[68] && (app.personWPosition < (app.mainCanvas.width - (app.constant * 4)))) {
        app.jump();
        app.goRight();
    }
}
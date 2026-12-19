(function () {
  // Field in game units. The player is on the left (or the bottom when the screen is tall).
  var FW = 800, FH = 500;
  var PW = 14, PH = 96, BALL = 14, EDGE = 26, WIN = 7;
  var START_SPEED = 430, MAX_SPEED = 980, CPU_SPEED = 360;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var view, inv, scale, dpr, sw, sh;

  var player = { y: FH / 2, target: FH / 2 };
  var cpu = { y: FH / 2 };
  var ball = { x: FW / 2, y: FH / 2, vx: 0, vy: 0, speed: START_SPEED };
  var score = { you: 0, cpu: 0 };
  var state = 'serve';      // serve | play | over
  var timer = 0.9;           // countdown before a serve
  var serveDir = Math.random() < 0.5 ? -1 : 1;
  var keyDir = 0, keys = {};
  var flash = 0;

  // ---------- layout ----------
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    sw = window.innerWidth; sh = window.innerHeight;
    canvas.width = Math.round(sw * dpr);
    canvas.height = Math.round(sh * dpr);
    var tall = sh > sw * 1.05;
    var pad = 10;
    scale = tall ? Math.min((sh - pad * 2) / FW, (sw - pad * 2) / FH)
                 : Math.min((sw - pad * 2) / FW, (sh - pad * 2) / FH);
    view = new DOMMatrix().translate(sw / 2, sh / 2);
    if (tall) view = view.rotate(-90);   // player ends up at the bottom
    view = view.scale(scale).translate(-FW / 2, -FH / 2);
    inv = view.inverse();
  }
  window.addEventListener('resize', layout);
  layout();

  function toField(cx, cy) { return inv.transformPoint(new DOMPoint(cx, cy)); }
  function toScreen(x, y) { return view.transformPoint(new DOMPoint(x, y)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---------- sound ----------
  var audio;
  function beep(freq, len) {
    if (!audio) return;
    var o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + len);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + len);
  }
  function unlockAudio() {
    if (!audio) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audio = new AC();
    }
    if (audio && audio.state === 'suspended') audio.resume();
  }

  // ---------- input ----------
  function onPointer(e) {
    var p = toField(e.clientX, e.clientY);
    player.target = p.y;
  }
  canvas.addEventListener('pointerdown', function (e) {
    unlockAudio();
    if (state === 'over' && timer <= 0) { restart(); return; }
    onPointer(e);
  });
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    unlockAudio();
    keys[e.key] = true;
    if ((e.key === ' ' || e.key === 'Enter') && state === 'over' && timer <= 0) restart();
  });
  window.addEventListener('keyup', function (e) { keys[e.key] = false; });

  function readKeys() {
    var up = keys.ArrowUp || keys.w || keys.W || keys.ArrowLeft || keys.a || keys.A;
    var down = keys.ArrowDown || keys.s || keys.S || keys.ArrowRight || keys.d || keys.D;
    keyDir = (down ? 1 : 0) - (up ? 1 : 0);
  }

  // ---------- game ----------
  function serve() {
    var angle = (Math.random() * 2 - 1) * (Math.PI / 6);
    ball.x = FW / 2; ball.y = FH / 2;
    ball.speed = START_SPEED;
    ball.vx = Math.cos(angle) * ball.speed * serveDir;
    ball.vy = Math.sin(angle) * ball.speed;
    state = 'play';
  }

  function restart() {
    score.you = 0; score.cpu = 0;
    player.y = player.target = FH / 2;
    cpu.y = FH / 2;
    ball.x = FW / 2; ball.y = FH / 2;
    serveDir = Math.random() < 0.5 ? -1 : 1;
    state = 'serve'; timer = 0.7;
  }

  function point(winner) {
    score[winner]++;
    beep(winner === 'you' ? 660 : 180, 0.25);
    flash = 0.25;
    serveDir = winner === 'you' ? 1 : -1;   // serve toward whoever lost the point
    ball.vx = ball.vy = 0;
    ball.x = FW / 2; ball.y = FH / 2;
    if (score[winner] >= WIN) { state = 'over'; timer = 0.6; }
    else { state = 'serve'; timer = 0.9; }
  }

  function bounceOff(paddleY, dir) {
    var rel = clamp((ball.y - paddleY) / (PH / 2), -1, 1);
    var angle = rel * (Math.PI * 0.3);
    ball.speed = Math.min(ball.speed * 1.06, MAX_SPEED);
    ball.vx = Math.cos(angle) * ball.speed * dir;
    ball.vy = Math.sin(angle) * ball.speed;
    beep(dir > 0 ? 520 : 440, 0.05);
  }

  function step(dt) {
    // player
    readKeys();
    if (keyDir) player.target += keyDir * 620 * dt;
    player.target = clamp(player.target, PH / 2, FH - PH / 2);
    var dy = player.target - player.y;
    var maxMove = 1600 * dt;
    player.y += clamp(dy, -maxMove, maxMove);

    // cpu: follows the ball when it's coming, drifts home otherwise
    var aim = (ball.vx > 0 && ball.x > FW * 0.3) ? ball.y : FH / 2;
    var cdy = aim - cpu.y;
    var cpuMove = (CPU_SPEED + (score.you - score.cpu) * 12) * dt;
    if (Math.abs(cdy) > 6) cpu.y += clamp(cdy, -cpuMove, cpuMove);
    cpu.y = clamp(cpu.y, PH / 2, FH - PH / 2);

    if (state !== 'play') return;

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // walls
    if (ball.y < BALL / 2) { ball.y = BALL / 2; ball.vy = Math.abs(ball.vy); beep(300, 0.04); }
    if (ball.y > FH - BALL / 2) { ball.y = FH - BALL / 2; ball.vy = -Math.abs(ball.vy); beep(300, 0.04); }

    // player paddle
    var pFace = EDGE + PW;
    if (ball.vx < 0 && ball.x - BALL / 2 <= pFace && ball.x + BALL / 2 >= EDGE &&
        Math.abs(ball.y - player.y) <= PH / 2 + BALL / 2) {
      ball.x = pFace + BALL / 2;
      bounceOff(player.y, 1);
    }
    // cpu paddle
    var cFace = FW - EDGE - PW;
    if (ball.vx > 0 && ball.x + BALL / 2 >= cFace && ball.x - BALL / 2 <= FW - EDGE &&
        Math.abs(ball.y - cpu.y) <= PH / 2 + BALL / 2) {
      ball.x = cFace - BALL / 2;
      bounceOff(cpu.y, -1);
    }

    if (ball.x < -BALL) point('cpu');
    else if (ball.x > FW + BALL) point('you');
  }

  function update(dt) {
    if (flash > 0) flash -= dt;
    if (state === 'serve') { timer -= dt; if (timer <= 0) serve(); }
    if (state === 'over') timer -= dt;
    // small sub-steps so a fast ball can't skip through a paddle
    var n = Math.ceil(dt / (1 / 240));
    for (var i = 0; i < n; i++) step(dt / n);
  }

  // ---------- drawing ----------
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // field space
    ctx.setTransform(new DOMMatrix().scale(dpr).multiply(view));
    ctx.fillStyle = flash > 0 ? '#151a24' : '#10131a';
    ctx.fillRect(0, 0, FW, FH);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (var y = 8; y < FH; y += 28) ctx.fillRect(FW / 2 - 2, y, 4, 14);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(EDGE, player.y - PH / 2, PW, PH);
    ctx.fillRect(FW - EDGE - PW, cpu.y - PH / 2, PW, PH);

    var showBall = state === 'play' || (state === 'serve' && (timer > 0.6 || Math.floor(timer * 8) % 2 === 0));
    if (showBall) ctx.fillRect(ball.x - BALL / 2, ball.y - BALL / 2, BALL, BALL);

    // screen space text (stays upright in either orientation)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    ctx.font = '700 ' + Math.round(130 * scale) + 'px ' + mono;
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    var a = toScreen(FW * 0.25, FH / 2), b = toScreen(FW * 0.75, FH / 2);
    ctx.fillText(score.you, a.x, a.y);
    ctx.fillText(score.cpu, b.x, b.y);

    if (state === 'over') {
      var c = toScreen(FW / 2, FH / 2);
      ctx.fillStyle = 'rgba(11,13,18,0.72)';
      ctx.fillRect(0, 0, sw, sh);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 ' + Math.round(Math.max(28, 52 * scale)) + 'px ' + mono;
      ctx.fillText(score.you > score.cpu ? 'YOU WIN' : 'CPU WINS', c.x, c.y - 18);
      if (timer <= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '500 ' + Math.round(Math.max(15, 22 * scale)) + 'px ' + mono;
        var coarse = matchMedia('(pointer: coarse)').matches;
        ctx.fillText(coarse ? 'Tap to replay' : 'Click to replay', c.x, c.y + 32);
      }
    }
  }

  // ---------- loop ----------
  var last = 0, running = true;
  function frame(t) {
    if (!running) return;
    var dt = last ? Math.min((t - last) / 1000, 1 / 30) : 0;
    last = t;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();

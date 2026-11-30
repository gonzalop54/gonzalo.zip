(() => {
  const link = document.querySelector('#snake-link');
  const dialog = document.querySelector('#snake');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const score = dialog.querySelector('#snake-score');
  const status = dialog.querySelector('#snake-status');
  const play = dialog.querySelector('#snake-play');
  const speed = dialog.querySelector('#snake-speed');
  const touch = matchMedia('(any-pointer: coarse)');
  const instructions = () => touch.matches ? 'Usá los botones para moverte.' : 'Flechas o WASD. Mantené una tecla para acelerar.';
  const size = 18;
  const cell = canvas.width / size;
  const moves = new Map([
    ['ArrowUp', -size], ['w', -size],
    ['ArrowDown', size], ['s', size],
    ['ArrowLeft', -1], ['a', -1],
    ['ArrowRight', 1], ['d', 1],
  ]);
  const boostMultiplier = 100 / 230;
  const boostAfter = 100;
  const maxTurnTravelTime = 45;
  let heldKey, heldSince;
  let path, head, direction, pendingTurn, food, frame, lastTime;
  let length, running = false;

  const delta = value => value - Math.round(value / size) * size;

  function pointAt(distance) {
    distance = Math.max(distance, path[0].distance);
    const index = path.findIndex(point => point.distance > distance);
    const end = index < 0 ? head : path[index];
    const start = index < 0 ? path.at(-1) : path[Math.max(0, index - 1)];
    const span = end.distance - start.distance;
    const fraction = span ? (distance - start.distance) / span : 0;
    return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction };
  }

  function bodyPoints(tailDistance) {
    return [pointAt(tailDistance), ...path.filter(point => point.distance > tailDistance), head];
  }

  function touches(point, points, radius) {
    return points.slice(1).some((end, i) => {
      const start = points[i];
      const centerX = (start.x + end.x) / 2;
      const centerY = (start.y + end.y) / 2;
      const x = delta(point.x - centerX);
      const y = delta(point.y - centerY);
      const halfX = Math.abs(end.x - start.x) / 2;
      const halfY = Math.abs(end.y - start.y) / 2;
      return Math.hypot(Math.max(0, Math.abs(x) - halfX), Math.max(0, Math.abs(y) - halfY)) < radius;
    });
  }

  function draw() {
    ctx.fillStyle = '#27272d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#080809';
    for (let i = 0; i < size * size; i++) {
      ctx.fillRect(i % size * cell, Math.floor(i / size) * cell, cell - 1, cell - 1);
    }

    const points = bodyPoints(Math.max(0, head.distance - length));
    const width = cell - 4;
    ctx.strokeStyle = '#94949c';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const minX = Math.min(...points.map(point => point.x)) - .5;
    const maxX = Math.max(...points.map(point => point.x)) + .5;
    const minY = Math.min(...points.map(point => point.y)) - .5;
    const maxY = Math.max(...points.map(point => point.y)) + .5;
    for (let offsetX = Math.floor(minX / size) * size; offsetX <= maxX; offsetX += size) {
      for (let offsetY = Math.floor(minY / size) * size; offsetY <= maxY; offsetY += size) {
        ctx.beginPath();
        points.forEach(({ x, y }, i) => {
          const px = (x - offsetX + .5) * cell;
          const py = (y - offsetY + .5) * cell;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.fillStyle = '#e8e8ea';
        ctx.beginPath();
        ctx.arc((head.x - offsetX + .5) * cell, (head.y - offsetY + .5) * cell, width / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (food) {
      ctx.fillStyle = '#e0382d';
      ctx.fillRect(food.x * cell + 2, food.y * cell + 2, width, width);
    }
  }

  function placeFood() {
    const points = bodyPoints(Math.max(0, head.distance - length));
    const empty = Array.from({ length: size * size }, (_, i) => ({ x: i % size, y: Math.floor(i / size) }))
      .filter(point => !touches(point, points, .85));
    food = empty[Math.floor(Math.random() * empty.length)];
  }

  function reset() {
    path = [{ x: 5, y: 9, distance: 0 }];
    head = { x: 7, y: 9, distance: 2 };
    length = 2;
    direction = 1;
    pendingTurn = undefined;
    score.value = 0;
    placeFood();
    draw();
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
    pendingTurn = undefined;
    heldKey = undefined;
  }

  function finish(message) {
    stop();
    speed.disabled = false;
    status.textContent = message + ' · puntos ' + score.value;
    play.textContent = 'volver a jugar';
  }

  function applyTurn() {
    if (pendingTurn === undefined) return;
    if (path.at(-1).distance === head.distance) path.pop();
    path.push(head);
    direction = pendingTurn;
    pendingTurn = undefined;
  }

  function advance(now) {
    const elapsed = Math.max(0, Math.min(now - lastTime, 50));
    if (!elapsed) return;
    const boostedTime = heldKey ? Math.max(0, Math.min(elapsed, now - heldSince - boostAfter)) : 0;
    const baseDelay = Number(speed.value);
    let remaining = (elapsed - boostedTime + boostedTime / boostMultiplier) / baseDelay;
    lastTime = now;

    while (remaining > 0 && running) {
      const along = Math.abs(direction) === 1 ? head.x : head.y;
      const forward = Math.sign(direction);
      const atCenter = Math.abs(along - Math.round(along)) < 1e-8;
      if (atCenter) applyTurn();

      const nextCenter = forward > 0 ? Math.ceil(along) : Math.floor(along);
      const distanceToTurn = pendingTurn === undefined ? Infinity : Math.abs(nextCenter - along);
      const multiplier = pendingTurn === undefined ? 1 : baseDelay / maxTurnTravelTime;
      const step = Math.min(remaining * multiplier, .1, distanceToTurn);
      remaining -= step / multiplier;
      const horizontal = Math.abs(direction) === 1;
      const reachedTurn = step === distanceToTurn;
      head = {
        x: horizontal ? (reachedTurn ? nextCenter : head.x + direction * step) : head.x,
        y: horizontal ? head.y : (reachedTurn ? nextCenter : head.y + direction / size * step),
        distance: head.distance + step,
      };
      if (reachedTurn) applyTurn();
      const tail = Math.max(0, head.distance - length);
      while (path.length > 1 && path[1].distance <= tail - 1) path.shift();

      // Exclude the neck so successive tight turns can form a staircase.
      const neck = head.distance - 1.55;
      if (neck > tail) {
        const body = [pointAt(tail), ...path.filter(point => point.distance > tail && point.distance < neck), pointAt(neck)];
        if (touches(head, body, .6)) {
          finish('fin de la partida');
          break;
        }
      }
      if (food && Math.hypot(delta(head.x - food.x), delta(head.y - food.y)) < .72) {
        score.value = Number(score.value) + 1;
        length += 1;
        placeFood();
        if (!food) finish('¡ganaste!');
      }
    }
  }

  function animate(now) {
    advance(now);
    draw();
    if (running) frame = requestAnimationFrame(animate);
  }

  function turn(move, now) {
    if (!running) return false;
    advance(now);
    if (!running || move === -direction) return false;
    pendingTurn = move === direction ? undefined : move;
    if (Math.abs(head.x - Math.round(head.x)) < 1e-8 && Math.abs(head.y - Math.round(head.y)) < 1e-8) {
      head = { ...head, x: Math.round(head.x), y: Math.round(head.y) };
      applyTurn();
    }
    return true;
  }

  function releaseKey(now) {
    if (running) advance(now);
    heldKey = undefined;
  }

  link.addEventListener('click', event => {
    event.preventDefault();
    reset();
    status.textContent = instructions();
    play.textContent = 'jugar';
    speed.disabled = false;
    dialog.showModal();
  });
  play.addEventListener('click', () => {
    if (running) {
      stop();
      status.textContent = 'pausa';
      play.textContent = 'continuar';
      return;
    }
    if (play.textContent !== 'continuar') reset();
    status.textContent = instructions();
    play.textContent = 'pausar';
    speed.disabled = true;
    running = true;
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  });
  dialog.addEventListener('keydown', event => {
    const move = moves.get(event.key.toLowerCase()) ?? moves.get(event.key);
    if (move === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const now = performance.now();
    if (event.repeat || !turn(move, now)) return;
    heldKey = event.code || event.key.toLowerCase();
    heldSince = now;
  });
  window.addEventListener('keyup', event => {
    if (heldKey === (event.code || event.key.toLowerCase())) releaseKey(performance.now());
  });
  window.addEventListener('blur', () => releaseKey(performance.now()));
  dialog.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('click', () => turn(moves.get(button.dataset.direction), performance.now()));
  });
  dialog.addEventListener('close', stop);
})();

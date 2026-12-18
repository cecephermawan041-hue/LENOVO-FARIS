
(() => {
  "use strict";

  // =====================================
  // LENOVO-FARIS ALPHA 1.8
  // 3D FOOTBALL GAMEPLAY
  // =====================================

  const host = document.getElementById("game");
  const status = document.getElementById("status");
  const score = document.getElementById("score");

  if (!host || !window.THREE) {
    if (status) status.textContent = "GAME / THREE.JS TIDAK DITEMUKAN";
    return;
  }

  // SCENE
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 45, 100);

  const camera = new THREE.PerspectiveCamera(
    55, innerWidth / innerHeight, 0.1, 200
  );
  camera.position.set(0, 14, 22);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x34552a, 2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(-10, 25, 12);
  sunlight.castShadow = true;
  scene.add(sunlight);

  // LAPANGAN
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 30),
    new THREE.MeshStandardMaterial({ color: 0x238447 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });

  function drawLine(points) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map(p => new THREE.Vector3(p[0], 0.04, p[1]))
    );
    scene.add(new THREE.Line(geometry, lineMaterial));
  }

  drawLine([[-9,-15],[9,-15],[9,15],[-9,15],[-9,-15]]);
  drawLine([[-9,0],[9,0]]);
  drawLine([[-9,-10],[-5,-10],[-5,-5],[5,-5],[5,-10],[9,-10]]);
  drawLine([[-9,10],[-5,10],[-5,5],[5,5],[5,10],[9,10]]);

  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(2.45, 2.52, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    })
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.05;
  scene.add(centerCircle);

  // STADION
  const standMaterial = new THREE.MeshStandardMaterial({
    color: 0x263746
  });

  function makeStand(x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      standMaterial
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  makeStand(0, 3, -18, 32, 6, 3);
  makeStand(0, 3, 18, 32, 6, 3);
  makeStand(-12, 3, 0, 3, 6, 34);
  makeStand(12, 3, 0, 3, 6, 34);

  // PEMAIN
  const players = [];
  const blueTeam = [];
  const redTeam = [];

  function makePlayer(x, z, color, team) {
    const group = new THREE.Group();

    const shirt = new THREE.MeshStandardMaterial({ color });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8a078 });
    const shorts = new THREE.MeshStandardMaterial({
      color: team === "blue" ? 0x102b68 : 0x711515
    });

    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35, 0.55, 4, 8),
      shirt
    );
    body.position.y = 1.05;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 16, 12),
      skin
    );
    head.position.y = 1.72;
    group.add(head);

    const legs = [];

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.12, 0.65, 8),
        shorts
      );
      leg.position.set(side * 0.14, 0.43, 0);
      group.add(leg);
      legs.push(leg);
    }

    group.position.set(x, 0, z);

    group.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    scene.add(group);

    const data = {
      group,
      legs,
      team,
      home: new THREE.Vector3(x, 0, z),
      entranceStart: new THREE.Vector3(x, 0, z)
    };

    players.push(data);
    return data;
  }

  // FORMASI 11 VS 11
  const blueFormation = [
    [0, 6], [-5, 9], [5, 9],
    [-7, 4], [-3, 3], [3, 3], [7, 4],
    [-5, -1], [0, -2], [5, -1], [0, -5]
  ];

  const redFormation = [
    [0, -6], [-5, -9], [5, -9],
    [-7, -4], [-3, -3], [3, -3], [7, -4],
    [-5, 1], [0, 2], [5, 1], [0, 5]
  ];

  blueFormation.forEach((p, i) => {
    blueTeam.push(makePlayer((i - 5) * 0.35, 19, 0x1677ff, "blue"));
  });

  redFormation.forEach((p, i) => {
    redTeam.push(makePlayer((i - 5) * 0.35, -19, 0xe53935, "red"));
  });

  let player = blueTeam[0];

  // BOLA
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  ball.position.set(0, 0.3, 0);
  ball.castShadow = true;
  scene.add(ball);

  const ballVelocity = new THREE.Vector3();

  // STATUS
  let input = { x: 0, z: 0 };
  let sprinting = false;
  let matchupActive = false;
  let goals = [0, 0];

  let phase = "waiting";
  let phaseTime = 0;
  let last = 0;
  let controlTimer = 0;

  if (status) status.textContent = "PERSIAPAN PERTANDINGAN";
  if (score) score.textContent = "0 - 0";

  // JOYSTICK
  const stick = document.getElementById("stick");
  const knob = document.getElementById("stickKnob");
  let stickActive = false;

  function updateKnob() {
    if (!knob) return;
    knob.style.transform =
      `translate(${input.x * 30}px, ${input.z * 30}px)`;
  }

  function moveStick(e) {
    if (!stick) return;

    const r = stick.getBoundingClientRect();

    input.x = THREE.MathUtils.clamp(
      (e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1
    );

    input.z = THREE.MathUtils.clamp(
      (e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1
    );

    updateKnob();
  }

  if (stick) {
    stick.style.touchAction = "none";

    stick.addEventListener("pointerdown", e => {
      e.preventDefault();
      stickActive = true;
      stick.setPointerCapture(e.pointerId);
      moveStick(e);
    });

    stick.addEventListener("pointermove", e => {
      if (stickActive) moveStick(e);
    });

    function releaseStick() {
      stickActive = false;
      input = { x: 0, z: 0 };
      updateKnob();
    }

    stick.addEventListener("pointerup", releaseStick);
    stick.addEventListener("pointercancel", releaseStick);
  }

  // SPRINT
  const sprintButton = document.getElementById("sprint");

  if (sprintButton) {
    sprintButton.addEventListener("pointerdown", e => {
      e.preventDefault();
      sprinting = true;
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
      sprintButton.addEventListener(event, () => {
        sprinting = false;
      });
    });
  }

  // TOMBOL GAME
  function buttonAction(id, callback) {
    const element = document.getElementById(id);
    if (element) element.onclick = callback;
  }

  // TENDANG BOLA
  function kick(power, height = 0) {
    if (phase !== "playing") return;

    const distance = player.group.position.distanceTo(ball.position);

    if (distance < 2.5) {
      ballVelocity.set(
        (ball.position.x - player.group.position.x) * 1.2,
        height,
        -power
      );
    }
  }

  buttonAction("shoot", () => kick(12));
  buttonAction("pass", () => kick(6));
  buttonAction("through", () => kick(9));
  buttonAction("lob", () => kick(8, 5));

  // BERTAHAN
  buttonAction("tackle", () => {
    if (phase !== "playing") return;

    redTeam.forEach(p => {
      if (p.group.position.distanceTo(player.group.position) < 2.5) {
        ballVelocity.set(0, 0, 0);
        ball.position.set(
          player.group.position.x,
          0.3,
          player.group.position.z - 0.8
        );
      }
    });
  });

  buttonAction("press", () => {
    if (phase !== "playing") return;

    redTeam.forEach(p => {
      if (p.group.position.distanceTo(player.group.position) < 5) {
        p.group.position.z += 0.8;
      }
    });
  });

  buttonAction("slide", () => {
    if (phase !== "playing") return;

    redTeam.forEach(p => {
      if (p.group.position.distanceTo(player.group.position) < 3) {
        p.group.position.z += 1.5;
      }
    });
  });

  // GANTI PEMAIN
  buttonAction("switch", () => {
    if (phase !== "playing") return;

    let nearest = blueTeam[0];
    let distance = Infinity;

    blueTeam.forEach(p => {
      const d = p.group.position.distanceTo(ball.position);
      if (d < distance) {
        distance = d;
        nearest = p;
      }
    });

    player = nearest;
    if (status) status.textContent = "PEMAIN BERHASIL DIGANTI";
  });

  // MATCH UP
  buttonAction("matchup", () => {
    if (phase !== "playing") return;

    matchupActive = !matchupActive;

    if (status) {
      status.textContent = matchupActive
        ? "MATCH UP AKTIF"
        : "MATCH UP NONAKTIF";
    }
  });

  // MODE TOMBOL MENYERANG / BERTAHAN
  const attackControls = document.getElementById("attackControls");
  const defenseControls = document.getElementById("defenseControls");

  function updateControlMode() {
    let nearestTeam = "blue";
    let nearestDistance = Infinity;

    players.forEach(p => {
      const d = p.group.position.distanceTo(ball.position);

      if (d < nearestDistance) {
        nearestDistance = d;
        nearestTeam = p.team;
      }
    });

    const attacking = nearestTeam === "blue";

    if (attackControls) {
      attackControls.style.display = attacking ? "flex" : "none";
    }

    if (defenseControls) {
      defenseControls.style.display = attacking ? "none" : "flex";
    }
  }

  // PEMAIN MASUK LAPANGAN
  function beginEntrance() {
    phase = "entrance";
    phaseTime = 0;

    if (status) status.textContent = "PEMAIN MEMASUKI LAPANGAN";

    blueTeam.forEach((p, i) => {
      p.group.position.set((i - 5) * 0.35, 0, 19);
      p.home.set(blueFormation[i][0], 0, blueFormation[i][1]);
      p.entranceStart.copy(p.group.position);
    });

    redTeam.forEach((p, i) => {
      p.group.position.set((i - 5) * 0.35, 0, -19);
      p.home.set(redFormation[i][0], 0, redFormation[i][1]);
      p.entranceStart.copy(p.group.position);
    });

    player = blueTeam[0];
  }

  function updateEntrance(dt) {
    phaseTime += dt;

    const t = Math.min(phaseTime / 7, 1);
    const smooth = t * t * (3 - 2 * t);

    [...blueTeam, ...redTeam].forEach(p => {
      p.group.position.lerpVectors(
        p.entranceStart,
        p.home,
        smooth
      );

      p.legs[0].rotation.x =
        Math.sin(phaseTime * 9) * 0.35 * (1 - t);

      p.legs[1].rotation.x =
        -Math.sin(phaseTime * 9) * 0.35 * (1 - t);
    });

    if (t >= 1) {
      phase = "lineup";
      phaseTime = 0;
      if (status) status.textContent = "KEDUA TIM SIAP";
    }
  }

  function updateLineup(dt) {
    phaseTime += dt;

    if (phaseTime > 2.5) {
      phase = "playing";
      phaseTime = 0;

      if (status) status.textContent = "KICK OFF!";

      ball.position.set(0, 0.3, 0);
      ballVelocity.set(0, 0, 0);
    }
  }

  // AI PEMAIN
  function moveAI(team, dt) {
    team.forEach(p => {
      if (p === player) return;

      const distance = p.group.position.distanceTo(ball.position);
      let target;

      if (p.team === "red" && distance < 13) {
        target = ball.position.clone();
      } else if (p.team === "blue" && distance < 7) {
        target = ball.position.clone();
      } else {
        target = p.home.clone();
      }

      const direction = target.sub(p.group.position);
      direction.y = 0;

      if (direction.length() > 0.5) {
        direction.normalize();

        p.group.position.addScaledVector(
          direction,
          (p.team === "red" ? 2.2 : 1.5) * dt
        );

        p.group.rotation.y = Math.atan2(direction.x, direction.z);
      }

      p.group.position.x = THREE.MathUtils.clamp(
        p.group.position.x, -8.5, 8.5
      );

      p.group.position.z = THREE.MathUtils.clamp(
        p.group.position.z, -14, 14
      );
    });
  }

  // GAMEPLAY
  function updateGameplay(dt) {
    const speed = sprinting ? 10 : 6;

    player.group.position.x += input.x * speed * dt;
    player.group.position.z += input.z * speed * dt;

    player.group.position.x = THREE.MathUtils.clamp(
      player.group.position.x, -8.5, 8.5
    );

    player.group.position.z = THREE.MathUtils.clamp(
      player.group.position.z, -14, 14
    );

    if (input.x || input.z) {
      player.group.rotation.y = Math.atan2(input.x, input.z);

      player.legs[0].rotation.x =
        Math.sin(performance.now() * 0.012) * 0.5;

      player.legs[1].rotation.x =
        -Math.sin(performance.now() * 0.012) * 0.5;
    } else {
      player.legs[0].rotation.x *= 0.8;
      player.legs[1].rotation.x *= 0.8;
    }

    moveAI(blueTeam, dt);
    moveAI(redTeam, dt);

    // MATCH UP
    if (matchupActive) {
      let opponent = redTeam[0];

      redTeam.forEach(p => {
        if (
          p.group.position.distanceTo(player.group.position) <
          opponent.group.position.distanceTo(player.group.position)
        ) {
          opponent = p;
        }
      });

      const direction = player.group.position.clone()
        .sub(opponent.group.position);

      direction.y = 0;

      if (direction.length() > 0.1) {
        direction.normalize();
        opponent.group.position.addScaledVector(direction, 2 * dt);
      }
    }

    // FISIKA BOLA
    ball.position.x += ballVelocity.x * dt;
    ball.position.z += ballVelocity.z * dt;
    ball.position.y += ballVelocity.y * dt;

    ballVelocity.y -= 9.8 * dt;

    if (ball.position.y < 0.3) {
      ball.position.y = 0.3;
      ballVelocity.y = 0;
    }

    ballVelocity.multiplyScalar(Math.pow(0.985, dt * 60));

    if (ballVelocity.length() < 0.08) {
      ballVelocity.set(0, 0, 0);
    }

    ball.position.x = THREE.MathUtils.clamp(
      ball.position.x, -8.5, 8.5
    );

    // BOLA DE DEKAT PEMAIN
    if (
      player.group.position.distanceTo(ball.position) < 1.1 &&
      ballVelocity.length() < 1
    ) {
      ball.position.x = player.group.position.x;
      ball.position.z = player.group.position.z - 0.8;
    }

    // GOL
    if (Math.abs(ball.position.z) > 15) {
      if (Math.abs(ball.position.x) < 3) {
        if (ball.position.z < -15) goals[0]++;
        else goals[1]++;

        if (score) score.textContent = goals[0] + " - " + goals[1];
        if (status) status.textContent = "GOOOOOOL!";
      }

      ball.position.set(0, 0.3, 0);
      ballVelocity.set(0, 0, 0);
    }

    // PERBARUI MODE KONTROL SECARA BERKALA
    controlTimer += dt;

    if (controlTimer > 0.25) {
      updateControlMode();
      controlTimer = 0;
    }
  }

  // KAMERA MENGIKUTI BOLA
  const cameraTarget = new THREE.Vector3();

  function updateCamera(dt) {
    let desiredPosition;

    if (phase === "entrance" || phase === "lineup") {
      cameraTarget.set(0, 0, 0);
      desiredPosition = new THREE.Vector3(0, 13, 35);
    } else {
      cameraTarget.set(ball.position.x, 0, ball.position.z);

      desiredPosition = new THREE.Vector3(
        ball.position.x,
        14,
        ball.position.z + 19
      );
    }

    const smooth = 1 - Math.exp(-3 * dt);
    camera.position.lerp(desiredPosition, smooth);
    camera.lookAt(cameraTarget);
  }

  // LOOP GAME
  function animate(time) {
    requestAnimationFrame(animate);

    const dt = Math.min((time - last) / 1000 || 0, 0.04);
    last = time;

    if (
      host.style.display !== "none" &&
      phase === "waiting"
    ) {
      beginEntrance();
    }

    if (phase === "entrance") updateEntrance(dt);
    if (phase === "lineup") updateLineup(dt);
    if (phase === "playing") updateGameplay(dt);

    updateCamera(dt);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);

  // UKURAN LAYAR
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  });

})();

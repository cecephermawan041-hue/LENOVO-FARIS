
(() => {
  const host = document.getElementById("game");
  const status = document.getElementById("status");
  const score = document.getElementById("score");

  if (!window.THREE) {
    status.textContent = "THREE.JS NOT LOADED";
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 45, 100);

  const camera = new THREE.PerspectiveCamera(
    55, innerWidth / innerHeight, 0.1, 200
  );
  camera.position.set(0, 13, 35);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x34552a, 2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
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

  function line(points) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map(p => new THREE.Vector3(p[0], 0.04, p[1]))
    );
    scene.add(new THREE.Line(geometry, lineMaterial));
  }

  line([[-9,-15],[9,-15],[9,15],[-9,15],[-9,-15]]);
  line([[-9,0],[9,0]]);
  line([[-9,-10],[-5,-10],[-5,-5],[5,-5],[5,-10],[9,-10]]);
  line([[-9,10],[-5,10],[-5,5],[5,5],[5,10],[9,10]]);

  const circle = new THREE.Mesh(
    new THREE.RingGeometry(2.45, 2.52, 64),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.05;
  scene.add(circle);

  // STADION
  const standMaterial = new THREE.MeshStandardMaterial({
    color: 0x263746
  });

  function stand(x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      standMaterial
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  stand(0, 3, -18, 32, 6, 3);
  stand(0, 3, 18, 32, 6, 3);
  stand(-12, 3, 0, 3, 6, 34);
  stand(12, 3, 0, 3, 6, 34);

  // LORONG PEMAIN
  const tunnelMaterial = new THREE.MeshStandardMaterial({
    color: 0x17232c
  });

  function tunnel(z) {
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(7, 0.5, 4),
      tunnelMaterial
    );
    roof.position.set(0, 2.5, z);
    scene.add(roof);

    const left = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 3, 4),
      tunnelMaterial
    );
    left.position.set(-3.5, 1.5, z);
    scene.add(left);

    const right = left.clone();
    right.position.x = 3.5;
    scene.add(right);
  }

  tunnel(18);
  tunnel(-18);

  // MEMBUAT PEMAIN 3D
  const players = [];

  function makePlayer(x, z, color, team, isUser = false) {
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
      group, legs, team, isUser,
      start: new THREE.Vector3(x, 0, z),
      target: new THREE.Vector3(x, 0, z)
    };

    players.push(data);
    return data;
  }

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

  const blueTeam = [];
  const redTeam = [];

  blueFormation.forEach((p, i) => {
    blueTeam.push(makePlayer(
      (i - 5) * 0.35, 19, 0x1677ff, "blue", i === 0
    ));
  });

  redFormation.forEach((p, i) => {
    redTeam.push(makePlayer(
      (i - 5) * 0.35, -19, 0xe53935, "red"
    ));
  });

  const player = blueTeam[0];

  // WASIT
  const referee = makePlayer(0, 19, 0x222222, "referee");
  referee.target.set(0, 0, 0);

  // BOLA
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  ball.position.set(0, 0.3, 0);
  scene.add(ball);

  let ballVelocity = new THREE.Vector3();
  let input = { x: 0, z: 0 };
  let sprinting = false;

const knob = document.getElementById("stickKnob");

function updateKnob() {
  if (!knob) return;

  knob.style.transform =
    `translate(${input.x * 30}px, ${input.z * 30}px)`;
                                    }
  let goals = [0, 0];


  let phase = "waiting";
  let phaseTime = 0;
  let last = 0;

  status.textContent = "PERSIAPAN PERTANDINGAN";

  // JOYSTICK
  const stick = document.getElementById("stick");
  let active = false;

  stick.style.touchAction = "none";

  stick.addEventListener("pointerdown", e => {
    active = true;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  });

  function moveStick(e) {
    const r = stick.getBoundingClientRect();
    input.x = THREE.MathUtils.clamp(
      (e.clientX - r.left - r.width / 2) / (r.width / 2),
      -1, 1
    ):
    updateKnob();
    input.z = THREE.MathUtils.clamp(
      (e.clientY - r.top - r.height / 2) / (r.height / 2),
      -1, 1
    );
  }

  stick.addEventListener("pointermove", e => {
    if (active) moveStick(e);
  });

  function releaseStick() {
    active = false;
    input = { x: 0, z: 0 };
    updateKnob();
  }

  stick.addEventListener("pointerup", releaseStick);
  stick.addEventListener("pointercancel", releaseStick);
  const sprintButton = document.getElementById("sprint");

sprintButton.addEventListener("pointerdown", () => {
  sprinting = true;
});

sprintButton.addEventListener("pointerup", () => {
  sprinting = false;
});

sprintButton.addEventListener("pointercancel", () => {
  sprinting = false;
});

  // TENDANG BOLA
  function kick(power) {
    if (phase !== "playing") return;

    if (player.group.position.distanceTo(ball.position) < 2.5) {
      ballVelocity.set(
        (ball.position.x - player.group.position.x) * 1.2,
        0,
        -power
      );
    }
  }

  document.getElementById("shoot").onclick = () => kick(12);
  document.getElementById("pass").onclick = () => kick(6);
  document.getElementById("through").onclick = () => kick(9);
document.getElementById("lob").onclick = () => {
  if (phase !== "playing") return;

  if (player.group.position.distanceTo(ball.position) < 2.5) {
    ballVelocity.set(
      (ball.position.x - player.group.position.x) * 1.2,
      5,
      -8
    );
  }
};

  document.getElementById("tackle").onclick = () => {
    if (phase !== "playing") return;

    redTeam.forEach(p => {
      if (p.group.position.distanceTo(player.group.position) < 2.5) {
        p.group.position.z -= 1;
      }
    });
  };
  document.getElementById("press").onclick = () => {
  if (phase !== "playing") return;

  redTeam.forEach(p => {
    if (p.group.position.distanceTo(player.group.position) < 5) {
      p.group.position.z += 0.8;
    }
  });
};

document.getElementById("slide").onclick = () => {
  if (phase !== "playing") return;

  redTeam.forEach(p => {
    if (p.group.position.distanceTo(player.group.position) < 3) {
      p.group.position.z += 1.5;
    }
  });
};
  document.getElementById("switch").onclick = () => {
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
  status.textContent = "PEMAIN BERHASIL DIGANTI";
};

document.getElementById("matchup").onclick = () => {
  if (phase !== "playing") return;

  status.textContent = "MODE MATCH UP AKTIF";
};

  blueTeam.forEach(p => {
    if (p.group.position.distanceTo(ball.position) < distance) {
      distance = p.group.position.distanceTo(ball.position);
      nearest = p;
    }
  });

  player = nearest;
  status.textContent = "PEMAIN BERHASIL DIGANTI";
};

document.getElementById("matchup").onclick = () => {
  if (phase !== "playing") return;

  status.textContent = "MODE MATCH UP AKTIF";
};

  blueTeam.forEach(p => {
    if (p.group.position.distanceTo(ball.position) < distance) {
      distance = p.group.position.distanceTo(ball.position);
      nearest = p;
    }
  });

  player = nearest;
  status.textContent = "PEMAIN BERHASIL DIGANTI";
};

document.getElementById("matchup").onclick = () => {
  if (phase !== "playing") return;

  status.textContent = "MODE MATCH UP AKTIF";
};

  // ADEGAN MASUK LAPANGAN
  function beginEntrance() {
    phase = "entrance";
    phaseTime = 0;
    status.textContent = "PEMAIN MEMASUKI LAPANGAN";

    blueTeam.forEach((p, i) => {
      p.start.set((i - 5) * 0.35, 0, 19);
      p.group.position.copy(p.start);
      p.target.set(blueFormation[i][0], 0, blueFormation[i][1]);
    });

    redTeam.forEach((p, i) => {
      p.start.set((i - 5) * 0.35, 0, -19);
      p.group.position.copy(p.start);
      p.target.set(redFormation[i][0], 0, redFormation[i][1]);
    });

    referee.group.position.set(0, 0, 19);
    referee.target.set(0, 0, 0);
  }

  function updateEntrance(dt) {
    phaseTime += dt;

    const duration = 7;
    const t = Math.min(phaseTime / duration, 1);
    const smooth = t * t * (3 - 2 * t);

    [...blueTeam, ...redTeam, referee].forEach(p => {
      p.group.position.lerpVectors(p.start, p.target, smooth);
      p.legs[0].rotation.x = Math.sin(phaseTime * 9) * 0.45 * (1 - t);
      p.legs[1].rotation.x = -Math.sin(phaseTime * 9) * 0.45 * (1 - t);
    });

    if (t >= 1) {
      phase = "lineup";
      phaseTime = 0;
      status.textContent = "KEDUA TIM SIAP";
    }
  }

  function updateLineup(dt) {
    phaseTime += dt;
    if (phaseTime > 2.5) {
      phase = "playing";
      phaseTime = 0;
      status.textContent = "KICK OFF!";
      ball.position.set(0, 0.3, 0);
    }
  }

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
      player.legs[0].rotation.x = Math.sin(performance.now() * 0.012) * 0.5;
      player.legs[1].rotation.x = -Math.sin(performance.now() * 0.012) * 0.5;
    }

    // PEMAIN LAWAN MENGEJAR BOLA
    redTeam.forEach((p, i) => {
      if (i % 2 === 0) {
        const direction = new THREE.Vector3(
          ball.position.x - p.group.position.x,
          0,
          ball.position.z - p.group.position.z
        );

        if (direction.length() > 1.2) {
          direction.normalize();
          p.group.position.addScaledVector(direction, 1.5 * dt);
        }
      }
    });

    // GERAK BOLA
    ball.position.x += ballVelocity.x * dt;
    ball.position.z += ballVelocity.z * dt;
    ballVelocity.multiplyScalar(Math.pow(0.985, dt * 60));

    if (ballVelocity.length() < 0.08) {
      ballVelocity.set(0, 0, 0);
    }

    ball.position.x = THREE.MathUtils.clamp(
      ball.position.x, -8.5, 8.5
    );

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

        score.textContent = goals[0] + " - " + goals[1];
      }

      ball.position.set(0, 0.3, 0);
      ballVelocity.set(0, 0, 0);
    }
  }

  // KAMERA MENGIKUTI BOLA
  const cameraTarget = new THREE.Vector3();

  function updateCamera(dt) {
    if (phase === "entrance" || phase === "lineup") {
      cameraTarget.set(0, 0, 0);
      const desired = new THREE.Vector3(0, 13, 35);
      camera.position.lerp(desired, Math.min(dt * 2, 1));
    } else {
      cameraTarget.set(ball.position.x, 0, ball.position.z);
      const desired = new THREE.Vector3(
        ball.position.x,
        14,
        ball.position.z + 19
      );
      camera.position.lerp(desired, Math.min(dt * 3, 1));
    }

    camera.lookAt(cameraTarget);
  }

  // LOOP UTAMA
  function animate(time) {
    requestAnimationFrame(animate);

    const dt = Math.min((time - last) / 1000 || 0, 0.04);
    last = time;

    // Mulai adegan saat game benar-benar dibuka
    if (host.style.display !== "none" && phase === "waiting") {
      beginEntrance();
    }

    if (phase === "entrance") updateEntrance(dt);
    if (phase === "lineup") updateLineup(dt);
    if (phase === "playing") updateGameplay(dt);

    updateCamera(dt);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
})();
    

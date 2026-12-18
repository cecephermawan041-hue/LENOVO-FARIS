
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

  const camera = new THREE.PerspectiveCamera(
    55, innerWidth / innerHeight, 0.1, 500
  );
  camera.position.set(0, 20, 25);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x34552a, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(5, 20, 10);
  scene.add(light);

  // LAPANGAN
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 30),
    new THREE.MeshStandardMaterial({ color: 0x238447 })
  );
  field.rotation.x = -Math.PI / 2;
  scene.add(field);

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

  // PEMAIN
  const players = [];

  function makePlayer(x, z, color, user = false) {
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.4, 0.8, 4, 8),
      material
    );
    mesh.position.set(x, 0.85, z);
    scene.add(mesh);
    players.push({ mesh, user });
    return mesh;
  }

  const player = makePlayer(0, 7, 0x1677ff, true);

  for (let i = 0; i < 10; i++) {
    makePlayer((i % 5 - 2) * 3, 5 + Math.floor(i / 5) * 2, 0x1677ff);
  }

  for (let i = 0; i < 11; i++) {
    makePlayer((i % 5 - 2) * 3, -7 + Math.floor(i / 5) * 2, 0xe53935);
  }

  // BOLA
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  ball.position.set(0, 0.3, 6.2);
  scene.add(ball);

  let ballVelocity = new THREE.Vector3();
  let input = { x: 0, z: 0 };
  let goals = [0, 0];

  status.textContent = "OFFLINE TRAINING";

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
    input.x = Math.max(-1, Math.min(1,
      (e.clientX - r.left - r.width / 2) / (r.width / 2)
    ));
    input.z = Math.max(-1, Math.min(1,
      (e.clientY - r.top - r.height / 2) / (r.height / 2)
    ));
  }

  stick.addEventListener("pointermove", e => {
    if (active) moveStick(e);
  });

  function releaseStick() {
    active = false;
    input = { x: 0, z: 0 };
  }

  stick.addEventListener("pointerup", releaseStick);
  stick.addEventListener("pointercancel", releaseStick);

  // AKSI BOLA
  function kick(power) {
    const distance = player.position.distanceTo(ball.position);
    if (distance < 2.5) {
      ballVelocity.set(0, 0, -power);
      ballVelocity.x = (ball.position.x - player.position.x) * 0.7;
    }
  }

  document.getElementById("shoot").onclick = () => kick(12);
  document.getElementById("pass").onclick = () => kick(6);

  document.getElementById("tackle").onclick = () => {
    players.forEach(p => {
      if (!p.user && p.mesh.position.distanceTo(player.position) < 2.5) {
        p.mesh.position.z -= 1.5;
      }
    });
  };

  // GAME LOOP
  let last = 0;

  function animate(time) {
    requestAnimationFrame(animate);

    const dt = Math.min((time - last) / 1000 || 0, 0.04);
    last = time;

    player.position.x += input.x * 6 * dt;
    player.position.z += input.z * 6 * dt;

    player.position.x = THREE.MathUtils.clamp(player.position.x, -8.5, 8.5);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -14, 14);

    // Bola mengikuti tendangan
    ball.position.x += ballVelocity.x * dt;
    ball.position.z += ballVelocity.z * dt;
    ballVelocity.multiplyScalar(Math.pow(0.985, dt * 60));

    if (ballVelocity.length() < 0.08) {
      ballVelocity.set(0, 0, 0);
    }

    // Batasi bola di lapangan
    ball.position.x = THREE.MathUtils.clamp(ball.position.x, -8.5, 8.5);

    // Gol sederhana
    if (ball.position.z < -15 || ball.position.z > 15) {
      if (ball.position.x > -3 && ball.position.x < 3) {
        if (ball.position.z < -15) goals[0]++;
        else goals[1]++;
        score.textContent = goals[0] + " - " + goals[1];
      }
      ball.position.set(0, 0.3, 6.2);
      ballVelocity.set(0, 0, 0);
    }

    // Dekat bola, pemain dapat menguasainya
    if (player.position.distanceTo(ball.position) < 1.1 &&
        ballVelocity.length() < 1) {
      ball.position.x = player.position.x;
      ball.position.z = player.position.z - 0.8;
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
})();
     

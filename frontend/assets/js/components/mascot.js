/**
 * mascot.js — 3D Mascot "Cậu bé Mây" (Cloud Mascot) using Three.js
 * Procedural modeling, dynamic weather reactions, and cursor-tracking interactions.
 */
(function (global) {
  'use strict';

  var container, canvas, renderer, scene, camera;
  var mascotGroup, cloudGroup, faceGroup, sunglasses, sunCrown, rainSystem, windSystem, cheeks, sunbeamSystem;
  var directionalLight, ambientLight;
  var customSkins = {};

  // Interaction variables
  var mouseX = 0;
  var mouseY = 0;
  var targetX = 0;
  var targetY = 0;
  var currentYOffset = 0;
  var floatTime = 0;
  
  // Animation state
  var isJumping = false;
  var jumpProgress = 0;
  var isSpinning = false;
  var spinProgress = 0;
  var blinkTimer = 0;
  var isBlinking = false;
  var blinkProgress = 0;
  
  // Current weather mode: 'sunny' | 'rain' | 'cold' | 'windy' | 'default'
  var currentWeatherMode = 'default';

  // Suggestions lists for thought bubbles
  var suggestions = {
    sunny: [
      "Trời nắng đẹp quá! Tớ nghĩ cậu nên chọn một chiếc áo thun cotton mát mẻ và kính râm đấy! 🕶️",
      "Nắng gắt thế này, mang theo áo chống nắng UPF50+ từ cửa hàng là chuẩn bài luôn! ☀️",
      "Tớ gợi ý cậu diện một chiếc mũ rộng vành năng động để dạo phố hôm nay nhé! 🧢"
    ],
    rain: [
      "Trời mưa rồi, mặc ngay áo khoác gió nhanh khô và dép rọ chống trượt nha! ☔",
      "Đừng quên mang ô gấp gọn và túi chống nước cho điện thoại đi cùng nhé! 🌧️",
      "Một chiếc balo chống thấm nước sẽ bảo vệ đồ dùng của cậu an toàn hôm nay! 🎒"
    ],
    cold: [
      "Lạnh quá đi! Cậu nên mặc nhiều lớp áo giữ nhiệt, khăn len và mũ ấm nhé! 🧣",
      "Một chiếc áo phao dày sẽ ôm cậu ấm áp như tớ ôm hạt tuyết vậy! ❄️",
      "Gợi ý cậu dùng son dưỡng và kem dưỡng ẩm để bảo vệ da ngày hanh lạnh này! 🧴"
    ],
    windy: [
      "Gió thổi mạnh quá! Diện một chiếc áo khoác gió chắn gió tốt để giữ ấm nhé! 💨",
      "Hãy chọn trang phục gọn gàng, ôm sát để dễ đi lại trong ngày nhiều gió nha! 🧥",
      "Một chiếc bình giữ nhiệt mini đựng nước ấm sẽ rất cần thiết hôm nay đấy! ☕"
    ],
    default: [
      "Thời tiết ôn hòa thật dễ chịu, một chiếc áo thun hoặc hoodie mỏng là quá xinh! ✨",
      "Hôm nay cậu trông thật tuyệt! Có muốn lướt xem các phụ kiện thời tiết mới không? 🛍️",
      "Một đôi giày thể thao êm ái sẽ đồng hành cùng cậu hoàn hảo ngày hôm nay! 👟"
    ]
  };

  function init() {
    container = document.getElementById('mascotContainer');
    canvas = document.getElementById('mascotCanvas');
    if (!container || !canvas) return;

    // 1. Setup Three.js Scene, Camera, and Renderer
    scene = new THREE.Scene();
    
    // Camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 5.5);

    // Renderer with Alpha (transparent backdrop to show CSS gradient)
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = false; // Disable shadows for performance

    // 2. Lights
    ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    directionalLight = new THREE.DirectionalLight(0xffffff, 0.85);
    directionalLight.position.set(2, 4, 3);
    scene.add(directionalLight);

    // 3. Create Mascot Group
    mascotGroup = new THREE.Group();
    scene.add(mascotGroup);

    // 4. Procedural Cloud Mesh (Cậu bé Mây)
    buildCloudMascot();
    buildCustomAccessories();

    // 5. Setup Weather Systems (Rain particles, Wind lines)
    buildWeatherEffects();

    // 6. Bind Event Listeners
    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('mouseleave', onMouseLeave);
    container.addEventListener('mouseenter', onMouseEnter);
    container.addEventListener('click', onClick);
    window.addEventListener('resize', onWindowResize);

    // Listen to global weather changes
    window.addEventListener('weatherThemeUpdate', onWeatherUpdate);

    // Listen for custom skins update event
    window.addEventListener('mascotSkinUpdate', updateCustomSkins);
    document.addEventListener('mascotSkinUpdate', updateCustomSkins);

    // Trigger initial theme query if possible
    setTimeout(queryInitialWeather, 500);

    // Apply active custom skins on boot
    updateCustomSkins();

    // Start Animation Loop
    animate();

    // Start Thought Bubble Timer (initial thought in 3s, then every 30s)
    setTimeout(showThought, 3000);
    setInterval(showThought, 30000);
  }

  // ── Procedural Mascot Modeler ──────────────────────────────
  function buildCloudMascot() {
    cloudGroup = new THREE.Group();
    faceGroup = new THREE.Group();
    mascotGroup.add(cloudGroup);
    mascotGroup.add(faceGroup);

    // Toon shader material for cloud body (fluffy, clean look)
    var cloudMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      roughness: 0.2
    });

    var sphereGeo = new THREE.SphereGeometry(1, 32, 32);

    // Procedural Spheres clustering to make a cute cloud shape
    // Center main sphere
    var centerSphere = new THREE.Mesh(sphereGeo, cloudMat);
    centerSphere.scale.set(1.4, 1.1, 1.1);
    cloudGroup.add(centerSphere);

    // Left bulge
    var leftSphere = new THREE.Mesh(sphereGeo, cloudMat);
    leftSphere.position.set(-0.85, -0.15, 0.1);
    leftSphere.scale.set(0.85, 0.85, 0.85);
    cloudGroup.add(leftSphere);

    // Right bulge
    var rightSphere = new THREE.Mesh(sphereGeo, cloudMat);
    rightSphere.position.set(0.85, -0.15, 0.1);
    rightSphere.scale.set(0.85, 0.85, 0.85);
    cloudGroup.add(rightSphere);

    // Top bulge
    var topSphere = new THREE.Mesh(sphereGeo, cloudMat);
    topSphere.position.set(0, 0.65, -0.1);
    topSphere.scale.set(0.9, 0.9, 0.9);
    cloudGroup.add(topSphere);

    // Lower front bulge (cute round cheeks foundation)
    var frontSphere = new THREE.Mesh(sphereGeo, cloudMat);
    frontSphere.position.set(0, -0.25, 0.3);
    frontSphere.scale.set(0.9, 0.6, 0.8);
    cloudGroup.add(frontSphere);

    // ── Face Features ──
    // Eyes (Dark Slate Spheres)
    var eyeGeo = new THREE.SphereGeometry(0.12, 16, 16);
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    var leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.name = "leftEye";
    leftEye.position.set(-0.35, 0.1, 1.05);
    faceGroup.add(leftEye);

    var rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.name = "rightEye";
    rightEye.position.set(0.35, 0.1, 1.05);
    faceGroup.add(rightEye);

    // Pink Blush Cheeks (Cold mode accessory)
    cheeks = new THREE.Group();
    var cheekGeo = new THREE.SphereGeometry(0.12, 16, 16);
    var cheekMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.65
    });

    var leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
    leftCheek.position.set(-0.55, -0.05, 1.0);
    cheeks.add(leftCheek);

    var rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
    rightCheek.position.set(0.55, -0.05, 1.0);
    cheeks.add(rightCheek);
    cheeks.visible = false; // Cold only
    faceGroup.add(cheeks);

    // Mouth (Rose red happy wide curve)
    var mouthGeo = new THREE.SphereGeometry(0.07, 16, 16);
    var mouthMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
    var mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0, -0.12, 1.15);
    mouth.scale.set(1.5, 0.6, 0.7);
    faceGroup.add(mouth);

    // ── Accessories (Sunny mode) ──
    // Sunglasses (Cool black shades)
    sunglasses = new THREE.Group();
    var lensGeo = new THREE.BoxGeometry(0.38, 0.22, 0.05);
    var frameMat = new THREE.MeshBasicMaterial({ color: 0x09090b }); // Black frame

    var leftLens = new THREE.Mesh(lensGeo, frameMat);
    leftLens.position.set(-0.35, 0.12, 1.15);
    sunglasses.add(leftLens);

    var rightLens = new THREE.Mesh(lensGeo, frameMat);
    rightLens.position.set(0.35, 0.12, 1.15);
    sunglasses.add(rightLens);

    // Glass bridge connector
    var bridgeGeo = new THREE.BoxGeometry(0.3, 0.04, 0.04);
    var bridge = new THREE.Mesh(bridgeGeo, frameMat);
    bridge.position.set(0, 0.14, 1.16);
    sunglasses.add(bridge);
    
    // Side temples
    var templeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.5);
    var leftTemple = new THREE.Mesh(templeGeo, frameMat);
    leftTemple.position.set(-0.54, 0.12, 0.9);
    sunglasses.add(leftTemple);

    var rightTemple = new THREE.Mesh(templeGeo, frameMat);
    rightTemple.position.set(0.54, 0.12, 0.9);
    sunglasses.add(rightTemple);

    sunglasses.visible = false;
    faceGroup.add(sunglasses);

    // Sun Crown (A little cute sun floating on top)
    sunCrown = new THREE.Group();
    var sunCoreGeo = new THREE.SphereGeometry(0.24, 16, 16);
    var sunMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b }); // Amber
    var sunCore = new THREE.Mesh(sunCoreGeo, sunMat);
    sunCore.position.set(0.1, 1.4, -0.2);
    sunCrown.add(sunCore);
    
    // Add miniature sun rays
    var rayGeo = new THREE.BoxGeometry(0.06, 0.14, 0.06);
    var rayMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (var i = 0; i < 8; i++) {
      var ray = new THREE.Mesh(rayGeo, rayMat);
      var angle = (i / 8) * Math.PI * 2;
      ray.position.set(
        0.1 + Math.cos(angle) * 0.38,
        1.4 + Math.sin(angle) * 0.38,
        -0.2
      );
      ray.rotation.z = angle + Math.PI / 2;
      sunCrown.add(ray);
    }
    sunCrown.visible = false;
    mascotGroup.add(sunCrown);
  }

  function getActiveSkins() {
    try {
      var user = JSON.parse(localStorage.getItem('ws_user') || 'null');
      return user ? (user.activeSkins || []) : [];
    } catch (e) {
      return [];
    }
  }

  function updateCustomSkins() {
    // Hide all first
    Object.keys(customSkins).forEach(function (skinId) {
      if (customSkins[skinId]) {
        customSkins[skinId].visible = false;
      }
    });

    // Show active ones
    var activeSkins = getActiveSkins();
    activeSkins.forEach(function (skinId) {
      if (customSkins[skinId]) {
        customSkins[skinId].visible = true;
      }
    });

    // Toggle default weather accessories depending on user settings
    var hideDefault = localStorage.getItem('ws_hide_default_accessories') === 'true';

    // Special override: hide default accessories if custom ones of the same type are active
    if (currentWeatherMode === 'sunny') {
      sunglasses.visible = !hideDefault && !activeSkins.includes('golden_glasses');
      sunCrown.visible = !hideDefault && !activeSkins.includes('royal_crown');
    }
  }

  function buildCustomAccessories() {
    // 1. Golden Sunglasses (Kính mát mạ vàng)
    var goldenGlasses = new THREE.Group();
    var lensGeo = new THREE.BoxGeometry(0.38, 0.22, 0.05);
    var goldMat = new THREE.MeshBasicMaterial({ color: 0xd97706 }); // Gold color
    
    var leftLens = new THREE.Mesh(lensGeo, goldMat);
    leftLens.position.set(-0.35, 0.12, 1.15);
    goldenGlasses.add(leftLens);

    var rightLens = new THREE.Mesh(lensGeo, goldMat);
    rightLens.position.set(0.35, 0.12, 1.15);
    goldenGlasses.add(rightLens);

    var bridgeGeo = new THREE.BoxGeometry(0.3, 0.04, 0.04);
    var bridge = new THREE.Mesh(bridgeGeo, goldMat);
    bridge.position.set(0, 0.14, 1.16);
    goldenGlasses.add(bridge);

    var templeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.5);
    var leftTemple = new THREE.Mesh(templeGeo, goldMat);
    leftTemple.position.set(-0.54, 0.12, 0.9);
    goldenGlasses.add(leftTemple);

    var rightTemple = new THREE.Mesh(templeGeo, goldMat);
    rightTemple.position.set(0.54, 0.12, 0.9);
    goldenGlasses.add(rightTemple);
    
    goldenGlasses.visible = false;
    faceGroup.add(goldenGlasses);
    customSkins['golden_glasses'] = goldenGlasses;

    // 2. Santa Hat (Mũ Noel)
    var santaHat = new THREE.Group();
    var coneGeo = new THREE.ConeGeometry(0.55, 1.0, 16);
    var redMat = new THREE.MeshToonMaterial({ color: 0xef4444, roughness: 0.3 });
    var hatBody = new THREE.Mesh(coneGeo, redMat);
    hatBody.position.set(0.1, 1.4, -0.15);
    hatBody.rotation.z = -0.15;
    santaHat.add(hatBody);

    var whiteMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, roughness: 0.8 });
    var brimGeo = new THREE.TorusGeometry(0.42, 0.1, 8, 24);
    var brim = new THREE.Mesh(brimGeo, whiteMat);
    brim.position.set(0.02, 0.95, -0.15);
    brim.rotation.x = Math.PI / 2;
    brim.rotation.y = -0.15;
    santaHat.add(brim);

    var pomGeo = new THREE.SphereGeometry(0.12, 12, 12);
    var pom = new THREE.Mesh(pomGeo, whiteMat);
    pom.position.set(0.24, 1.9, -0.15);
    santaHat.add(pom);

    santaHat.visible = false;
    mascotGroup.add(santaHat);
    customSkins['santa_hat'] = santaHat;

    // 3. Royal Crown (Vương miện hoàng gia)
    var royalCrown = new THREE.Group();
    var baseGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.18, 16, 1, true);
    var goldToonMat = new THREE.MeshToonMaterial({ color: 0xf59e0b, metalness: 0.2 });
    var crownBase = new THREE.Mesh(baseGeo, goldToonMat);
    crownBase.position.set(0, 1.15, -0.1);
    royalCrown.add(crownBase);

    var spikeGeo = new THREE.ConeGeometry(0.08, 0.22, 4);
    for (var i = 0; i < 6; i++) {
      var spike = new THREE.Mesh(spikeGeo, goldToonMat);
      var angle = (i / 6) * Math.PI * 2;
      spike.position.set(
        Math.cos(angle) * 0.4,
        1.25,
        -0.1 + Math.sin(angle) * 0.4
      );
      var gemGeo = new THREE.SphereGeometry(0.035, 8, 8);
      var gemMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
      var gem = new THREE.Mesh(gemGeo, gemMat);
      gem.position.y = 0.12;
      spike.add(gem);
      royalCrown.add(spike);
    }
    
    royalCrown.visible = false;
    mascotGroup.add(royalCrown);
    customSkins['royal_crown'] = royalCrown;

    // 4. Lucky Balloons (Bóng bay may mắn)
    var luckyBalloons = new THREE.Group();
    var balloonColors = [0xec4899, 0x3b82f6, 0x10b981];
    var balloonPositions = [
      { x: -1.2, y: 0.8, z: -0.4 },
      { x: -1.0, y: 1.2, z: -0.5 },
      { x: -1.4, y: 1.1, z: -0.6 }
    ];

    balloonPositions.forEach(function (pos, index) {
      var ballGeo = new THREE.SphereGeometry(0.24, 16, 16);
      var ballMat = new THREE.MeshToonMaterial({ color: balloonColors[index], roughness: 0.1 });
      var balloon = new THREE.Mesh(ballGeo, ballMat);
      balloon.position.set(pos.x, pos.y, pos.z);
      balloon.scale.set(1.0, 1.15, 1.0);
      luckyBalloons.add(balloon);

      var stringPoints = [];
      stringPoints.push(new THREE.Vector3(pos.x, pos.y - 0.25, pos.z));
      stringPoints.push(new THREE.Vector3(-0.6, -0.3, 0.1));
      
      var lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8 });
      var lineGeo = new THREE.BufferGeometry().setFromPoints(stringPoints);
      var stringLine = new THREE.Line(lineGeo, lineMat);
      luckyBalloons.add(stringLine);
    });

    luckyBalloons.visible = false;
    mascotGroup.add(luckyBalloons);
    customSkins['lucky_balloons'] = luckyBalloons;
  }

  // ── Particle / Line Effect Systems ────────────────────────
  function buildWeatherEffects() {
    // 1. Rain drops (falling blue lines)
    rainSystem = new THREE.Group();
    var rainGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4);
    var rainMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.65
    });

    for (var i = 0; i < 20; i++) {
      var drop = new THREE.Mesh(rainGeo, rainMat);
      resetRaindrop(drop);
      // stagger initial heights
      drop.position.y = Math.random() * 3 - 2;
      rainSystem.add(drop);
    }
    rainSystem.visible = false;
    scene.add(rainSystem);

    // 2. Wind trails (curved horizontal lines blowing past)
    windSystem = new THREE.Group();
    var windGeo = new THREE.BoxGeometry(0.4, 0.015, 0.015);
    var windMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4
    });

    for (var j = 0; j < 6; j++) {
      var trail = new THREE.Mesh(windGeo, windMat);
      resetWindTrail(trail);
      trail.position.x = Math.random() * 6 - 3;
      windSystem.add(trail);
    }
    windSystem.visible = false;
    scene.add(windSystem);

    // 3. Sunbeams (floating solar sparkles)
    sunbeamSystem = new THREE.Group();
    var beamGeo = new THREE.SphereGeometry(0.045, 8, 8);
    var beamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047, // Bright yellow
      transparent: true,
      opacity: 0.75
    });

    for (var k = 0; k < 15; k++) {
      var beam = new THREE.Mesh(beamGeo, beamMat);
      resetSunbeam(beam);
      beam.position.y = Math.random() * 2 - 1;
      sunbeamSystem.add(beam);
    }
    sunbeamSystem.visible = false;
    scene.add(sunbeamSystem);
  }

  function resetSunbeam(beam) {
    var angle = Math.random() * Math.PI * 2;
    var radius = Math.random() * 0.5 + 0.85;
    beam.position.x = Math.cos(angle) * radius;
    beam.position.y = Math.sin(angle) * radius - 0.25;
    beam.position.z = Math.random() * 1.0 - 0.5;
    beam.scale.set(1, 1, 1);
    beam.userData = {
      speedY: Math.random() * 0.01 + 0.012,
      speedX: (Math.random() - 0.5) * 0.008,
      life: 1.0
    };
  }

  function resetRaindrop(drop) {
    drop.position.x = Math.random() * 2.8 - 1.4;
    drop.position.y = 1.8;
    drop.position.z = Math.random() * 1.5 - 0.2;
  }

  function resetWindTrail(trail) {
    trail.position.x = -2.8;
    trail.position.y = Math.random() * 1.6 - 0.8;
    trail.position.z = Math.random() * 1.5 - 0.2;
    // random length
    trail.scale.x = Math.random() * 1.5 + 0.8;
  }

  // ── Weather State Controller ────────────────────────────────
  function applyWeatherTheme(mode) {
    currentWeatherMode = mode;
    if (!cloudGroup) return;

    // Reset base properties
    cloudGroup.scale.set(1, 1, 1);
    faceGroup.scale.set(1, 1, 1);
    cloudGroup.rotation.z = 0;
    
    // Access color property of materials safely
    var cloudMeshMat = cloudGroup.children[0].material;

    // Clear effects
    sunglasses.visible = false;
    sunCrown.visible = false;
    cheeks.visible = false;
    rainSystem.visible = false;
    windSystem.visible = false;
    if (sunbeamSystem) sunbeamSystem.visible = false;

    if (mode === 'sunny') {
      cloudMeshMat.color.setHex(0xffffff);
      sunglasses.visible = true;
      sunCrown.visible = true;
      if (sunbeamSystem) sunbeamSystem.visible = true;
      directionalLight.color.setHex(0xffffff);
      directionalLight.intensity = 1.0;
    } 
    else if (mode === 'rain') {
      cloudMeshMat.color.setHex(0x94a3b8); // Dark grayish blue
      rainSystem.visible = true;
      directionalLight.color.setHex(0x94a3b8);
      directionalLight.intensity = 0.55;
    } 
    else if (mode === 'cold') {
      cloudMeshMat.color.setHex(0xe0f2fe); // Blueish white ice
      cloudGroup.scale.set(1.22, 1.22, 1.22); // fluff up
      faceGroup.scale.set(1.15, 1.15, 1.15);
      cheeks.visible = true;
      directionalLight.color.setHex(0xbae6fd);
      directionalLight.intensity = 0.75;
    } 
    else if (mode === 'windy') {
      cloudMeshMat.color.setHex(0xe2e8f0);
      cloudGroup.scale.set(1.25, 0.78, 1); // flat scaling
      cloudGroup.rotation.z = -0.06; // tilt against wind
      windSystem.visible = true;
      directionalLight.color.setHex(0xffffff);
      directionalLight.intensity = 0.8;
    } 
    else { // default
      cloudMeshMat.color.setHex(0xffffff);
      directionalLight.color.setHex(0xffffff);
      directionalLight.intensity = 0.85;
    }
    
    // Apply custom skin overrides on top of weather assets
    updateCustomSkins();
  }

  // ── Interaction Handlers ────────────────────────────────────
  function onMouseMove(e) {
    var rect = container.getBoundingClientRect();
    // Normalize coordinates -1 to 1
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    
    targetX = (e.clientX - cx) / (rect.width / 2);
    targetY = -(e.clientY - cy) / (rect.height / 2);
  }

  function onMouseLeave() {
    targetX = 0;
    targetY = 0;
  }

  function onMouseEnter() {
    // Jump bounce when mouse enters
    if (!isJumping && !isSpinning) {
      isJumping = true;
      jumpProgress = 0;
    }
  }

  function onClick() {
    // Full spin when clicked
    if (!isSpinning) {
      isSpinning = true;
      spinProgress = 0;
    }
  }

  function onWindowResize() {
    if (!container || !renderer) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  }

  function onWeatherUpdate(e) {
    if (!e || !e.detail) return;
    var id = e.detail.weatherId;
    var icon = e.detail.icon;
    var temp = e.detail.temp;
    
    var mode = 'default';
    if (id >= 200 && id < 600) {
      mode = 'rain'; // Rain always takes priority
    } else if (id >= 700 && id < 800) {
      mode = 'windy';
    } else if (temp !== undefined && temp !== null) {
      // Hot temperatures >= 29C wear shades
      if (temp >= 29) {
        mode = 'sunny';
      } else if (temp <= 18) {
        mode = 'cold';
      } else {
        mode = 'default';
      }
    } else {
      // Fallback
      if (icon && icon.endsWith('n')) {
        mode = 'default';
      } else if (id === 800) {
        mode = 'sunny';
      } else if (id >= 600 && id < 700) {
        mode = 'cold';
      } else {
        mode = 'default';
      }
    }
    
    applyWeatherTheme(mode);
  }

  function queryInitialWeather() {
    var tempEl = document.getElementById('heroTemp');
    var tempVal = tempEl ? parseFloat(tempEl.textContent) : null;

    var bg = document.getElementById('weatherBg');
    if (bg) {
      var mode = 'default';
      if (bg.classList.contains('theme-rain')) {
        mode = 'rain';
      } else if (bg.classList.contains('theme-cloudy')) {
        mode = 'default';
      } else if (bg.classList.contains('theme-night')) {
        mode = 'default';
      } else {
        // use temp element value if valid
        if (tempVal !== null && !isNaN(tempVal)) {
          if (tempVal >= 29) mode = 'sunny';
          else if (tempVal <= 18) mode = 'cold';
        } else {
          if (bg.classList.contains('theme-sunny')) mode = 'sunny';
          else if (bg.classList.contains('theme-cold')) mode = 'cold';
        }
      }
      applyWeatherTheme(mode);
    }
  }

  // ── Animation / Render loop ─────────────────────────────────
  function animate() {
    requestAnimationFrame(animate);

    // 1. Idle Floating (Gentle sin wave)
    floatTime += 0.025;
    currentYOffset = Math.sin(floatTime) * 0.08;
    mascotGroup.position.y = currentYOffset;

    // 2. Cursor tracking easing
    // Smooth interpolation to follow mouse
    mascotGroup.rotation.y += (targetX * 0.35 - mascotGroup.rotation.y) * 0.1;
    mascotGroup.rotation.x += (-targetY * 0.22 - mascotGroup.rotation.x) * 0.1;

    // 3. Jump bounce animation
    if (isJumping) {
      jumpProgress += 0.08;
      var jumpHeight = Math.sin(jumpProgress * Math.PI) * 0.45;
      mascotGroup.position.y += jumpHeight;
      
      // Squash and stretch
      if (jumpProgress < 0.5) {
        mascotGroup.scale.set(0.95, 1.15, 0.95);
      } else {
        mascotGroup.scale.set(1.05, 0.92, 1.05);
      }

      if (jumpProgress >= 1) {
        isJumping = false;
        mascotGroup.scale.set(1, 1, 1);
        applyWeatherTheme(currentWeatherMode); // Restore scaling
      }
    }

    // 4. Click Spin animation (360 spin)
    if (isSpinning) {
      spinProgress += 0.05;
      mascotGroup.rotation.y = targetX * 0.35 + spinProgress * Math.PI * 2;
      
      if (spinProgress >= 1) {
        isSpinning = false;
        mascotGroup.rotation.y = targetX * 0.35;
      }
    }

    // 5. Random Eye blinking
    blinkTimer++;
    if (blinkTimer > 180 && !isBlinking && Math.random() < 0.02) {
      isBlinking = true;
      blinkProgress = 0;
      blinkTimer = 0;
    }
    if (isBlinking) {
      blinkProgress += 0.2;
      var eyeScaleY = Math.abs(Math.sin(blinkProgress * Math.PI + Math.PI / 2));
      
      var leftEye = faceGroup.getObjectByName("leftEye");
      var rightEye = faceGroup.getObjectByName("rightEye");
      if (leftEye) leftEye.scale.y = eyeScaleY;
      if (rightEye) rightEye.scale.y = eyeScaleY;

      if (blinkProgress >= 1) {
        isBlinking = false;
        if (leftEye) leftEye.scale.y = 1;
        if (rightEye) rightEye.scale.y = 1;
      }
    }

    // 6. Animate Weather Systems
    if (rainSystem && rainSystem.visible) {
      rainSystem.children.forEach(function (drop) {
        drop.position.y -= 0.09;
        // slight slant
        drop.position.x -= 0.02;
        if (drop.position.y < -1.6) {
          resetRaindrop(drop);
        }
      });
    }

    // 7. Animate Wind Systems
    if (windSystem && windSystem.visible) {
      windSystem.children.forEach(function (trail) {
        trail.position.x += 0.08;
        if (trail.position.x > 2.8) {
          resetWindTrail(trail);
        }
      });
    }

    // 7.5. Animate Sunbeam Systems
    if (sunbeamSystem && sunbeamSystem.visible) {
      sunbeamSystem.children.forEach(function (beam) {
        beam.position.y += beam.userData.speedY;
        beam.position.x += beam.userData.speedX;
        beam.userData.life -= 0.012;
        beam.scale.setScalar(Math.max(beam.userData.life, 0.001));
        
        if (beam.userData.life <= 0 || beam.position.y > 1.8) {
          resetSunbeam(beam);
        }
      });
    }

    // 8. Render scene
    renderer.render(scene, camera);
  }

  function showThought() {
    var bubble = document.getElementById('mascotBubble');
    var content = document.getElementById('bubbleContent');
    if (!bubble || !content) return;

    var list = suggestions[currentWeatherMode] || suggestions['default'];
    var randomIndex = Math.floor(Math.random() * list.length);
    var text = list[randomIndex];

    content.textContent = text;
    bubble.classList.add('show');

    // Trigger mascot cute jump reaction when thinking
    if (!isJumping && !isSpinning) {
      isJumping = true;
      jumpProgress = 0;
    }

    // Hide thought bubble after 7 seconds
    setTimeout(function() {
      bubble.classList.remove('show');
    }, 7000);
  }

  // Expose init globally so it can run after DOMContentLoaded
  global.WS = global.WS || {};
  global.WS.initMascot = init;

})(window);

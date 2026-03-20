// 三维数据星系 - 主应用
// 全局变量
let scene, camera, renderer, controls;
let particleSystem, stars;
let raycaster, mouse;
let autoRotate = true;
let colorMode = 'value'; // 'value' or 'position'
let hoveredParticle = null;
let particleData = [];
let clock = new THREE.Clock();
let container;
let flowParticles = [];
const PARTICLE_COUNT = 3000;
const FLOW_PARTICLE_COUNT = 20;

// 确保在页面完全加载后执行
window.onload = function() {
    console.log('页面加载完成，开始初始化...');
    init();
};

function init() {
    console.log('初始化开始...');
    try {
        container = document.getElementById('container');
        console.log('容器元素:', container);
        
        createScene();
        createCamera();
        createRenderer();
        createControls();
        createLights();
        createStars();
        createParticleSystem();
        
        setupRaycaster();
        setupUI();
        
        console.log('所有组件创建完成');
        animate();
        window.addEventListener('resize', onWindowResize);
        console.log('初始化完成!');
    } catch (error) {
        console.error('初始化错误:', error);
    }
}

function createScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000011);
    scene.fog = new THREE.FogExp2(0x000011, 0.02);
    console.log('场景创建成功');
}

function createCamera() {
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 20;
    console.log('相机创建成功，位置:', camera.position);
}

function createRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    console.log('渲染器创建成功');
}

function createControls() {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 50;
    console.log('控制器创建成功');
}

function createLights() {
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x00ffff, 1, 100);
    pointLight1.position.set(10, 10, 10);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 1, 100);
    pointLight2.position.set(-10, -10, -10);
    scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(0xffff00, 0.5, 100);
    pointLight3.position.set(0, 15, 0);
    scene.add(pointLight3);
    
    console.log('光源创建成功');
}

function createStars() {
    const starsGeometry = new THREE.BufferGeometry();
    const starsMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.05,
        transparent: true,
        opacity: 0.8
    });

    const starsVertices = [];
    for (let i = 0; i < 500; i++) {
        const x = (Math.random() - 0.5) * 200;
        const y = (Math.random() - 0.5) * 200;
        const z = (Math.random() - 0.5) * 200;
        starsVertices.push(x, y, z);
    }

    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
    stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);
    console.log('星空背景创建成功');
}

function createParticleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

function createParticleSystem() {
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];
    
    particleData = [];
    
    const particleTexture = createParticleTexture();
    
    const material = new THREE.PointsMaterial({
        size: 0.25,
        map: particleTexture,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
    });
    
    const spiralArms = 4;
    const armSpread = 0.5;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const arm = i % spiralArms;
        const armAngle = (arm / spiralArms) * Math.PI * 2;
        const progress = Math.pow(Math.random(), 0.5) * 10;
        const spread = (Math.random() - 0.5) * armSpread * progress;
        
        const angle = armAngle + progress * 0.5 + spread;
        const radius = progress * 0.8;
        
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const z = (Math.random() - 0.5) * 2;
        
        positions.push(x, y, z);
        
        const value = Math.random();
        const distance = Math.sqrt(x * x + y * y + z * z);
        const maxDistance = 10;
        
        let color;
        if (colorMode === 'value') {
            color = getColorByValue(value);
        } else {
            color = getColorByPosition(distance, maxDistance);
        }
        
        colors.push(color.r, color.g, color.b);
        
        const size = 0.05 + value * 0.15;
        
        particleData.push({
            value: value,
            position: new THREE.Vector3(x, y, z),
            originalSize: size,
            distance: distance
        });
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
    console.log('粒子系统创建完成，粒子数量:', PARTICLE_COUNT);
}

function getColorByValue(value) {
    let r, g, b;
    
    if (value < 0.3) {
        const t = value / 0.3;
        r = 0;
        g = t * 0.8;
        b = 0.4 + t * 0.6;
    } else if (value < 0.7) {
        const t = (value - 0.3) / 0.4;
        r = t * 0.7;
        g = 0.8 - t * 0.4;
        b = 1 - t * 0.5;
    } else {
        const t = (value - 0.7) / 0.3;
        r = 0.7 + t * 0.3;
        g = 0.4 - t * 0.4;
        b = 0.5 - t * 0.3;
    }
    
    return { r, g, b };
}

function getColorByPosition(distance, maxDistance) {
    const t = Math.min(distance / maxDistance, 1);
    
    const centerColor = { r: 0, g: 1, b: 1 };
    const midColor = { r: 0.5, g: 0, b: 0.5 };
    const edgeColor = { r: 1, g: 0.5, b: 1 };
    
    let r, g, b;
    
    if (t < 0.5) {
        const localT = t * 2;
        r = centerColor.r + (midColor.r - centerColor.r) * localT;
        g = centerColor.g + (midColor.g - centerColor.g) * localT;
        b = centerColor.b + (midColor.b - centerColor.b) * localT;
    } else {
        const localT = (t - 0.5) * 2;
        r = midColor.r + (edgeColor.r - midColor.r) * localT;
        g = midColor.g + (edgeColor.g - midColor.g) * localT;
        b = midColor.b + (edgeColor.b - midColor.b) * localT;
    }
    
    return { r, g, b };
}

function setupRaycaster() {
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();
    
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('click', onClick);
    console.log('射线检测设置成功');
}

function onMouseMove(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function onClick(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(particleSystem);
    
    if (intersects.length > 0) {
        const particleIndex = intersects[0].index;
        showDataCard(particleIndex);
    }
}

function showDataCard(index) {
    const data = particleData[index];
    const card = document.getElementById('dataCard');
    const particleId = document.getElementById('particleId');
    const particleValue = document.getElementById('particleValue');
    const particlePosition = document.getElementById('particlePosition');
    
    particleId.textContent = `#${index}`;
    particleValue.textContent = `${Math.round(data.value * 100)}%`;
    particlePosition.textContent = `X: ${data.position.x.toFixed(2)} Y: ${data.position.y.toFixed(2)} Z: ${data.position.z.toFixed(2)}`;
    
    card.classList.add('active');
    
    setTimeout(() => {
        card.classList.remove('active');
    }, 3000);
}

function setupUI() {
    const rotateBtn = document.getElementById('rotateBtn');
    const colorModeBtn = document.getElementById('colorModeBtn');
    const resetBtn = document.getElementById('resetBtn');
    
    rotateBtn.addEventListener('click', () => {
        autoRotate = !autoRotate;
        rotateBtn.textContent = `自动旋转: ${autoRotate ? '开' : '关'}`;
        rotateBtn.classList.toggle('active');
    });
    
    colorModeBtn.addEventListener('click', () => {
        colorMode = colorMode === 'value' ? 'position' : 'value';
        colorModeBtn.textContent = `颜色模式: ${colorMode === 'value' ? '按值' : '按位置'}`;
        colorModeBtn.classList.toggle('active');
        updateParticleColors();
    });
    
    resetBtn.addEventListener('click', () => {
        controls.reset();
        camera.position.set(0, 0, 20);
    });
    
    console.log('UI设置成功');
}

function updateParticleColors() {
    const colors = particleSystem.geometry.attributes.color.array;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const data = particleData[i];
        let color;
        
        if (colorMode === 'value') {
            color = getColorByValue(data.value);
        } else {
            color = getColorByPosition(data.distance, 10);
        }
        
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }
    
    particleSystem.geometry.attributes.color.needsUpdate = true;
}

function animate() {
    requestAnimationFrame(animate);
    
    const delta = clock.getDelta();
    const time = clock.getElapsedTime();
    
    if (autoRotate) {
        particleSystem.rotation.y += delta * 0.1;
    }
    
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(particleSystem);
    
    const tooltip = document.getElementById('dataTooltip');
    const tooltipValue = document.getElementById('tooltipValue');
    
    if (intersects.length > 0) {
        const particleIndex = intersects[0].index;
        const data = particleData[particleIndex];
        
        if (hoveredParticle !== particleIndex) {
            if (hoveredParticle !== null) {
                const colors = particleSystem.geometry.attributes.color.array;
                let color;
                if (colorMode === 'value') {
                    color = getColorByValue(particleData[hoveredParticle].value);
                } else {
                    color = getColorByPosition(particleData[hoveredParticle].distance, 10);
                }
                colors[hoveredParticle * 3] = color.r;
                colors[hoveredParticle * 3 + 1] = color.g;
                colors[hoveredParticle * 3 + 2] = color.b;
                particleSystem.geometry.attributes.color.needsUpdate = true;
            }
            
            hoveredParticle = particleIndex;
            
            const colors = particleSystem.geometry.attributes.color.array;
            colors[particleIndex * 3] = 1;
            colors[particleIndex * 3 + 1] = 0.84;
            colors[particleIndex * 3 + 2] = 0;
            particleSystem.geometry.attributes.color.needsUpdate = true;
        }
        
        tooltipValue.textContent = `${Math.round(data.value * 100)}%`;
        tooltip.classList.add('active');
    } else {
        if (hoveredParticle !== null) {
            const colors = particleSystem.geometry.attributes.color.array;
            let color;
            if (colorMode === 'value') {
                color = getColorByValue(particleData[hoveredParticle].value);
            } else {
                color = getColorByPosition(particleData[hoveredParticle].distance, 10);
            }
            colors[hoveredParticle * 3] = color.r;
            colors[hoveredParticle * 3 + 1] = color.g;
            colors[hoveredParticle * 3 + 2] = color.b;
            particleSystem.geometry.attributes.color.needsUpdate = true;
            
            hoveredParticle = null;
        }
        
        tooltip.classList.remove('active');
    }
    
    controls.update();
    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

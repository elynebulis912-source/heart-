
import React, { useEffect, useRef, useState } from 'react';
import { loadAnimatedGifToCanvas } from './GifAnimator';
import { ThemeProps } from '../types';
import * as THREE from 'three';

// ═══ INTERFACES ═══
interface HeartData {
  rotSpeed: number;
  orbitSpeed: number;
  radius: number;
  theta: number;
  phi: number;
}

interface TextSpriteData {
  floatSpeed: number;
  rotationSpeed: number;
  orbitSpeed: number;
  orbitRadius: number;
  orbitTheta: number;
  orbitPhi: number;
}

interface MediaSpriteData {
  orbitSpeed: number;
  orbitRadius: number;
  orbitTheta: number;
  orbitPhi: number;
  floatSpeed: number;
}

interface PlanetData {
  name: string;
  message: string;
  distance: number;
  angle: number;
  speed: number;
  planet: THREE.Mesh;
  glow: THREE.Mesh;
  ring: THREE.Group;
}

// Data holder for animated items
interface AnimatedGifItem {
  texture: THREE.CanvasTexture;
  update: () => void;
}

const LoveUniverse: React.FC<ThemeProps> = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetData | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
    camera.position.set(0, 0, 1500);
    
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.replaceChildren(renderer.domElement);
    let isDisposed = false;
    let animationFrameId = 0;

    scene.background = new THREE.Color(0x0a0000);
    scene.fog = new THREE.FogExp2(0x1a0505, 0.0008);

    const mediaSprites: THREE.Sprite[] = [];
    const animatedGifItems: AnimatedGifItem[] = [];

    // ═══ CŒURS (25K optimisé) ═══
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0);
    heartShape.bezierCurveTo(0, -0.3, -0.5, -0.3, -0.5, 0);
    heartShape.bezierCurveTo(-0.5, 0.3, 0, 0.6, 0, 1);
    heartShape.bezierCurveTo(0, 0.6, 0.5, 0.3, 0.5, 0);
    heartShape.bezierCurveTo(0.5, -0.3, 0, -0.3, 0, 0);

    const heartGeometry = new THREE.ShapeGeometry(heartShape);
    const instancedHearts = new THREE.InstancedMesh(
      heartGeometry,
      new THREE.MeshBasicMaterial({ color: 0xff0044, transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
      25000
    );

    const dummy = new THREE.Object3D();
    const heartData: HeartData[] = [];
    for (let i = 0; i < 25000; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 300 + Math.random() * 1200;
      dummy.position.set(radius * Math.sin(phi) * Math.cos(theta), radius * Math.sin(phi) * Math.sin(theta), radius * Math.cos(phi));
      dummy.rotation.z = Math.random() * Math.PI * 2;
      const scale = Math.random() * 2 + 1;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      instancedHearts.setMatrixAt(i, dummy.matrix);
      const color = new THREE.Color(Math.random() > 0.7 ? 0xff1744 : Math.random() > 0.4 ? 0xff4081 : Math.random() > 0.2 ? 0xffffff : 0xff0066);
      instancedHearts.setColorAt(i, color);
      heartData.push({ rotSpeed: (Math.random() - 0.5) * 0.01, orbitSpeed: (Math.random() - 0.5) * 0.0002, radius, theta, phi });
    }
    scene.add(instancedHearts);

    // ═══ ÉTOILES ═══
    const starsGeo = new THREE.BufferGeometry();
    const starVerts = [];
    const starCols = [];
    for (let i = 0; i < 10000; i++) {
      starVerts.push((Math.random() - 0.5) * 3000, (Math.random() - 0.5) * 3000, (Math.random() - 0.5) * 3000);
      const c = new THREE.Color(Math.random() > 0.5 ? 0xffffff : 0xffccdd);
      starCols.push(c.r, c.g, c.b);
    }
    starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    starsGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCols, 3));
    const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 0.8 }));
    scene.add(stars);

    // ═══ PLANÈTES ═══
    const createPlanet = (size: number, color: number, distance: number, name: string, message: string): THREE.Group => {
        const group = new THREE.Group();
        const planet = new THREE.Mesh(new THREE.SphereGeometry(size, 64, 64), new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.5, shininess: 100 }));
        group.add(planet);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(size * 1.2, 32, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, side: THREE.BackSide }));
        group.add(glow);
        const ring = new THREE.Group();
        for (let i = 0; i < 100; i++) {
            const angle = (i / 100) * Math.PI * 2;
            const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
            p.position.set(Math.cos(angle) * size * 1.5, 0, Math.sin(angle) * size * 1.5);
            ring.add(p);
        }
        group.add(ring);
        (group.userData as PlanetData) = { name, message, distance, angle: Math.random() * Math.PI * 2, speed: 0.0003, planet, glow, ring };
        return group;
    };
    const planets = [
      createPlanet(20, 0xff0033, 200, 'Amour','Je t\'aime' ),
      createPlanet(24, 0xff1744, 300, 'Sagesse','Tu es ma paix' ),
      createPlanet(18, 0xff4081, 400, 'Tendresse','Plus doux qu\'un sucre'),
      createPlanet(22, 0xff69b4, 500, 'Envie' ,'J\'ai envie de toi'),
      createPlanet(21, 0xffb6c1, 600, 'Désir','Tu es mon fantasme le plus intime' )
    ];
    planets.forEach(p => scene.add(p));

    // ═══ LUMIÈRES ═══
    scene.add(new THREE.AmbientLight(0xff0033, 0.4));
    const light1 = new THREE.PointLight(0xff1744, 2, 1000);
    light1.position.set(100, 100, 100);
    scene.add(light1);
    const light2 = new THREE.PointLight(0xff69b4, 1.5, 1000);
    light2.position.set(-100, -100, -100);
    scene.add(light2);

    // ═══ MESSAGES ═══
    const messages = [
      "Je t'aime", "Mon cœur t'appartient", "Tu es mon univers", "À jamais toi", "Mon éternité", "Tu es ma vie", "Amour infini", "Mon âme sœur",
      "Pour toujours", "Mon trésor", "Ma raison d'être", "Mon souffle", "Tu es mon éternité", "Mon cœur bat pour toi", "Toi et moi, c'est pour toujours",
      "Je t'aime infiniment", "Mon amour n'a pas de limites", "Tu es ma raison de sourire", "Avec toi, tout est possible", "Tu es l'amour de ma vie", "Tu me rends heureuse",
      "Je t'aime profondément", "Tu es mon bonheur", "Mon âme t'appelle", "Tu es tout ce que je veux", "Je t'aimerai toujours", "Tu fais battre mon cœur",
      "Avec toi, je suis chez moi", "Tu es ma raison d'être", "Mon daddy d'amour", "Tu es mon paradis", "Ma safe place", "Mon Alter Ego", "Dama la beugue", "Sama khol",
      "Dama la nopp", "Yaw rekk", "Hubert Ilunga Kyungu je t'aime", "I love you", "Forever yours", "My heart", "Endless love", "You're my world", "Soulmate", "My everything",
      "Always", "My Sunshine", "My Heart Beats for You", "My One and Only", "You Complete Me", "You Are My Everything", "Together, Always", "You Light Up My Life", "My Soulmate",
      "I Cherish You", "You Are Loved", "My Heart Is Yours", "You Make Me Whole", "Eternally Yours", "My Destiny", "My master", "Te amo", "Mi amor", "Mi vida", "Para siempre",
      "Eres mi todo", "Ti amo", "Amore mio", "Per sempre", "Cuore mio", "Sei la mia vita", "أحبك", "حبيبي", "روحي", "عمري", "أنت كل شيء", "愛してる", "大好き", "永遠に", "運命",
      "あなたは私のすべて", "사랑해", "내 전부", "영원히", "소울메이트", "당신은 나의 모든 것", "Te amo", "Meu amor", "Minha vida", "Eternamente", "Você é tudo", "Ich liebe dich",
      "Mein Herz", "Für immer", "Seelenverwandt", "Du bist alles", "Я люблю тебя", "Моя любовь", "Навсегда", "Душа моя", "Ты всё для меня", "Aishiteru", "Daisuki", "Eien ni",
      "Unmei", "Anata wa watashi no subete", "sempai", "Seni seviyorum", "Aşkım", "Hayatım", "Sonsuza dek", "Sen benim her şeyimsin",
    ];
    const textSprites: THREE.Sprite[] = [];
    for (let i = 0; i < 500; i++) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        canvas.width = 512; canvas.height = 128;
        ctx.font = 'bold 50px Arial';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(messages[Math.floor(Math.random() * messages.length)], 256, 64);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.9 }));
        sprite.scale.set(100, 25, 1);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const radius = 400 + Math.random() * 1000;
        sprite.position.set(radius * Math.sin(phi) * Math.cos(theta), radius * Math.sin(phi) * Math.sin(theta), radius * Math.cos(phi));
        sprite.userData = { floatSpeed: (Math.random() - 0.5) * 0.3, rotationSpeed: (Math.random() - 0.5) * 0.01, orbitSpeed: (Math.random() - 0.5) * 0.0005, orbitRadius: radius, orbitTheta: theta, orbitPhi: phi } as TextSpriteData;
        scene.add(sprite);
        textSprites.push(sprite);
    }
    
    // ═══ DYNAMIC GIF LOADER ═══
    const publicGifs = [
      '/7.gif', '/gif b.gif', '/gif.gif', '/gif1.gif', '/gif10.gif', '/gif11.gif', '/gif12.gif', '/gif13.gif', '/gif15.gif', '/gif16.gif', 
      '/gif17.gif', '/gif18.gif', '/gif2.gif', '/gif20.gif', '/gif3.gif', '/gif4.gif', '/gif5.gif', '/gif6.gif', '/gif7.gif', '/gif8.gif', '/gif9.gif'
    ];

    const createAnimatedGifSprite = (url: string) => {
        loadAnimatedGifToCanvas(url)
            .then(({ canvas, update }) => {
          if (isDisposed) return;
                const texture = new THREE.CanvasTexture(canvas);
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;
                texture.format = THREE.RGBAFormat;
                animatedGifItems.push({ texture, update });

                const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.95 });
                const sprite = new THREE.Sprite(mat);
                const size = 30 + Math.random() * 90;
                sprite.scale.set(size, size, 1);

                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const radius = 350 + Math.random() * 1100;
                
                sprite.position.set(radius * Math.sin(phi) * Math.cos(theta), radius * Math.sin(phi) * Math.sin(theta), radius * Math.cos(phi));
                sprite.userData = { orbitSpeed: (Math.random() - 0.5) * 0.0004, orbitRadius: radius, orbitTheta: theta, orbitPhi: phi, floatSpeed: (Math.random() - 0.5) * 0.12 } as MediaSpriteData;
                
                scene.add(sprite);
                mediaSprites.push(sprite);
            })
            .catch(() => { /* Ignore GIFs that fail to load */ });
    };

    publicGifs.forEach(createAnimatedGifSprite);

    // ═══ INTERACTION ═══
    let mouseX = 0, mouseY = 0;
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const keyPressed: Record<string, boolean> = {};

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
      mouse.set(mouseX, mouseY);
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(planets.map(p => (p.userData as PlanetData).planet));
      setHoveredPlanet(intersects.length > 0 ? (intersects[0].object.parent?.userData as PlanetData) : null);
    };
    const onClick = (e: MouseEvent) => {
      if (e.target !== renderer.domElement) return;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(planets.map(p => (p.userData as PlanetData).planet));
      if (intersects.length > 0) {
        const planetData = intersects[0].object.parent?.userData as PlanetData;
        alert(`${planetData.name}\n\n"${planetData.message}"`);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => { keyPressed[e.key.toLowerCase()] = true; };
    const onKeyUp = (e: KeyboardEvent) => { keyPressed[e.key.toLowerCase()] = false; };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ═══ ANIMATION ═══
    const animate = () => {
      if (isDisposed) return;
      animationFrameId = requestAnimationFrame(animate);
      
      // Update animated GIFs
      animatedGifItems.forEach(item => {
        item.update();
        item.texture.needsUpdate = true;
      });

      // Update hearts
      heartData.forEach((data, i) => {
        data.theta += data.orbitSpeed;
        dummy.position.set(data.radius * Math.sin(data.phi) * Math.cos(data.theta), data.radius * Math.sin(data.phi) * Math.sin(data.theta), data.radius * Math.cos(data.phi));
        dummy.rotation.z += data.rotSpeed;
        dummy.updateMatrix();
        instancedHearts.setMatrixAt(i, dummy.matrix);
      });
      instancedHearts.instanceMatrix.needsUpdate = true;

      // Update planets
      planets.forEach(p => {
        const pData = p.userData as PlanetData;
        pData.angle += pData.speed;
        p.position.set(Math.cos(pData.angle) * pData.distance, 0, Math.sin(pData.angle) * pData.distance);
        pData.planet.rotation.y += 0.005;
        pData.glow.rotation.y -= 0.003;
        pData.ring.rotation.y += 0.02;
      });

      // Update text and media sprites
      [...textSprites, ...mediaSprites].forEach(s => {
        const sData = s.userData as TextSpriteData | MediaSpriteData;
        sData.orbitTheta += sData.orbitSpeed;
        const x = sData.orbitRadius * Math.sin(sData.orbitPhi) * Math.cos(sData.orbitTheta);
        const y = sData.orbitRadius * Math.sin(sData.orbitPhi) * Math.sin(sData.orbitTheta);
        const z = sData.orbitRadius * Math.cos(sData.orbitPhi);
        s.position.set(x, y, z);
      });
      
      // Update camera
      const moveSpeed = 10;
      if (keyPressed['z'] || keyPressed['arrowup']) camera.position.z -= moveSpeed;
      if (keyPressed['s'] || keyPressed['arrowdown']) camera.position.z += moveSpeed;
      if (keyPressed['q'] || keyPressed['arrowleft']) camera.position.x -= moveSpeed;
      if (keyPressed['d'] || keyPressed['arrowright']) camera.position.x += moveSpeed;
      if (keyPressed[' ']) camera.position.y += moveSpeed;
      if (keyPressed['shift']) camera.position.y -= moveSpeed;
      camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.008);
      const targetX = mouseX * 50;
      const targetY = mouseY * 50;
      camera.position.x += (targetX - camera.position.x) * 0.02;
      camera.position.y += (targetY - camera.position.y) * 0.02;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', handleResize);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => {
            if ('map' in material && material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-black">
      <div ref={mountRef} className="fixed inset-0 z-0" />
      {hoveredPlanet && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10 animate-fadeIn">
          <div className="bg-gradient-to-r from-red-600/90 to-pink-600/90 backdrop-blur-xl px-8 py-4 rounded-full border-2 border-white/30 shadow-2xl">
            <p className="text-2xl font-bold text-white">{hoveredPlanet.name}</p>
            <p className="text-white/90 text-center italic">"{hoveredPlanet.message}"</p>
          </div>
        </div>
      )}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-white/60 text-sm pointer-events-none text-center">
        <p className="text-xs mt-1"></p>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translate(-50%, 10px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
      `}</style>
    </div>
  );
};

export default LoveUniverse;

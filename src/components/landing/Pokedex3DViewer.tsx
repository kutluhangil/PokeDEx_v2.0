import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Volume2,
  ExternalLink,
  Box,
  Cpu,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { cryUrl, getTypeColor } from "@/lib/pokemon";
import { sfx } from "@/lib/sfx";
import TypePixelIcon from "@/components/ui/TypePixelIcon";

type ViewerMode = "hd" | "pixel" | "sketchfab";

const MODEL_PATHS: Record<Exclude<ViewerMode, "sketchfab">, string> = {
  hd: "/models/pokedex-hd.glb",
  pixel: "/models/pokedex-pixel.glb",
};

const SKETCHFAB_EMBED_URL =
  "https://sketchfab.com/models/4dd7c1b4a2bf4c3cad4fbe1843683d0c/embed?autostart=1&transparent=1&ui_theme=dark&ui_hint=0&dnt=1";

interface ShowcaseMon {
  id: number;
  name: string;
  types: string[];
  tag: string;
}

const SCREEN_ROSTER: ShowcaseMon[] = [
  { id: 25, name: "pikachu", types: ["electric"], tag: "KANTO ICON" },
  { id: 6, name: "charizard", types: ["fire", "flying"], tag: "FLAME ACE" },
  { id: 150, name: "mewtwo", types: ["psychic"], tag: "GENETIC EX" },
  { id: 384, name: "rayquaza", types: ["dragon", "flying"], tag: "SKY HIGH" },
  { id: 94, name: "gengar", types: ["ghost", "poison"], tag: "SHADOW" },
  { id: 249, name: "lugia", types: ["psychic", "flying"], tag: "SILVER SEA" },
  { id: 448, name: "lucario", types: ["fighting", "steel"], tag: "AURA WAVE" },
  { id: 1007, name: "koraidon", types: ["fighting", "dragon"], tag: "APEX PALDEA" },
];

const animatedUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${id}.gif`;

const fallbackSpriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

function disposeObject(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((mat) => {
        Object.values(mat).forEach((val) => {
          if (val && typeof val === "object" && "isTexture" in val) {
            (val as THREE.Texture).dispose();
          }
        });
        mat.dispose();
      });
    }
  });
}

export default function Pokedex3DViewer() {
  const { t } = useTranslation();
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ViewerMode>("hd");
  const [autoSpin, setAutoSpin] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isModelReady, setIsModelReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [monIndex, setMonIndex] = useState(0);

  const controlsRef = useRef<OrbitControls | null>(null);
  const currentMon = SCREEN_ROSTER[monIndex];
  const primaryColor = getTypeColor(currentMon.types[0]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
  }, [autoSpin]);

  useEffect(() => {
    if (mode === "sketchfab") return;
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    setIsModelReady(false);
    setLoadingProgress(0);
    setWebglFailed(false);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 480, container.clientHeight || 420);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(1.85, 1.15, 2.7);

    // Key, rim & under-holo lights
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, 2, -3);
    scene.add(rimLight);

    const redPulseLight = new THREE.PointLight(0xff3b30, 1.5, 8);
    redPulseLight.position.set(-1.5, 1.8, 2.2);
    scene.add(redPulseLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = autoSpin;
    controls.autoRotateSpeed = 1.8;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.72;
    controlsRef.current = controls;

    // Subtle holographic ring base beneath the 3D device
    const ringGeo = new THREE.RingGeometry(0.95, 1.03, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(ringGeo, ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = -0.82;
    scene.add(baseRing);

    const innerRingGeo = new THREE.RingGeometry(0.68, 0.72, 48);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = -0.81;
    scene.add(innerRing);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    let loadedRoot: THREE.Object3D | null = null;
    const loader = new GLTFLoader();
    loader.load(
      MODEL_PATHS[mode],
      (gltf) => {
        if (cancelled) {
          disposeObject(gltf.scene);
          return;
        }
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxAxis = Math.max(size.x, size.y, size.z) || 1;
        const scale = 1.65 / maxAxis;
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -center.y * scale + 0.04, -center.z * scale);

        modelPivot.add(root);
        loadedRoot = root;
        setIsModelReady(true);
      },
      (evt) => {
        if (evt.total > 0) {
          setLoadingProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
      () => {
        if (!cancelled) setWebglFailed(true);
      }
    );

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const elapsed = clock.getElapsedTime();
      modelPivot.position.y = Math.sin(elapsed * 1.6) * 0.06;
      ringMat.opacity = 0.3 + Math.sin(elapsed * 2.4) * 0.16;
      innerRingMat.opacity = 0.35 + Math.cos(elapsed * 2.4) * 0.16;
      controls.update();
      renderer.render(scene, camera);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      controlsRef.current = null;
      if (loadedRoot) disposeObject(loadedRoot);
      ringGeo.dispose();
      ringMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // autoSpin is synced via dedicated ref effect without tearing down the WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const stepMon = (dir: -1 | 1) => {
    const next = (monIndex + dir + SCREEN_ROSTER.length) % SCREEN_ROSTER.length;
    setMonIndex(next);
    sfx.playCry(cryUrl(SCREEN_ROSTER[next].id));
  };

  return (
    <div className="relative w-full rounded-2xl border border-primary/35 bg-card/65 backdrop-blur-xl overflow-hidden shadow-[0_0_50px_hsl(var(--primary)/0.18)]">
      {/* Pokédex top hardware bezel bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/50 bg-background/55">
        <div className="flex items-center gap-2.5">
          {/* Glowing Kanto blue lens */}
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-white/80 bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.85)]">
            <span className="h-2 w-2 rounded-full bg-white/90 -translate-x-0.5 -translate-y-0.5" />
          </span>
          {/* Tri-LED array */}
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          </div>
          <span className="font-pixel text-[8px] text-muted-foreground hidden sm:inline ml-1 tracking-wider">
            DEX-3D UNIT
          </span>
        </div>

        {/* 3-Mode Model Switcher */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              sfx.select();
              setMode("hd");
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-pixel text-[7px] border transition-colors ${
              mode === "hd"
                ? "bg-primary/20 border-primary text-primary"
                : "bg-muted/30 border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Box className="w-3 h-3" />
            <span>3D PBR</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.select();
              setMode("pixel");
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-pixel text-[7px] border transition-colors ${
              mode === "pixel"
                ? "bg-accent/20 border-accent text-accent"
                : "bg-muted/30 border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Cpu className="w-3 h-3" />
            <span>VOXEL</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.select();
              setMode("sketchfab");
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-pixel text-[7px] border transition-colors ${
              mode === "sketchfab"
                ? "bg-secondary/20 border-secondary text-secondary"
                : "bg-muted/30 border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>BEA2B</span>
          </button>
          {mode !== "sketchfab" && (
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              title={t("landing.viewer_spin")}
              aria-label={t("landing.viewer_spin")}
              className={`p-1.5 rounded-md border transition-colors ${
                autoSpin
                  ? "border-pixel-green/50 bg-pixel-green/15 text-pixel-green"
                  : "border-border/50 bg-muted/30 text-muted-foreground"
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${autoSpin ? "animate-spin" : ""}`} style={{ animationDuration: "5s" }} />
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div className="relative h-[320px] sm:h-[370px] w-full bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.14),transparent_70%)]">
        {/* Subtle holographic grid */}
        <div className="absolute inset-0 pixel-grid-bg opacity-15 pointer-events-none" />

        {mode === "sketchfab" ? (
          <iframe
            title="Bea2b 3D Pokedex"
            src={SKETCHFAB_EMBED_URL}
            allow="autoplay; fullscreen; xr-spatial-tracking"
            className="relative z-10 w-full h-full border-0"
          />
        ) : webglFailed ? (
          <div className="relative z-10 h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <img
              src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${currentMon.id}.png`}
              alt={currentMon.name}
              className="w-40 h-40 object-contain drop-shadow-[0_0_24px_hsl(var(--primary)/0.6)]"
            />
            <span className="font-pixel text-[8px] text-muted-foreground">
              {t("landing.viewer_drag")}
            </span>
          </div>
        ) : (
          <>
            <div ref={mountRef} className="relative z-10 w-full h-full cursor-grab active:cursor-grabbing" />
            {!isModelReady && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/60 backdrop-blur-sm pointer-events-none">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="font-pixel text-[8px] text-muted-foreground">
                  {t("landing.viewer_loading")} {loadingProgress > 0 ? `${loadingProgress}%` : ""}
                </span>
              </div>
            )}
            <div className="pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-background/70 border border-border/50 backdrop-blur-sm">
              <span className="font-pixel text-[6.5px] text-muted-foreground tracking-wider">
                {t("landing.viewer_drag")}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Interactive Mini Pokédex Live Screen Dock */}
      <div className="relative z-20 border-t border-border/50 bg-background/75 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {/* Miniature LED CRT screen */}
          <div
            className="w-14 h-14 rounded-lg border flex items-center justify-center shrink-0 relative overflow-hidden bg-background/90"
            style={{
              borderColor: `hsl(${primaryColor} / 0.6)`,
              boxShadow: `inset 0 0 14px hsl(${primaryColor} / 0.25)`,
            }}
          >
            <img
              key={currentMon.id}
              src={animatedUrl(currentMon.id)}
              alt={currentMon.name}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.src !== fallbackSpriteUrl(currentMon.id)) {
                  img.src = fallbackSpriteUrl(currentMon.id);
                }
              }}
              className="w-11 h-11 object-contain"
              style={{ imageRendering: "pixelated" }}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[8px] text-muted-foreground">
                #{String(currentMon.id).padStart(4, "0")}
              </span>
              <span
                className="font-pixel text-[6.5px] px-1.5 py-0.5 rounded bg-muted/60 text-foreground/80"
              >
                {currentMon.tag}
              </span>
            </div>
            <div className="font-pixel text-xs text-foreground capitalize truncate mt-0.5">
              {currentMon.name}
            </div>
            <div className="flex items-center gap-1 mt-1">
              {currentMon.types.map((tp) => {
                const col = getTypeColor(tp);
                return (
                  <span
                    key={tp}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-pixel text-[6px] uppercase"
                    style={{
                      backgroundColor: `hsl(${col} / 0.2)`,
                      color: `hsl(${col})`,
                      border: `1px solid hsl(${col} / 0.45)`,
                    }}
                  >
                    <TypePixelIcon type={tp} className="w-2 h-2" glow={false} />
                    {tp}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* D-Pad + Cry + Inspect */}
        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={() => stepMon(-1)}
            aria-label="Previous featured Pokémon"
            className="p-2 rounded-lg border border-border/60 bg-muted/40 hover:bg-muted text-foreground transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sfx.playCry(cryUrl(currentMon.id))}
            title={t("lab.play_cry")}
            aria-label={t("lab.play_cry")}
            className="p-2 rounded-lg border border-accent/50 bg-accent/15 hover:bg-accent/30 text-accent transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepMon(1)}
            aria-label="Next featured Pokémon"
            className="p-2 rounded-lg border border-border/60 bg-muted/40 hover:bg-muted text-foreground transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <Link
            to={`/pokemon/${currentMon.id}`}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground font-pixel text-[7px] hover:opacity-90 transition-opacity ml-1"
          >
            <span>{t("landing.viewer_inspect")}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

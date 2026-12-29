<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const props = withDefaults(
  defineProps<{
    initialModel?: 'toa_a' | 'toa_b' | 'toa_c'
    height?: string
    showSwitcher?: boolean
  }>(),
  {
    initialModel: 'toa_a',
    height: '400px',
    showSwitcher: true,
  },
)

interface ModelOption {
  id: 'toa_a' | 'toa_b' | 'toa_c'
  label: string
  url: string
}

const models: ModelOption[] = [
  { id: 'toa_a', label: 'Tòa A', url: '/models/toa_a.glb' },
  { id: 'toa_b', label: 'Tòa B', url: '/models/toa_b.glb' },
  { id: 'toa_c', label: 'Tòa C', url: '/models/toa_c.glb' },
]

const activeId = ref<'toa_a' | 'toa_b' | 'toa_c'>(props.initialModel)
const loading = ref(true)
const containerRef = ref<HTMLElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let currentGroup: THREE.Object3D | null = null
let radarSweepMesh: THREE.Mesh | null = null
let outerPulseRing: THREE.Mesh | null = null
let rafId = 0
let loader: GLTFLoader | null = null

const BASE_Y = -0.34

function loadBuilding(id: 'toa_a' | 'toa_b' | 'toa_c') {
  if (!scene || !loader) return
  activeId.value = id
  loading.value = true
  const target = models.find((m) => m.id === id) ?? models[0]

  if (currentGroup) {
    scene.remove(currentGroup)
    currentGroup = null
  }

  loader.load(
    target.url,
    (gltf) => {
      if (!scene) return
      const root = gltf.scene
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z, 0.001)
      const scale = 4.15 / maxDim

      root.scale.setScalar(scale)
      root.position.set(
        -center.x * scale,
        -box.min.y * scale + BASE_Y,
        -center.z * scale,
      )

      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh
          mesh.castShadow = true
          mesh.receiveShadow = true
        }
      })

      currentGroup = root
      scene.add(root)
      loading.value = false
    },
    undefined,
    () => {
      loading.value = false
    },
  )
}

onMounted(() => {
  const el = containerRef.value
  if (!el) return

  scene = new THREE.Scene()
  const w = el.clientWidth || 560
  const h = el.clientHeight || 400

  camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100)
  // Pulled back ~15% so the entire building fits cleanly inside the frame with side margins
  camera.position.set(4.12, 1.98, 4.78)

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(w, h)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  el.appendChild(renderer.domElement)

  // 1. Neutral White Studio Ambient & Key Light (preserves true architectural colors)
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.96)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.65)
  keyLight.position.set(5.4, 7.8, 4.8)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 24
  keyLight.shadow.camera.left = -3.6
  keyLight.shadow.camera.right = 3.6
  keyLight.shadow.camera.top = 3.6
  keyLight.shadow.camera.bottom = -3.6
  keyLight.shadow.bias = -0.0008
  scene.add(keyLight)

  // 2. Subtle Warm Golden Accents near entrance & golden dome
  const warmEntrance = new THREE.PointLight(0xffd28a, 1.35, 4.8, 1.7)
  warmEntrance.position.set(0.0, BASE_Y + 0.55, 0.75)
  scene.add(warmEntrance)

  const warmDome = new THREE.PointLight(0xffcb77, 0.9, 3.8, 1.6)
  warmDome.position.set(0.3, BASE_Y + 1.55, 0.4)
  scene.add(warmDome)

  // 3. Restrained Cyan Rim Light strictly on rear silhouette edge
  const rimLight = new THREE.DirectionalLight(0x00e5ff, 0.82)
  rimLight.position.set(-6.0, 3.2, -5.5)
  scene.add(rimLight)

  // 4. Sci-Fi Glowing Cyan Radar Pedestal
  const shadowBase = new THREE.Mesh(
    new THREE.CircleGeometry(2.52, 84),
    new THREE.MeshStandardMaterial({
      color: 0x06101d,
      roughness: 0.86,
      metalness: 0.14,
      transparent: true,
      opacity: 0.88,
    }),
  )
  shadowBase.rotation.x = -Math.PI / 2
  shadowBase.position.y = BASE_Y - 0.016
  shadowBase.receiveShadow = true
  scene.add(shadowBase)

  const polarGrid = new THREE.PolarGridHelper(2.48, 16, 4, 80, 0x00e5ff, 0x0e3a5c)
  polarGrid.position.y = BASE_Y - 0.01
  const gridMat = polarGrid.material as THREE.Material
  gridMat.transparent = true
  gridMat.opacity = 0.24
  scene.add(polarGrid)

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.46, 2.52, 112),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.56,
    }),
  )
  outerRing.rotation.x = -Math.PI / 2
  outerRing.position.y = BASE_Y - 0.006
  scene.add(outerRing)

  outerPulseRing = new THREE.Mesh(
    new THREE.RingGeometry(2.55, 2.7, 96),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
    }),
  )
  outerPulseRing.rotation.x = -Math.PI / 2
  outerPulseRing.position.y = BASE_Y - 0.008
  scene.add(outerPulseRing)

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.64, 1.67, 96),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.26,
    }),
  )
  innerRing.rotation.x = -Math.PI / 2
  innerRing.position.y = BASE_Y - 0.004
  scene.add(innerRing)

  const sweepGeo = new THREE.CircleGeometry(2.45, 48, 0, Math.PI / 3.8)
  const sweepMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.1,
  })
  radarSweepMesh = new THREE.Mesh(sweepGeo, sweepMat)
  radarSweepMesh.rotation.x = -Math.PI / 2
  radarSweepMesh.position.y = BASE_Y - 0.003
  scene.add(radarSweepMesh)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 0.14, 0)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.enablePan = false
  controls.autoRotate = true
  controls.autoRotateSpeed = 0.92
  controls.minDistance = 2.8
  controls.maxDistance = 8.5
  controls.maxPolarAngle = Math.PI / 2.08

  loader = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
  loader.setDRACOLoader(draco)
  loader.setMeshoptDecoder(MeshoptDecoder)

  loadBuilding(activeId.value)

  const clock = new THREE.Clock()
  const animate = () => {
    rafId = requestAnimationFrame(animate)
    const t = clock.getElapsedTime()
    if (radarSweepMesh) {
      radarSweepMesh.rotation.z = -t * 0.55
    }
    if (outerPulseRing) {
      const mat = outerPulseRing.material as THREE.MeshBasicMaterial
      mat.opacity = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(t * 2.1))
    }
    controls?.update()
    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }
  animate()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  controls?.dispose()
  renderer?.dispose()
})
</script>

<template>
  <div class="campus-3d-stage hud-frame relative w-full rounded-3xl overflow-hidden bg-[#07101C]/78 backdrop-blur-md border border-[#00E5FF]/24 shadow-[0_32px_96px_-18px_rgba(0,0,0,0.95),0_0_40px_-14px_rgba(0,229,255,0.2),inset_0_1px_0_rgba(0,229,255,0.22)]">
    <!-- 4 Subtle HUD Corner Crosshairs (+) -->
    <span class="hud-plus top-2 left-2.5" aria-hidden="true">+</span>
    <span class="hud-plus top-2 right-2.5" aria-hidden="true">+</span>
    <span class="hud-plus bottom-2 left-2.5" aria-hidden="true">+</span>
    <span class="hud-plus bottom-2 right-2.5" aria-hidden="true">+</span>

    <!-- Subtle inner coordinate wireframe grid -->
    <div
      class="pointer-events-none absolute inset-0 opacity-28"
      style="background-image: linear-gradient(to right, rgba(0,229,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,229,255,0.08) 1px, transparent 1px); background-size: 28px 28px;"
    />

    <!-- Backlit Subtle Cyan Radial Aura behind model -->
    <div
      class="pointer-events-none absolute inset-0"
      style="background: radial-gradient(circle at 50% 48%, rgba(0,229,255,0.2) 0%, rgba(0,229,255,0.06) 36%, transparent 66%);"
    />

    <!-- Live WebGL Canvas -->
    <div
      ref="containerRef"
      class="relative z-10 w-full cursor-grab active:cursor-grabbing"
      :style="{ height: props.height }"
    />

    <!-- Top Live 3D HUD Status Badge + Leader Line -->
    <div class="pointer-events-none absolute top-3.5 left-6 z-20 flex items-center gap-2">
      <div class="flex items-center gap-2 px-3 py-1 rounded-full bg-[#060E18]/78 backdrop-blur-md border border-[#00E5FF]/28 text-[10px] font-bold tracking-wider uppercase text-cyan-100 shadow-[0_0_16px_rgba(0,229,255,0.16)]">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
        <span>Live WebGL 3D · Kéo xoay 360°</span>
      </div>
      <span class="hidden sm:block w-8 h-px bg-gradient-to-r from-[#00E5FF]/45 to-transparent" />
    </div>

    <!-- Top-Right Coordinate Readout -->
    <div class="pointer-events-none absolute top-4 right-6 z-20 text-[9.5px] font-mono tracking-wider text-cyan-300/60">
      10.8045°N · 106.7168°E
    </div>

    <!-- Loading Indicator -->
    <div
      v-if="loading"
      class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#060D16]/45 backdrop-blur-xs text-xs font-semibold text-cyan-200"
    >
      Đang tải mô hình 3D UTH...
    </div>

    <!-- Clean Frosted Glass Model Switcher Pills (Tòa A | Tòa B | Tòa C) -->
    <div
      v-if="props.showSwitcher"
      class="absolute bottom-3.5 left-5 z-20"
    >
      <div class="inline-flex items-center gap-1 p-1 rounded-full bg-[#060E18]/78 backdrop-blur-xl border border-white/14 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
        <button
          v-for="m in models"
          :key="m.id"
          type="button"
          @click="loadBuilding(m.id)"
          class="px-3.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border"
          :class="
            activeId === m.id
              ? 'bg-[#00E5FF]/18 text-white border-[#00E5FF]/75 shadow-[0_0_16px_rgba(0,229,255,0.35),inset_0_1px_0_rgba(255,255,255,0.25)]'
              : 'bg-transparent text-slate-300 border-transparent hover:text-white hover:bg-white/8'
          "
        >
          {{ m.label }}
        </button>
      </div>
    </div>
  </div>
</template>

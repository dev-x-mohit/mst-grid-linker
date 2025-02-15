// MST Grid Linker — Core Algorithms, Audio Synthesizer, and 60fps Blueprint CAD Renderer

/**
 * Disjoint Set Union (Union-Find) with Path Compression & Union by Rank
 */
class DisjointSet {
  constructor(size) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
    this.components = size;
  }

  find(x) {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]); // Path compression
    }
    return this.parent[x];
  }

  connected(a, b) {
    return this.find(a) === this.find(b);
  }

  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

    if (this.rank[rootA] < this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] > this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] += 1;
    }
    this.components -= 1;
    return true;
  }
}

/**
 * Web Audio API Procedural Sound Synthesizer (Zero external assets)
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.09, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playConnect() {
    this.playTone(520, 0.07, 'triangle', 0.09, 0);
    this.playTone(780, 0.09, 'sine', 0.07, 0.04);
  }

  playDisconnect() {
    this.playTone(440, 0.06, 'sine', 0.07, 0);
    this.playTone(280, 0.09, 'triangle', 0.07, 0.03);
  }

  playCycleWarning() {
    this.playTone(190, 0.14, 'sawtooth', 0.07, 0);
    this.playTone(155, 0.16, 'sawtooth', 0.06, 0.08);
  }

  playStep(accepted) {
    if (accepted) {
      this.playTone(660, 0.08, 'sine', 0.07, 0);
    } else {
      this.playTone(240, 0.08, 'square', 0.04, 0);
    }
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => this.playTone(f, 0.22, 'triangle', 0.08, idx * 0.07));
  }
}

/**
 * Difficulty Presets
 */
const DIFFICULTIES = {
  easy: { label: 'EASY', nodes: 6, extraEdges: 4 },
  medium: { label: 'MED', nodes: 9, extraEdges: 8 },
  hard: { label: 'HARD', nodes: 13, extraEdges: 14 },
  expert: { label: 'EXPERT', nodes: 18, extraEdges: 21 },
};

/**
 * Main Game Controller
 */
class MSTGridLinker {
  constructor() {
    this.canvas = document.getElementById('grid-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.sound = new SoundEngine();

    // State
    this.difficulty = 'medium';
    this.algorithm = 'kruskal'; // 'kruskal' | 'prim'
    this.nodes = [];
    this.edges = []; // All candidate edges: { id, u, v, weight, key }
    this.playerEdgeIds = new Set();
    this.optimalEdgeIds = new Set();
    this.optimalCost = 0;
    this.showOptimalOverlay = false;

    // Solver / Animation State
    this.solverSteps = [];
    this.solverIndex = 0;
    this.solverTimer = null;
    this.isAutoSolving = false;
    this.highlightedEdgeId = null;
    this.rejectedEdgeIds = new Set();

    // Interaction State
    this.hoveredNodeId = null;
    this.hoveredEdgeId = null;
    this.selectedNodeId = null; // For click-to-link or keyboard
    this.keyboardCursorId = 0;
    this.isDragging = false;
    this.dragPos = { x: 0, y: 0 };
    this.liveCyclePreview = null; // { u, v } if hovered/dragged link creates cycle

    // Visual Particles & Pulse
    this.particles = [];
    this.time = 0;

    // DOM References
    this.dom = {
      statusDot: document.getElementById('status-dot'),
      statusText: document.getElementById('status-text'),
      cycleBadge: document.getElementById('cycle-warning-badge'),
      cycleDetail: document.getElementById('cycle-warning-detail'),
      victoryOverlay: document.getElementById('victory-overlay'),
      victorySub: document.getElementById('victory-sub'),
      gridLevelTag: document.getElementById('grid-level-tag'),
      playerCost: document.getElementById('metric-player-cost'),
      optimalCost: document.getElementById('metric-optimal-cost'),
      edgesMetric: document.getElementById('metric-edges'),
      componentsMetric: document.getElementById('metric-components'),
      cyclesMetric: document.getElementById('metric-cycles'),
      deltaMetric: document.getElementById('metric-delta'),
      algoBadge: document.getElementById('telemetry-algo-badge'),
      stepInfo: document.getElementById('telemetry-step-info'),
      telemetryLog: document.getElementById('telemetry-log'),
      btnNewGrid: document.getElementById('btn-new-grid'),
      btnReset: document.getElementById('btn-reset'),
      btnStep: document.getElementById('btn-step'),
      btnAutoSolve: document.getElementById('btn-auto-solve'),
      btnToggleMst: document.getElementById('btn-toggle-mst'),
      btnMute: document.getElementById('btn-mute'),
      iconSoundOn: document.getElementById('icon-sound-on'),
      iconSoundOff: document.getElementById('icon-sound-off'),
    };

    this.bindEvents();
    this.resizeCanvas();
    this.generatePuzzle();
    this.startLoop();
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resizeCanvas());

    // Difficulty buttons
    document.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setDifficulty(btn.dataset.difficulty);
      });
    });

    // Algorithm buttons
    document.querySelectorAll('.algo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setAlgorithm(btn.dataset.algo);
      });
    });

    this.dom.btnNewGrid.addEventListener('click', () => this.generatePuzzle());
    this.dom.btnReset.addEventListener('click', () => this.resetPlayerGrid());
    this.dom.btnStep.addEventListener('click', () => this.stepSolver());
    this.dom.btnAutoSolve.addEventListener('click', () => this.toggleAutoSolve());
    this.dom.btnToggleMst.addEventListener('click', () => {
      this.showOptimalOverlay = !this.showOptimalOverlay;
      this.dom.btnToggleMst.textContent = this.showOptimalOverlay
        ? 'Hide Optimal MST Overlay'
        : 'Show Optimal MST Overlay';
    });

    this.dom.btnMute.addEventListener('click', () => this.toggleMute());

    // Canvas Mouse / Pointer Events
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.isDragging) {
        this.hoveredNodeId = null;
        this.hoveredEdgeId = null;
        this.liveCyclePreview = null;
      }
    });

    // Keyboard Controls
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
  }

  resizeCanvas() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(320, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewWidth = rect.width;
    this.viewHeight = rect.height;

    if (this.nodes.length > 0) {
      this.layoutNodesFromNormalized();
    }
  }

  setDifficulty(diff) {
    if (!DIFFICULTIES[diff] || this.difficulty === diff) return;
    this.difficulty = diff;
    document.querySelectorAll('.diff-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.difficulty === diff);
    });
    this.generatePuzzle();
  }

  setAlgorithm(algo) {
    if (this.algorithm === algo) return;
    this.algorithm = algo;
    document.querySelectorAll('.algo-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.algo === algo);
    });
    this.dom.algoBadge.textContent = algo === 'kruskal' ? 'KRUSKAL + DSU' : 'PRIM FRONTIER';
    this.stopAutoSolve();
    this.prepareSolverSteps();
    this.logTelemetry(`Switched solver to ${algo.toUpperCase()} MST.`, 'info');
  }

  toggleMute() {
    this.sound.muted = !this.sound.muted;
    this.dom.iconSoundOn.classList.toggle('hidden', this.sound.muted);
    this.dom.iconSoundOff.classList.toggle('hidden', !this.sound.muted);
  }

  /**
   * Procedural Planar-Friendly Power Grid Generator
   */
  generatePuzzle() {
    this.stopAutoSolve();
    const cfg = DIFFICULTIES[this.difficulty];
    const n = cfg.nodes;
    this.nodes = [];
    this.edges = [];
    this.playerEdgeIds.clear();
    this.rejectedEdgeIds.clear();
    this.selectedNodeId = null;
    this.hoveredNodeId = null;
    this.hoveredEdgeId = null;
    this.liveCyclePreview = null;
    this.showOptimalOverlay = false;
    this.dom.btnToggleMst.textContent = 'Show Optimal MST Overlay';
    this.dom.victoryOverlay.classList.add('hidden');

    // Generate well-spaced normalized coordinates [0.1..0.9]
    const minDist = this.difficulty === 'expert' ? 0.14 : this.difficulty === 'hard' ? 0.17 : 0.21;
    for (let i = 0; i < n; i++) {
      let nx = 0.5;
      let ny = 0.5;
      let attempts = 0;
      while (attempts < 200) {
        nx = 0.1 + Math.random() * 0.8;
        ny = 0.12 + Math.random() * 0.74;
        const ok = this.nodes.every((node) => Math.hypot(node.nx - nx, node.ny - ny) >= minDist);
        if (ok) break;
        attempts++;
      }
      this.nodes.push({
        id: i,
        label: `T${i + 1}`,
        nx,
        ny,
        x: 0,
        y: 0,
      });
    }
    this.layoutNodesFromNormalized();

    // Build candidate edges: first ensure connectivity via nearest-neighbor spanning backbone
    const edgeMap = new Map();
    const addCandidate = (u, v) => {
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      const key = `${a}-${b}`;
      if (a === b || edgeMap.has(key)) return;
      const dist = Math.hypot(this.nodes[a].nx - this.nodes[b].nx, this.nodes[a].ny - this.nodes[b].ny);
      const jitter = Math.floor(Math.random() * 7) - 3;
      const weight = Math.max(2, Math.round(dist * 45) + jitter);
      edgeMap.set(key, {
        id: edgeMap.size,
        u: a,
        v: b,
        weight,
        key,
      });
    };

    // Connect each node to its 2 nearest neighbors to guarantee a connected, natural graph
    for (let i = 0; i < n; i++) {
      const sorted = this.nodes
        .filter((other) => other.id !== i)
        .sort(
          (a, b) =>
            Math.hypot(a.nx - this.nodes[i].nx, a.ny - this.nodes[i].ny) -
            Math.hypot(b.nx - this.nodes[i].nx, b.ny - this.nodes[i].ny)
        );
      addCandidate(i, sorted[0].id);
      if (sorted[1]) addCandidate(i, sorted[1].id);
    }

    // Ensure full graph connectivity with DSU
    const dsu = new DisjointSet(n);
    for (const e of edgeMap.values()) dsu.union(e.u, e.v);
    while (dsu.components > 1) {
      let bestPair = null;
      let bestDist = Infinity;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!dsu.connected(i, j)) {
            const d = Math.hypot(this.nodes[i].nx - this.nodes[j].nx, this.nodes[i].ny - this.nodes[j].ny);
            if (d < bestDist) {
              bestDist = d;
              bestPair = [i, j];
            }
          }
        }
      }
      if (bestPair) {
        addCandidate(bestPair[0], bestPair[1]);
        dsu.union(bestPair[0], bestPair[1]);
      } else {
        break;
      }
    }

    // Add extra cross-edges for puzzle choices
    const allPairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const key = `${i}-${j}`;
        if (!edgeMap.has(key)) {
          const d = Math.hypot(this.nodes[i].nx - this.nodes[j].nx, this.nodes[i].ny - this.nodes[j].ny);
          allPairs.push({ i, j, d });
        }
      }
    }
    allPairs.sort((a, b) => a.d - b.d);
    let added = 0;
    for (const pair of allPairs) {
      if (added >= cfg.extraEdges) break;
      addCandidate(pair.i, pair.j);
      added++;
    }

    this.edges = Array.from(edgeMap.values());
    this.computeOptimalMST();
    this.prepareSolverSteps();

    this.dom.gridLevelTag.textContent = `${cfg.label} • ${n} TOWERS`;
    this.dom.telemetryLog.innerHTML = '';
    this.logTelemetry(`Generated ${cfg.label} grid (${n} towers, ${this.edges.length} routes).`, 'sys');
    this.logTelemetry(`Optimal MST target cost: ${this.optimalCost}.`, 'optimal');
    this.updateTelemetryUI();
  }

  layoutNodesFromNormalized() {
    const padX = 48;
    const padY = 48;
    const w = Math.max(200, this.viewWidth - padX * 2);
    const h = Math.max(200, this.viewHeight - padY * 2);
    for (const node of this.nodes) {
      node.x = padX + node.nx * w;
      node.y = padY + node.ny * h;
    }
  }

  /**
   * Compute Optimal MST using Kruskal's + DSU
   */
  computeOptimalMST() {
    this.optimalEdgeIds.clear();
    this.optimalCost = 0;
    const sorted = [...this.edges].sort((a, b) => a.weight - b.weight || a.id - b.id);
    const dsu = new DisjointSet(this.nodes.length);

    for (const edge of sorted) {
      if (dsu.union(edge.u, edge.v)) {
        this.optimalEdgeIds.add(edge.id);
        this.optimalCost += edge.weight;
      }
    }
    this.dom.optimalCost.textContent = this.optimalCost;
  }

  /**
   * Precompute step-by-step trace for Kruskal's or Prim's algorithm
   */
  prepareSolverSteps() {
    this.solverSteps = [];
    this.solverIndex = 0;
    this.highlightedEdgeId = null;
    this.rejectedEdgeIds.clear();

    if (this.algorithm === 'kruskal') {
      const sorted = [...this.edges].sort((a, b) => a.weight - b.weight || a.id - b.id);
      const dsu = new DisjointSet(this.nodes.length);

      for (const edge of sorted) {
        const uLabel = this.nodes[edge.u].label;
        const vLabel = this.nodes[edge.v].label;
        if (dsu.union(edge.u, edge.v)) {
          this.solverSteps.push({
            edgeId: edge.id,
            accepted: true,
            message: `Kruskal ACCEPT ${uLabel}–${vLabel} (cost ${edge.weight}) | Components: ${dsu.components}`,
          });
          if (dsu.components === 1) break;
        } else {
          this.solverSteps.push({
            edgeId: edge.id,
            accepted: false,
            message: `Kruskal REJECT ${uLabel}–${vLabel} (cost ${edge.weight}) — DSU Cycle Detected!`,
          });
        }
      }
    } else {
      // Prim's Algorithm starting from T1 (node 0)
      const n = this.nodes.length;
      const visited = new Set([0]);
      while (visited.size < n) {
        let bestEdge = null;
        for (const edge of this.edges) {
          const uIn = visited.has(edge.u);
          const vIn = visited.has(edge.v);
          if (uIn !== vIn) {
            if (!bestEdge || edge.weight < bestEdge.weight || (edge.weight === bestEdge.weight && edge.id < bestEdge.id)) {
              bestEdge = edge;
            }
          }
        }
        if (!bestEdge) break;
        visited.add(bestEdge.u);
        visited.add(bestEdge.v);
        const uLabel = this.nodes[bestEdge.u].label;
        const vLabel = this.nodes[bestEdge.v].label;
        this.solverSteps.push({
          edgeId: bestEdge.id,
          accepted: true,
          message: `Prim EXPAND ${uLabel}–${vLabel} (min frontier cost ${bestEdge.weight}) | Visited: ${visited.size}/${n}`,
        });
      }
    }

    this.dom.stepInfo.textContent = `Ready: ${this.solverSteps.length} ${this.algorithm.toUpperCase()} steps queued.`;
  }

  resetPlayerGrid() {
    this.stopAutoSolve();
    this.playerEdgeIds.clear();
    this.rejectedEdgeIds.clear();
    this.selectedNodeId = null;
    this.highlightedEdgeId = null;
    this.dom.victoryOverlay.classList.add('hidden');
    this.prepareSolverSteps();
    this.updateTelemetryUI();
    this.sound.playDisconnect();
    this.logTelemetry('Grid links reset.', 'sys');
  }

  stepSolver() {
    if (this.solverIndex === 0) {
      this.playerEdgeIds.clear();
      this.rejectedEdgeIds.clear();
      this.dom.victoryOverlay.classList.add('hidden');
    }

    if (this.solverIndex >= this.solverSteps.length) {
      this.stopAutoSolve();
      this.dom.stepInfo.textContent = 'MST construction complete.';
      return false;
    }

    const step = this.solverSteps[this.solverIndex];
    this.highlightedEdgeId = step.edgeId;

    if (step.accepted) {
      this.playerEdgeIds.add(step.edgeId);
      const edge = this.edges.find((e) => e.id === step.edgeId);
      if (edge) this.spawnEdgeParticles(edge, '#38ef7d');
      this.logTelemetry(step.message, 'optimal');
    } else {
      this.rejectedEdgeIds.add(step.edgeId);
      this.logTelemetry(step.message, 'warn');
    }

    this.sound.playStep(step.accepted);
    this.dom.stepInfo.textContent = step.message;
    this.solverIndex += 1;
    this.updateTelemetryUI();

    if (this.solverIndex >= this.solverSteps.length) {
      this.stopAutoSolve();
      this.highlightedEdgeId = null;
    }
    return true;
  }

  toggleAutoSolve() {
    if (this.isAutoSolving) {
      this.stopAutoSolve();
      return;
    }
    if (this.solverIndex >= this.solverSteps.length) {
      this.prepareSolverSteps();
    }
    this.isAutoSolving = true;
    this.dom.btnAutoSolve.textContent = 'Pause';
    this.solverTimer = setInterval(() => {
      const hasMore = this.stepSolver();
      if (!hasMore) {
        this.stopAutoSolve();
      }
    }, 420);
  }

  stopAutoSolve() {
    this.isAutoSolving = false;
    if (this.solverTimer) {
      clearInterval(this.solverTimer);
      this.solverTimer = null;
    }
    this.dom.btnAutoSolve.textContent = 'Auto-Solve';
  }

  /**
   * Toggle or add/remove a player edge between two nodes
   */
  toggleEdgeBetween(u, v) {
    if (u === v) return;
    const edge = this.edges.find((e) => (e.u === u && e.v === v) || (e.u === v && e.v === u));
    if (!edge) {
      this.logTelemetry(`No direct cable route between ${this.nodes[u].label} and ${this.nodes[v].label}.`, 'warn');
      this.sound.playCycleWarning();
      return;
    }

    if (this.playerEdgeIds.has(edge.id)) {
      this.playerEdgeIds.delete(edge.id);
      this.sound.playDisconnect();
      this.logTelemetry(`Removed link ${this.nodes[edge.u].label}–${this.nodes[edge.v].label} (cost ${edge.weight}).`, 'info');
    } else {
      // Check DSU before adding to trigger live cycle warning
      const dsu = this.buildPlayerDSU();
      const createsCycle = dsu.connected(edge.u, edge.v);
      this.playerEdgeIds.add(edge.id);

      if (createsCycle) {
        this.sound.playCycleWarning();
        this.spawnEdgeParticles(edge, '#ff5c8a');
        this.logTelemetry(
          `CYCLE DETECTED: ${this.nodes[edge.u].label}–${this.nodes[edge.v].label} is redundant!`,
          'warn'
        );
      } else {
        this.sound.playConnect();
        this.spawnEdgeParticles(edge, '#64dfdf');
        this.logTelemetry(
          `Linked ${this.nodes[edge.u].label}–${this.nodes[edge.v].label} (cost ${edge.weight}).`,
          'info'
        );
      }
    }

    this.rejectedEdgeIds.clear();
    this.highlightedEdgeId = null;
    this.updateTelemetryUI();
  }

  buildPlayerDSU() {
    const dsu = new DisjointSet(this.nodes.length);
    for (const edgeId of this.playerEdgeIds) {
      const edge = this.edges[edgeId];
      if (edge) dsu.union(edge.u, edge.v);
    }
    return dsu;
  }

  /**
   * Analyze player's current graph using DSU to find cycles, cost, and victory state
   */
  analyzePlayerGraph() {
    const dsu = new DisjointSet(this.nodes.length);
    const cycleEdgeIds = new Set();
    let totalCost = 0;

    for (const edgeId of this.playerEdgeIds) {
      const edge = this.edges[edgeId];
      if (!edge) continue;
      totalCost += edge.weight;
      if (!dsu.union(edge.u, edge.v)) {
        cycleEdgeIds.add(edge.id);
      }
    }

    const isSpanning = dsu.components === 1;
    const isTree = cycleEdgeIds.size === 0;
    const isOptimal = isSpanning && isTree && totalCost === this.optimalCost;

    return {
      totalCost,
      components: dsu.components,
      cycleEdgeIds,
      isSpanning,
      isTree,
      isOptimal,
    };
  }

  updateTelemetryUI() {
    const stats = this.analyzePlayerGraph();
    this.currentCycleEdgeIds = stats.cycleEdgeIds;

    this.dom.playerCost.textContent = stats.totalCost;
    this.dom.edgesMetric.textContent = `${this.playerEdgeIds.size} / ${Math.max(0, this.nodes.length - 1)}`;
    this.dom.componentsMetric.textContent = stats.components;
    this.dom.cyclesMetric.textContent = stats.cycleEdgeIds.size;
    this.dom.cyclesMetric.className = stats.cycleEdgeIds.size > 0 ? 'text-rose-400 font-bold' : 'text-slate-200';

    if (stats.isSpanning) {
      const diff = stats.totalCost - this.optimalCost;
      this.dom.deltaMetric.textContent = diff === 0 ? '0 (OPTIMAL)' : `+${diff}`;
      this.dom.deltaMetric.className = diff === 0 ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold';
    } else {
      this.dom.deltaMetric.textContent = 'Incomplete';
      this.dom.deltaMetric.className = 'text-slate-400';
    }

    // Cycle warning banner
    if (stats.cycleEdgeIds.size > 0) {
      this.dom.cycleBadge.classList.remove('hidden');
      this.dom.cycleBadge.classList.add('flex');
      this.dom.cycleDetail.textContent = `(${stats.cycleEdgeIds.size} redundant)`;
    } else {
      this.dom.cycleBadge.classList.add('hidden');
      this.dom.cycleBadge.classList.remove('flex');
    }

    // Status strip & Victory overlay
    if (stats.isOptimal) {
      this.dom.statusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400';
      this.dom.statusText.textContent = `Optimal MST Connected! Total cable cost: ${stats.totalCost}.`;
      if (this.dom.victoryOverlay.classList.contains('hidden')) {
        this.sound.playVictory();
      }
      this.dom.victoryOverlay.classList.remove('hidden');
      this.dom.victorySub.textContent = `Player Cost (${stats.totalCost}) = Optimal MST (${this.optimalCost})`;
    } else if (stats.isSpanning && !stats.isTree) {
      this.dom.statusDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-400 animate-pulse';
      this.dom.statusText.textContent = 'Grid connected, but cycles detected! Click red cables to prune.';
      this.dom.victoryOverlay.classList.add('hidden');
    } else if (stats.isSpanning) {
      this.dom.statusDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
      this.dom.statusText.textContent = `Grid powered (+${stats.totalCost - this.optimalCost} over optimal). Try cheaper links!`;
      this.dom.victoryOverlay.classList.add('hidden');
    } else {
      this.dom.statusDot.className = 'w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse';
      this.dom.statusText.textContent = `${stats.components} disconnected components — drag or click towers to link.`;
      this.dom.victoryOverlay.classList.add('hidden');
    }
  }

  logTelemetry(msg, type = 'info') {
    const line = document.createElement('div');
    const colorMap = {
      sys: 'text-cyan-400/80',
      info: 'text-slate-300',
      warn: 'text-rose-300',
      optimal: 'text-emerald-300',
    };
    line.className = colorMap[type] || 'text-slate-300';
    line.textContent = `> ${msg}`;
    this.dom.telemetryLog.appendChild(line);
    this.dom.telemetryLog.scrollTop = this.dom.telemetryLog.scrollHeight;
  }

  // =========================================================================
  // Pointer & Keyboard Interaction
  // =========================================================================

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  findNodeAt(x, y, radius = 24) {
    for (const node of this.nodes) {
      if (Math.hypot(node.x - x, node.y - y) <= radius) {
        return node;
      }
    }
    return null;
  }

  findEdgeAt(x, y, threshold = 10) {
    let best = null;
    let bestDist = threshold;
    for (const edge of this.edges) {
      const a = this.nodes[edge.u];
      const b = this.nodes[edge.v];
      const d = this.pointToSegmentDist(x, y, a.x, a.y, b.x, b.y);
      if (d < bestDist) {
        bestDist = d;
        best = edge;
      }
    }
    return best;
  }

  pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  onPointerDown(e) {
    const pos = this.getCanvasCoords(e);
    const hitNode = this.findNodeAt(pos.x, pos.y);

    if (hitNode) {
      this.isDragging = true;
      this.dragPos = pos;

      if (this.selectedNodeId !== null && this.selectedNodeId !== hitNode.id) {
        // Complete click-to-link if a valid route exists
        const routeExists = this.edges.some(
          (ed) =>
            (ed.u === this.selectedNodeId && ed.v === hitNode.id) ||
            (ed.u === hitNode.id && ed.v === this.selectedNodeId)
        );
        if (routeExists) {
          this.toggleEdgeBetween(this.selectedNodeId, hitNode.id);
          this.selectedNodeId = null;
          this.isDragging = false;
          this.liveCyclePreview = null;
          return;
        }
      }

      this.selectedNodeId = hitNode.id;
      this.keyboardCursorId = hitNode.id;
      return;
    }

    // Check if user clicked directly on an existing edge to remove/toggle it
    const hitEdge = this.findEdgeAt(pos.x, pos.y);
    if (hitEdge) {
      this.toggleEdgeBetween(hitEdge.u, hitEdge.v);
      this.selectedNodeId = null;
    } else {
      this.selectedNodeId = null;
    }
  }

  onPointerMove(e) {
    const pos = this.getCanvasCoords(e);
    this.dragPos = pos;
    const hitNode = this.findNodeAt(pos.x, pos.y);
    this.hoveredNodeId = hitNode ? hitNode.id : null;
    this.hoveredEdgeId = !hitNode ? this.findEdgeAt(pos.x, pos.y)?.id ?? null : null;

    // Live DSU Cycle Preview while dragging or hovering a second node
    this.liveCyclePreview = null;
    if (this.selectedNodeId !== null && this.hoveredNodeId !== null && this.selectedNodeId !== this.hoveredNodeId) {
      const candidate = this.edges.find(
        (ed) =>
          (ed.u === this.selectedNodeId && ed.v === this.hoveredNodeId) ||
          (ed.u === this.hoveredNodeId && ed.v === this.selectedNodeId)
      );
      if (candidate && !this.playerEdgeIds.has(candidate.id)) {
        const dsu = this.buildPlayerDSU();
        if (dsu.connected(candidate.u, candidate.v)) {
          this.liveCyclePreview = { u: candidate.u, v: candidate.v };
        }
      }
    }
  }

  onPointerUp(e) {
    if (!this.isDragging) return;
    this.isDragging = false;
    const pos = this.getCanvasCoords(e);
    const dropNode = this.findNodeAt(pos.x, pos.y);

    if (dropNode && this.selectedNodeId !== null && dropNode.id !== this.selectedNodeId) {
      this.toggleEdgeBetween(this.selectedNodeId, dropNode.id);
      this.selectedNodeId = null;
      this.liveCyclePreview = null;
    }
  }

  onKeyDown(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const key = e.key.toLowerCase();

    if (key === 'r') {
      e.preventDefault();
      this.resetPlayerGrid();
    } else if (key === 'n') {
      e.preventDefault();
      this.generatePuzzle();
    } else if (key === 's') {
      e.preventDefault();
      this.stepSolver();
    } else if (key === 'a') {
      e.preventDefault();
      this.toggleAutoSolve();
    } else if (key === 'm') {
      e.preventDefault();
      this.toggleMute();
    } else if (key === 'k') {
      this.setAlgorithm('kruskal');
    } else if (key === 'p') {
      this.setAlgorithm('prim');
    } else if (['arrowright', 'arrowdown', 'arrowleft', 'arrowup', 'tab'].includes(key)) {
      e.preventDefault();
      const dir = key === 'arrowleft' || key === 'arrowup' ? -1 : 1;
      this.keyboardCursorId = (this.keyboardCursorId + dir + this.nodes.length) % this.nodes.length;
      this.hoveredNodeId = this.keyboardCursorId;
    } else if (key === 'enter' || key === ' ') {
      if (document.activeElement === this.canvas || document.activeElement === document.body) {
        e.preventDefault();
        if (this.selectedNodeId === null) {
          this.selectedNodeId = this.keyboardCursorId;
        } else if (this.selectedNodeId === this.keyboardCursorId) {
          this.selectedNodeId = null;
        } else {
          this.toggleEdgeBetween(this.selectedNodeId, this.keyboardCursorId);
          this.selectedNodeId = null;
        }
      }
    } else if (key === 'escape') {
      this.selectedNodeId = null;
      this.liveCyclePreview = null;
    }
  }

  // =========================================================================
  // Particle Effects & 60fps Canvas Render Loop
  // =========================================================================

  spawnEdgeParticles(edge, color) {
    const a = this.nodes[edge.u];
    const b = this.nodes[edge.v];
    for (let i = 0; i < 14; i++) {
      const t = Math.random();
      this.particles.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 2.2,
        life: 1,
        color,
      });
    }
  }

  startLoop() {
    const frame = () => {
      this.time += 0.016;
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  render() {
    const ctx = this.ctx;
    const w = this.viewWidth;
    const h = this.viewHeight;
    ctx.clearRect(0, 0, w, h);

    this.drawBlueprintGrid(ctx, w, h);
    this.drawEdges(ctx);
    this.drawDragPreview(ctx);
    this.drawNodes(ctx);
    this.drawParticles(ctx);
  }

  drawBlueprintGrid(ctx, w, h) {
    // Minor CAD ticks along edges
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 223, 223, 0.16)';
    ctx.fillStyle = 'rgba(100, 223, 223, 0.35)';
    ctx.font = '10px "Fira Code", monospace';
    ctx.lineWidth = 1;

    for (let x = 40; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 6);
      ctx.stroke();
      ctx.fillText(String(x), x + 3, 12);
    }
    for (let y = 40; y < h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(6, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEdges(ctx) {
    const cycleSet = this.currentCycleEdgeIds || new Set();

    for (const edge of this.edges) {
      const a = this.nodes[edge.u];
      const b = this.nodes[edge.v];
      const isPlayer = this.playerEdgeIds.has(edge.id);
      const isCycle = isPlayer && cycleSet.has(edge.id);
      const isOptimal = this.optimalEdgeIds.has(edge.id);
      const isHighlighted = this.highlightedEdgeId === edge.id;
      const isRejected = this.rejectedEdgeIds.has(edge.id);
      const isHovered = this.hoveredEdgeId === edge.id;

      ctx.save();

      // Draw Optimal Overlay beneath if enabled
      if (this.showOptimalOverlay && isOptimal && !isPlayer) {
        ctx.strokeStyle = 'rgba(56, 239, 125, 0.45)';
        ctx.lineWidth = 5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (isPlayer) {
        if (isCycle) {
          ctx.strokeStyle = '#ff5c8a';
          ctx.shadowColor = 'rgba(255, 92, 138, 0.7)';
          ctx.shadowBlur = 10;
          ctx.lineWidth = isHovered ? 5 : 3.5;
        } else {
          ctx.strokeStyle = isOptimal && this.showOptimalOverlay ? '#38ef7d' : '#64dfdf';
          ctx.shadowColor = 'rgba(100, 223, 223, 0.55)';
          ctx.shadowBlur = 10;
          ctx.lineWidth = isHovered ? 5 : 3.5;
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Animated energy pulse along active cable
        const pulseT = (this.time * 0.7 + edge.id * 0.17) % 1;
        const px = a.x + (b.x - a.x) * pulseT;
        const py = a.y + (b.y - a.y) * pulseT;
        ctx.fillStyle = isCycle ? '#ffb3c6' : '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Unbuilt candidate route
        if (isHighlighted) {
          ctx.strokeStyle = '#ffb703';
          ctx.lineWidth = 3;
        } else if (isRejected) {
          ctx.strokeStyle = 'rgba(255, 92, 138, 0.45)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
        } else {
          ctx.strokeStyle = isHovered ? 'rgba(100, 223, 223, 0.55)' : 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = isHovered ? 2.2 : 1.25;
          ctx.setLineDash([5, 5]);
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Edge Weight Badge
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const badgeW = 24;
      const badgeH = 16;
      ctx.shadowBlur = 0;
      ctx.fillStyle = isCycle
        ? '#3b0d1e'
        : isPlayer
          ? '#0b2545'
          : isHovered
            ? '#0f3057'
            : 'rgba(7, 25, 48, 0.9)';
      ctx.strokeStyle = isCycle
        ? '#ff5c8a'
        : isPlayer
          ? '#64dfdf'
          : isHovered
            ? '#64dfdf'
            : 'rgba(100, 223, 223, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - badgeW / 2, my - badgeH / 2, badgeW, badgeH, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isCycle ? '#ffd6e0' : isPlayer ? '#ffffff' : '#94a3b8';
      ctx.font = '600 10px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(edge.weight), mx, my + 0.5);

      ctx.restore();
    }
  }

  drawDragPreview(ctx) {
    if (this.selectedNodeId === null) return;
    const from = this.nodes[this.selectedNodeId];
    if (!from) return;

    let toX = this.dragPos.x;
    let toY = this.dragPos.y;
    if (this.hoveredNodeId !== null && this.hoveredNodeId !== this.selectedNodeId) {
      const target = this.nodes[this.hoveredNodeId];
      toX = target.x;
      toY = target.y;
    } else if (!this.isDragging) {
      return;
    }

    ctx.save();
    const isCycle = Boolean(this.liveCyclePreview);
    ctx.strokeStyle = isCycle ? '#ff5c8a' : '#64dfdf';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    if (isCycle) {
      const mx = (from.x + toX) / 2;
      const my = (from.y + toY) / 2 - 16;
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(59, 13, 30, 0.95)';
      ctx.strokeStyle = '#ff5c8a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - 62, my - 10, 124, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffccd5';
      ctx.font = '600 10px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠ CYCLE DETECTED', mx, my);
    }
    ctx.restore();
  }

  drawNodes(ctx) {
    // Determine which nodes have at least one active player link
    const connectedNodes = new Set();
    for (const edgeId of this.playerEdgeIds) {
      const e = this.edges[edgeId];
      if (e) {
        connectedNodes.add(e.u);
        connectedNodes.add(e.v);
      }
    }

    for (const node of this.nodes) {
      const isSelected = this.selectedNodeId === node.id;
      const isHovered = this.hoveredNodeId === node.id;
      const isPowered = connectedNodes.has(node.id);
      const r = isSelected || isHovered ? 19 : 16;

      ctx.save();

      // Outer CAD selection ring
      if (isSelected || isHovered) {
        ctx.strokeStyle = isSelected ? '#ffb703' : '#64dfdf';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Tower body
      ctx.fillStyle = isPowered ? '#0f3057' : '#071930';
      ctx.strokeStyle = isSelected ? '#ffb703' : isPowered ? '#64dfdf' : '#94a3b8';
      ctx.lineWidth = isPowered ? 2.5 : 1.75;
      if (isPowered) {
        ctx.shadowColor = 'rgba(100, 223, 223, 0.45)';
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner tower core dot
      ctx.shadowBlur = 0;
      ctx.fillStyle = isSelected ? '#ffb703' : isPowered ? '#64dfdf' : '#64748b';
      ctx.beginPath();
      ctx.arc(node.x, node.y, 3, 0, Math.PI * 2);
      ctx.fill();

      // Tower Label
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.x, node.y - r - 10);

      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MSTGridLinker();
});

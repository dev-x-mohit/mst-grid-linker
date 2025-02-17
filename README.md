# MST Grid Linker

A zero-dependency 2D Blueprint CAD power-grid puzzle game built around **Kruskal's** and **Prim's** Minimum Spanning Tree (MST) algorithms with **Disjoint Set Union (Union-Find)** cycle detection.

## Core Algorithms & Complexity

Let $V$ be the number of energy towers and $E$ be the number of candidate cable routes:

- **Disjoint Set Union (Union-Find)**: Uses **path compression** and **union by rank**, giving amortized $O(\alpha(V))$ time per `find` / `union` operation.
- **Kruskal's MST**: Sorts all edges by weight and greedily adds edges that do not form a cycle via DSU.
  - **Time Complexity**: $O(E \log E)$
  - **Space Complexity**: $O(V + E)$
- **Prim's MST**: Expands the connected frontier from the starting tower by selecting the minimum-weight edge crossing the cut.
  - **Time Complexity**: $O(E \log V)$ with a binary heap ($O(V \cdot E)$ in the step-trace array scan)
  - **Space Complexity**: $O(V + E)$

## Features

- **Interactive Blueprint CAD Canvas**: Drag or click between energy towers to build or remove power cables, with live pulsing energy flow and particle feedback.
- **Live DSU Cycle Detection**: Real-time cycle warnings appear while dragging/hovering over redundant links and highlight cycle edges in coral-red.
- **Player Cost vs. Optimal MST**: Live telemetry comparing your current cable cost, edge count, DSU connected components, and optimal MST cost.
- **Step & Auto-Solve Modes**: Watch Kruskal's or Prim's algorithm construct the optimal spanning tree step-by-step or automatically, with a live telemetry log.
- **4 Difficulty Tiers**: Easy (6 towers), Medium (9 towers), Hard (13 towers), and Expert (18 towers).
- **Procedural Web Audio Synthesizer**: Built-in sound effects for linking, disconnecting, cycle warnings, algorithm steps, and optimal grid completion (with mute toggle).

## Controls

| Input | Action |
| :--- | :--- |
| **Drag / Click** between two towers | Build or remove a power cable |
| **Click** an existing cable | Disconnect that cable |
| `Arrow Keys` / `Tab` | Move keyboard cursor between towers |
| `Enter` / `Space` | Select tower / toggle link to target tower |
| `S` | Step MST solver |
| `A` | Toggle Auto-Solve animation |
| `R` | Reset current grid links |
| `N` | Generate a new puzzle |
| `K` / `P` | Switch between Kruskal's and Prim's |
| `M` | Mute / unmute synthesized audio |

## How to Run Locally

Because `app.js` is loaded as an ES module (`<script type="module">`), serve the directory over a local HTTP server:

```bash
cd mst-grid-linker
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

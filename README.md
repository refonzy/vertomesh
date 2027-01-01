<p align="center"><img src="public/logo.svg" width="96" alt="VertoMesh logo"></p>

# VertoMesh

Previously released as MeshDock; the repository URL and existing scene file extension remain compatible.

A lightweight 3D studio for simple modeling, game assets, and AI-assisted scene creation. Create in a browser, export standard models, or use the original scene directly in a Three.js project. No cloud account or proprietary file format is required for basic use.

[Open the web editor](https://refonzy.github.io/meshdock/) · [Download releases](https://github.com/refonzy/meshdock/releases) · [MCP setup](#ai-assistance-mcp)

![VertoMesh workflow](docs-art/workflow.svg)

## Features

- Real WebGL 3D viewport with orbit/pan/zoom, front/top/side views, grid, and transform gizmos.
- Seven primitives, selectable scene tree, move/rotate/scale, materials, duplication, visibility, wireframe and undo/redo.
- Vertex editing: convert a primitive to a triangle mesh, select a vertex and adjust its local XYZ coordinates.
- Import geometry from OBJ and binary glTF (GLB), and save/reopen editable `.meshdock` JSON scenes.
- Export GLB for Blender/Unity/Godot and other tools, OBJ geometry, or a native Three.js ES module.
- Local MCP server controls scene objects through a documented, validated API; it can create custom indexed meshes.
- No analytics, model API key, or dependency on cloud AI for the editor.

## Quick start

1. Open the [web editor](https://refonzy.github.io/meshdock/) or download the release.
2. Add a shape in the left panel. Select it in the scene tree or viewport.
3. Use the transform gizmo or right-side inspector. Switch to Vertex edit to move individual mesh vertices.
4. Save an editable scene, or choose **Export** to get a GLB, OBJ or Three.js module.

The hosted editor saves locally in browser storage. Save a project file for a portable backup. WebGL2/hardware acceleration is recommended. If disabled, a simplified CPU compatibility viewport supports orbit, selection, vertex editing and numeric inspector transforms; it does not show transform gizmos or full PBR shading.

## Desktop downloads (macOS and Windows)

The desktop app packages the same editor in Electron with a bundled runtime. Download the appropriate installer once its release asset appears: macOS DMG (Apple Silicon or Intel) or Windows x64 EXE. The builds are unsigned/unnotarized; macOS or Windows may show a security warning. Prefer the web editor or build the source yourself if the OS declines to open the download.

Desktop opens its own loopback server on port 5178 and automatically connects to the persistent local scene. Desktop AI/MCP uses the local studio, with a session path shown in AI / MCP after connection. Install Node.js 22.12+ and unzip or clone this repository, run `npm ci`, and set `MESHDOCK_SESSION_FILE` in your MCP client to that displayed path. This lets the separately installed MCP server control the desktop scene.

## Run locally (macOS, Windows, Linux)

Install Node.js 22.12 or newer and Git. For the development source:

```sh
git clone https://github.com/refonzy/meshdock.git
cd meshdock
npm ci
npm run build
npm start
```

Open **http://127.0.0.1:5177**. The editor is served from your own machine, not a remote backend. The release ZIP includes a prebuilt editor, so you can run `node server/local.js` immediately with Node.js installed (install dependencies with `npm ci` to use MCP). Stop the server with Ctrl+C. The default data directory is `.meshdock/`. Never share this directory: it contains a private session token and saved project.

## Export into Three.js

Export **Three.js ES module** and place the downloaded `.mjs` file in your project. The module contains the model's geometry and transforms, not merely a screenshot or viewer link.

```js
import * as THREE from 'three';
import { createScene } from './my-model.mjs';

const scene = new THREE.Scene();
scene.add(createScene());
scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 2));
```

Add a camera and renderer in your game as usual. Exported GLB contains visible mesh geometry and standard material properties; OBJ carries only geometry (no MTL). Wireframe is an editor visualization and is not preserved by glTF. Units are meters by convention; exported rotations use radians.

## AI assistance (MCP)

VertoMesh implements a local, stdio MCP server via the official TypeScript SDK. It is separate from the browser editor, and requires a locally running studio and `npm ci`.

1. Start the local studio as above.
2. Click **AI / MCP → Connect local scene**. To modify the server scene through MCP, explicitly turn on **Allow MCP edits**. By default, the agent can inspect only.
3. Configure an MCP-compatible client. Example for a client that accepts a `mcpServers` JSON object (replace the absolute path):

```json
{
  "mcpServers": {
    "vertomesh": {
      "command": "node",
      "args": ["/absolute/path/to/meshdock/server/mcp.js"]
    }
  }
}
```

For Codex CLI, the typical stdio configuration command is:

```sh
codex mcp add vertomesh -- node /absolute/path/to/meshdock/server/mcp.js
```

Use your host's MCP configuration UI if it differs. MCP transport and tool calls are tested with the official SDK client; individual host installations are not certified. For a custom data directory set `MESHDOCK_SESSION_FILE` in the client's environment to the absolute path printed by the studio.

| Tool | What it does |
|---|---|
| `scene_inspect` | Read names, IDs, transforms, materials, current revision |
| `object_add` | Add one of seven primitives |
| `mesh_add` | Create a custom indexed triangle mesh |
| `object_update` | Change transforms, material or visibility |
| `object_duplicate` | Duplicate an object |
| `object_delete` | Delete one object (destructive) |

Example prompt: “Inspect the scene. Add a low-poly desk and stool with separate objects, set their material colors, then inspect again. Don't delete existing models.”

**Safety:** The server binds only to 127.0.0.1, requires per-session bearer tokens, rejects foreign Host/Origin and stale revisions, and does not expose shell execution or arbitrary file access. It stores only the scene and local session metadata. The editor shows the current editing status; disable editing or stop the studio when finished. The AI host may send scene summaries to its own model provider according to its settings. The public hosted editor does not connect to any local MCP service.

## Shortcut reference

| Key | Action |
|---|---|
| G / R / S | Move / rotate / scale |
| F | Frame selection |
| Tab (viewport focused) | Vertex edit |
| Delete | Delete selected |
| Ctrl or Cmd + Z | Undo |
| Ctrl or Cmd + Shift + Z | Redo |
| Ctrl or Cmd + S | Save scene |

## Current limits

This is an early, focused editor, not a complete Blender replacement. It supports one scene, up to 250 objects, bounded triangle meshes, and basic PBR material parameters. It does not include rigging, animation, texture painting, sculpting, UV editing, Boolean modifiers or full GLB scene/material import. Imported model geometry is flattened and only basic material color/properties are preserved; external asset references are blocked. The compatibility viewport uses simplified shading and samples large meshes to keep CPU cost bounded. The MCP bridge works locally, not from the hosted demo.

## Development

```sh
npm ci
npm test
npm run build
npm run dev
```

Tests validate scene constraints, core commands, index validation, OBJ and GLB round trips, executable Three.js exports, local API permissions, revisions and real MCP stdio calls. Pull requests that improve modeling functionality or accessibility are welcome.

See [CONTRIBUTING.md](CONTRIBUTING.md). VertoMesh is available under the MIT license; Three.js and other dependencies retain their own licenses.

# 🛰️ Horizon-X | Multi-Agent Team Collaboration & Engineering Guidelines

This repository is actively developed by a distributed team consisting of **two human engineers and their paired AI coding assistants (Agents)**. 

Every AI agent working in this codebase **MUST read, understand, and strictly follow these rules** before writing, modifying, or committing any code.

---

## 👥 1. Team Roles & Ownership

| Entity | Primary Responsibilities | Scope Boundaries |
| :--- | :--- | :--- |
| **Lead Pair (Abhijeet + Anti-1)** | Core Engine Routing (`script.js`), Vercel & Firebase Deployments, Electronic Department (`electronicsWorkbench3d.js`), Auth & Multiplayer Relays. | Approves shared architecture changes and production releases. |
| **Colleague Pair (Harshal + Anti-2)** | Mechanical & Network Departments, 3D Props/Models, Specific Gameplay Sub-tasks. | Must coordinate before altering shared routing, spawn states, or hosting configs. |

---

## 🛑 2. Non-Negotiable Technical Invariants

### ⚠️ Rule 1: Always Explicitly Export Classes to `window`
JavaScript `class` declarations at top level in browser script tags **do NOT** automatically attach to `window`. 
Whenever you create or modify a class that is consumed by `script.js` or other modules, you **MUST** attach it explicitly at the bottom of the file:

```javascript
// Example: REQUIRED at the bottom of every 3D room / workbench file:
window.FacilityFPSRoom = FacilityFPSRoom;
window.Workbench3D = Workbench3D;
window.ElectronicsWorkbench3D = ElectronicsWorkbench3D;
window.NetworkWorkbench3D = NetworkWorkbench3D;
window.Sadm3D = Sadm3D;
```
> **CRITICAL LESSON:** Missing `window.FacilityFPSRoom = FacilityFPSRoom;` caused the entire 3D cleanroom canvas to fail initialization, rendering a completely blank cream screen. Never omit global exports.

---

### ⚡ Rule 2: Cache-Busting Versioning (`?v=X.X`)
Both Vercel Edge CDN and modern browsers aggressively cache JavaScript files. 
Whenever you make changes to **ANY** `.js` or `.css` file referenced in `index.html`:
1. You **MUST bump the asset version** in `index.html` across all modified script tags (e.g. from `?v=2.8` to `?v=2.9`).
2. Never push code expecting users to see it live without bumping the cache version.

---

### 🧪 Rule 3: Verify Fundamental DOM & Canvas Before "Fixing" Math
Do not blindly tweak camera coordinates, bounding box equations, or rotation matrices if visual rendering fails.
- **First question:** Has the `<canvas>` actually been created in the DOM container?
- **Second question:** Has the instance actually been initialized (`new window.X()`)?
- **Third question:** Are there any console errors or unhandled exceptions?
Only optimize physics/coordinates *after* confirming that rendering is actually occurring.

---

### 🔒 Rule 4: Git & Branch Hygiene
1. **Always Pull Before Coding:**  
   Always run:
   ```bash
   git pull --rebase origin main
   ```
   before writing any code to prevent overwriting colleague's commits.
2. **Never Force Push:** `git push --force` is strictly forbidden.
3. **Commit Messages Must Be Descriptive:**  
   Write clear commit messages specifying what was changed and why (e.g., `fix(network): resolve packet collision detection in Desk 03`).
4. **No Destructive Overwriting:**  
   Never comment out, delete, or overwrite functions belonging to another department without explicit instructions.

---

### 📦 Rule 5: Department & State Isolation
The game has 3 distinct departments. Keep their states and event listeners isolated:
- **Mechanical Dept:** Desk 01 (`workbench3d.js`, `#screenWb`, `gameState.mech*`)
- **Electronic Dept:** Desk 02 (`electronicsWorkbench3d.js`, `#screenWbElec`, `gameState.elec*`)
- **Network Dept:** Desk 03 (`networkWorkbench3d.js`, `#screenWbNet`, `gameState.net*`)

When leaving a 3D room or workbench screen, always cleanly stop the render loop (`cancelAnimationFrame`), release event listeners (`pointerlock`, `keydown`, `resize`), and mute spatial sound oscillators.

---

### 🚀 6. Deployment Protocol
- **Vercel (`https://nasagame.vercel.app`):** Automatically deploys from GitHub `main` branch. Every push to `main` directly impacts live users. Treat `main` as production-ready.
- **Firebase (`https://na-game-sa.web.app`):** Deployed manually via Firebase CLI. Verify locally or on Vercel preview before deploying to Firebase.

---
*Follow these rules diligently to keep the Horizon-X NASA mission stable, synchronized, and error-free.*

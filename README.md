# PhysCAD Plugins

Plugins for [PhysCAD](https://physcad.io), one folder per plugin.

| Plugin | Version | What it does |
|---|---|---|
| [3d-deburr](3d-deburr/) | 0.6.9 | Breaks the sharp edges on 3D parts (including wavy and sloped edges) by adding chamfer toolpaths in CAM. Finds the edges itself or deburrs the ones you pick, chooses the tool (chamfer mill, spot drill or ball end mill), cuts wavy and sloped edges at one even width, eases the tool in and out of each cut, and cuts chamfers drawn on the model that no other toolpath cuts. Needs PhysCAD 0.9.25 or later. Work in progress: being tested on real parts. |

See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## 3d-deburr: how it works

**The goal.** An edge break of one even width all along every sharp outside edge, including edges that wave up and down or slope.

**How.** A cone-shaped tool at one fixed depth only cuts an even width where the edge is level and the faces beside it are a flat top and a straight wall. So level edges get a 2D Chamfer toolpath, and every other edge gets a Path toolpath that follows tool positions the plugin works out point by point: up, down and a little sideways as the edge changes, so the break stays the same width. On the wavy test part, 0.005" asked comes out 0.0048" to 0.0051".

**Needs PhysCAD 0.9.25 or later.** That version lets a Path toolpath follow a list of tool positions, which is what lets the plugin keep the break one even width on wavy and sloped edges. It also added the red highlighting the plugin uses to show problem edges, and the signal that closes the panel when you leave CAM.

**What it does.**

- Finds every sharp outside edge on the part by itself, on any kind of surface: flat, wavy or sloped.
- Or deburrs only the edges you pick.
- Level edges get a 2D Chamfer toolpath. Wavy and sloped edges get a Path toolpath that keeps the break one even width.
- Edges that meet end to end are cut in one go, so the tool doesn't lift at each corner.
- At sharp corners the tool swings round in a smooth arc instead of cutting straight across.
- Eases the tool into and out of every cut with a short curved move from the side away from the part. Where there's no room, it comes in straight from the side, uses a smaller move, or starts a loop somewhere else.
- Cuts chamfers drawn on the model to their drawn size, unless another toolpath in the setup already cuts them.
- Picks the tool for you (Auto): tries each chamfer mill, spot drill and ball end mill in your library and uses the one that cuts the most edges cleanly. The message says which tool and why.
- Keeps the whole tool (cutting end, shank and holder) clear of walls and bosses it isn't cutting.
- An edge that can be cut only in places is cut there, and the rest is listed as a problem.
- Edges it can't cut cleanly are drawn red on the part, with arrows to zoom to each one and a reason.
- Shows its progress, with a Cancel button.
- Leaving CAM closes the panel.

**Settings.**

- **Width:** how wide the edge break is (default 0.010").
- **Passes:** split the break into this many cuts, each a little deeper (default 1).
- **Tolerance %:** how far the break on a wavy edge may vary from Width before the edge is left out (default 20).
- **Tool:** Auto, or pick a chamfer mill, spot drill or ball end mill from your library.
- **Entry:** Plunge (straight down) or Ramp (down at a slant along the cut).
- **Ramp angle:** how steep the ramp is, with Entry set to Ramp (default 5°).
- **Lead radius:** size of the curved move into and out of each cut (default 0.030"; 0 = none).
- **Min angle:** only edges where the faces meet at least this sharply (default 30°).
- **Wall clear:** how far the tool must stay from walls it isn't cutting (default 0.004").
- **Skip chamfers already cut:** on, a drawn chamfer is cut unless another toolpath already cuts it; off, every drawn chamfer is cut.
- **Skip holes,** with **Hole min** and **Hole max:** leave out hole edges in that size range, such as tapped holes (Hole max 0 = any size).

**Buttons.**

- **Deburr all edges / Deburr N picked edges:** makes the toolpaths.
- **Preview:** shows the edges Deburr would cut, without making a toolpath.
- **Pick mode:** each click adds or removes an edge, no Shift key needed. **Clear picks** unpicks them all.
- **Exclude picked:** leaves those edges out whenever the plugin finds edges itself (saved with the document). **Clear excluded** forgets them.
- **Show problem edges:** draws the last run's problem edges red; the arrows zoom to each one.
- **Remove last deburr:** deletes only the toolpaths the last Deburr made, so you can start over.

Check the result in PhysCAD's simulation before cutting.

## Loading a plugin for development

1. In PhysCAD, turn on Preferences > Labs > Third-party plugins.
2. Load the plugin's folder as a developer plugin and approve it.
3. PhysCAD reloads the plugin whenever its files are saved.

## License

[MIT](LICENSE). You may use, change and sell this code, as long as the copyright notice stays with it.

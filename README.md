# PhysCAD Plugins

Plugins for [PhysCAD](https://physcad.io), one folder per plugin.

| Plugin | Version | What it does |
|---|---|---|
| [3d-deburr](3d-deburr/) | 0.6.8 | Breaks the sharp edges on 3D parts (including wavy and sloped edges) by adding chamfer toolpaths in CAM. Finds the edges itself or deburrs the ones you pick, chooses the tool (chamfer mill, spot drill or ball end mill), cuts wavy and sloped edges at one even width, eases the tool in and out of each cut, and cuts chamfers drawn on the model that no other toolpath cuts. Needs PhysCAD 0.9.25 or later. Work in progress: being tested on real parts. |

See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## 3d-deburr: how it works

**The goal.** An edge break of one even width all along every sharp outside edge, including edges that wave up and down or slope.

**How.** A cone-shaped tool at one fixed depth only cuts an even width where the edge is level and the faces beside it are a flat top and a straight wall. So level edges get a 2D Chamfer toolpath, and every other edge gets a Path toolpath that follows tool positions the plugin works out point by point: up, down and a little sideways as the edge changes, so the break stays the same width. On the wavy test part, 0.005" asked comes out 0.0048" to 0.0051".

**Using it.**

- With no edges picked, the Deburr button finds every sharp edge and deburrs them all. With edges picked, it deburrs exactly those. Its label says which.
- With Tool on Auto, the plugin tries each chamfer mill and spot drill in your library and uses the one that cuts the most edges cleanly. The message says which tool and why.
- Edges it can't cut cleanly are listed and drawn red on the part (Show problem edges); the arrows zoom to each one and say why. An edge that can be cut only in places is cut there, and the rest is listed.
- Wall clear keeps the tool's side, shank and holder away from walls it isn't cutting.
- Remove last deburr deletes the toolpaths the last Deburr made, so you can start over.
- Check the result in PhysCAD's simulation before cutting.

## Loading a plugin for development

1. In PhysCAD, turn on Preferences > Labs > Third-party plugins.
2. Load the plugin's folder as a developer plugin and approve it.
3. PhysCAD reloads the plugin whenever its files are saved.

## License

[MIT](LICENSE). You may use, change and sell this code, as long as the copyright notice stays with it.

# Changelog

## 3d-deburr 0.6.9 (2026-12-02)

The README now lists everything the plugin does, every setting with its default value, and every button, so a new user can see at a glance what it offers without opening the panel. No change to how the plugin works.

- README: "Using it" replaced by three lists: What it does, Settings (with defaults) and Buttons.

## 3d-deburr 0.6.8 (2026-12-02)

The plugin can now deburr with a ball end mill as well as a chamfer mill or spot drill. A ball end mill is the usual tool for deburring wavy 3-D parts, because its round tip cuts the same in every direction. Ball end mills appear in the Tool list and are tried by Auto after the pointed tools. Where the tool goes round a sharp corner, it now swings round the corner in a smooth arc instead of cutting straight across it, which removed two small gouges a ball end mill left on the test part.

The tool now eases into and out of every cut. A new Lead radius setting (0.030" by default) adds a short curved move that brings the tool onto the edge from the side away from the part, and the same move takes it off at the end, so it no longer drops straight down onto the edge. Where that curve would hit the part, the plugin comes in straight from the side instead, makes the move smaller, or, on an edge that goes all the way round, starts the cut somewhere else. Entry (plunge or ramp) and Ramp angle settings control how the tool goes down. On the test part every cut now gets its lead-in and lead-out, and the simulation shows no gouges.

The checkbox "Skip chamfered" is now "Skip chamfers already cut". Before, it left out every chamfer drawn on the model, so a drawn chamfer that no toolpath cut was simply left uncut (the 1/2" hole on the test part). Now the plugin cuts each drawn chamfer to its drawn size unless a toolpath already in the setup cuts it, so nothing is cut twice. The plugin also keeps the whole tool clear of every face near the edge, not just the shank, and checks level edges for clearance too, so a chamfer next to a boss or post no longer gouges it.

- Ball end mills: in the Tool list (`toolChoices`) and in Auto, after every pointed tool (`isDeburrTool`, `checkTipTool`). With a ball, level edges go to the Path toolpath too (no 2D Chamfer) and drawn chamfers are problem edges (`drawnBall`). `allowedCut` for a ball is how far the edge sits inside the ball. Test part, T4 1/4" ball, 0.010": 19 edges, 0.250–0.289 mm wide, simulation clean.
- Rounded corners: `roundCorners` in `joinChains` swings the tip round any corner point (inside an edge, at a join, at a closed loop's start) in 5° steps.
- Clearance on all faces: only the edge's own two faces and the faces of cut edges meeting it end to end (`cornerFriends`) may enter the cutting end; every other face must stay Wall clear from the whole tool, tip included. Level edges are checked the same way (`checkLevel`); one that clashes in stretches goes to the Path toolpath on its clear stretches, one that clashes everywhere is a problem edge.
- Entry and exit: panel settings Entry (Plunge / Ramp), Ramp angle and Lead radius (`movesOf`), passed to PhysCAD for every toolpath; Lead radius also sets PhysCAD's own leads on 2D Chamfers.
- Leads on the Path toolpath (`addLeads`, `leadFor`): a quarter arc from behind and outside, rising by the radius (`leadArc`); if blocked, a straight lead from the side (`sideLead`); each tried at full, 1/2 and 1/4 size, else left out (counted in the message). A closed loop overlaps its start by the radius. A closed loop whose leads don't fit is started at up to 12 other places, away from corners (chains carry per-point edge data, `ds`). Leads may enter the same faces the cut may (`friends`, now kept in `evenPaths`); without that, the lead-in at the end of the front wavy edge was always left out.
- Skip chamfers already cut: drawn chamfers are always found (`drawnChamfers`, now also recording the hole under a chamfer). Ticked, one is left out only when `cutByOp` finds a toolpath in the setup that cuts it: a 2D Chamfer on one of its edges, or a drilling toolpath on its hole whose point angle matches the chamfer's slope (within 2°) and whose diameter where it enters the part reaches the chamfer's outside diameter. Unticked, every drawn chamfer is cut. Skipped ones are counted as "drawn chamfer already cut by an earlier toolpath".
- Panel: saved settings from an earlier test version with Lead radius 0 move to the 0.030" default once.
- Tested in PhysCAD on the test part (T10 3/8" chamfer mill): leads left out 3 → 0; first run made four Chamfer toolpaths (5/32", 5/16", 1/2" holes and the 0.020" front chamfer), a second search skipped all four; full-job simulation: no gouges, no shank rubbing.

## 3d-deburr 0.6.7 (2026-12-01)

Wavy and sloped edges now get an even break. PhysCAD 0.9.25 lets a Path toolpath follow a list of tool positions, so the toolpath the plugin makes now follows the positions it works out for an even width, instead of running the tool at one depth. On the wavy test part the break on every wavy edge now comes out within a few ten-thousandths of an inch of the width asked. Edges that meet end to end are cut in one go, so the tool no longer lifts at each corner of a pocket rim. An edge that can only be cut in places, for example where the tool would rub a post standing next to it, is now cut where it can be and the rest is left out, instead of the whole edge being dropped. Wall clear now also keeps the tool's shank and holder that far from every wall (0.004" by default).

The plugin now picks the tool itself. With Tool on Auto it tries each chamfer mill and spot drill in the library on the wavy edges and uses the one that cuts the most of them cleanly, preferring one the setup already uses. The panel says which tool it chose and why. The Tool box is now a list of the library's chamfer mills and spot drills. If no tool can do the job, an orange warning in the panel and a pop-up say so. With Skip chamfered off, chamfers already drawn on the model are cut to their drawn size.

Problem edges are now drawn red on the part. Arrows below the message zoom to each one in turn and say where it is and why it is a problem. Leaving CAM closes the panel straight away. After Deburr, and when clicking from one toolpath to another, the orange edge highlight no longer lingers, and the edges of a toolpath you click are no longer taken as edges you picked.

- Even-width toolpath: `PATH_POINTS` is on. `makePathOps` passes `points` (from `joinChains`), `source` edges and `allowedCut` (deepest tip offset + 0.02 mm) to `cam.op.trace`. Picked edges with no even positions get a second, one-depth Path toolpath. Passes > 1 don't apply to the even-width Path.
- Edge joining: `joinChains` joins 3D edges whose ends meet (within 0.01 mm) into one chain, turning edges round as needed. Pocket rim: one plunge, one loop, simulation clean.
- Partial edges: `classifyEdge` keeps a reason per point; `cutCheck` returns a reason per point (now checked against nearby faces at every point, ~2 mm apart); `checkEven` cuts only the good stretches (`runsOf`, pieces under 1 mm dropped) and lists the edge as partly cut, so it shows red.
- Shank and holder clearance: they must clear every face by Wall clear (`clearNow`, default 0.1016 mm = 0.004"; was 0.02 mm allowed inside). Wall clear also still sets the level edges' 2D Chamfer clearance.
- An open edge's two end points no longer count when measuring the break (a face often ends there too, which made a good edge read as uneven).
- Auto tool choice: `chooseTool` tries tools best-first (in this setup, has a tool number, cone reach at least 2x the width, larger) and stops at the first that cuts every wavy edge. `toolWhy` explains the choice. New command `toolChoices` fills the Tool list.
- Drawn chamfers (Skip chamfered off): `drawnChamfers` measures each drawn chamfer on a level edge and Deburr cuts it with one 2D Chamfer per size, named `<setup#>-<NN> Chamfer`. Others, or ones whose angle or size doesn't suit the tool, are problem edges. Edges on a face with no size are skipped.
- Problem edges: drawn red with `view.highlight`; `showLeftOut` takes an `index` to zoom to one edge and returns where it is, what it is and why. The red clears whenever the record is forgotten.
- Panel: Exit CAM closes it on PhysCAD's `workspaceChanged` event; the 2-second check is gone (buttons re-check when the mouse enters the panel). Pick mode is on by default and works only while the panel is open; closing the panel drops the picks.
- Selection: after Deburr the selection is cleared, and for 2 seconds any selection PhysCAD makes by itself is cleared too. A selection that equals one toolpath's edges is not taken as picks (`isToolpathEdges`). Exclude picked unpicks the edges it excludes.
- Default width is now 0.010" (0.254 mm); saved panels with the old 0.25 mm and Wall clear 0 move to the new defaults.
- Tested in PhysCAD on the wavy test part: 16 edges (5 level, 11 wavy) cut 0.121–0.129 mm wide for 0.127 mm asked; Preview then Deburr leaves nothing selected; clicking between the two toolpaths leaves no orange (confirmed on screen).

## 3d-deburr 0.6.6 (2026-11-25)

The plugin is now built as if PhysCAD could already follow the tool path it works out, so it is ready the day PhysCAD adds that. For every wavy or sloped edge it works out where the tool must be at each point to cut a break of one even width, and checks the edge on that path: whether the tool fits, whether it would hit a nearby face, and now also whether the tool's shank or holder would hit the part. Sharp corners partway along an edge are handled too. Edges that even that path could not cut cleanly are left out. The toolpath it actually makes is still a stand-in at one depth, because that is all PhysCAD can follow today, so the break on wavy edges stays uneven until PhysCAD's update.

The panel is simpler. One Deburr button does the work: with no edges picked it finds and deburrs every sharp edge, and with edges picked it deburrs exactly those. Its label says which. Preview shows the edges without making a toolpath. Show problem edges lights up only while the last run's problem edges still apply, and greys out the moment anything changes (a setting, your picks, the part, the setup or the document). A new Remove last deburr button deletes only the toolpaths the last Deburr made and clears your picks, so you can start over. The panel is also shorter: fields sit two per row, the checkboxes share a row, all buttons are the same width, and a progress bar shows while the plugin works.

- One action, `deburr()` (command `createDeburr`): picked edges are all cut and the ones with a problem are listed; with none picked it finds every edge itself. `deburrSelected` is the same but needs picks. The Deburr selected edges button, the Uneven edges checkbox and `keepUneven` / `keepFlagged` are gone.
- Edges the plugin highlighted, or just made a toolpath on, do not count as picks (`quietKey`), so Deburr cannot make a second toolpath on them.
- Even-width tool positions: `tipOffsets` (pointed tools, with an optional `flank` shift, and ball end mills) replaces `evenDepths`. `cutCheck` checks those positions (`checkEven`), with the edge's own direction between samples (`offsetAlong`). `PATH_POINTS` (false for now) will pass them to `cam.op.trace` as `points` chains (`chainOf`).
- Sharp corners inside an edge: the edge is read every 0.25 mm, corners (a turn of more than 12°) are found, and nothing is blended across one. Pocket rim corner: 0.242–0.255 mm with the chamfer mill, was 0.23–0.41.
- Holder and shank check: `toolShape` builds the whole tool (flutes, body, shank, holder rings) and `nearFaceHits` checks all of it. A hit above the flutes is reason `shank`.
- Dev commands `tipPath` and `evenDepth` (flank and ball tools) return the tool path in the shape asked of PhysCAD.
- Show problem edges: main.js keeps the record (`lastRun`); it is forgotten when the document, setup, part shape or picks change, a setting is edited, Clear picks or Clear excluded is pressed, or a new run starts. New commands `problemCount` and `forgetProblems`.
- Remove last deburr: new commands `removeLastDeburr` and `lastDeburr`. Deletes the last Deburr's toolpaths by id, clears picks and problem edges. The button is on only while those toolpaths exist.
- Every PhysCAD request now goes one at a time, even when the panel's background checks run during a Deburr. Once a toolpath is made, nothing after it can turn the run into an error. (Once, Deburr made its toolpath but still reported "PhysCAD couldn't finish"; the cause was not found and it could not be repeated.)
- Progress: PhysCAD's own bar (with Cancel) plus a bar in the panel.
- Hole max 0 now means any size.
- Tested in PhysCAD on the wavy test part: all six top edges pass on the even-width path (0.242–0.261 mm asked 0.25); problem-edge count and its reset on a setting change and on a new pick; Deburr then Remove last deburr, twice, leaving the setup as it was. Not seen on screen yet: the panel itself.

## 3d-deburr 0.6.5 (2026-11-25)

The plugin now recovers by itself when PhysCAD's modeling engine stops. The modeling engine is the part of PhysCAD that does the geometry math. During testing it stopped once in the middle of a search and restarted itself; nothing in the file was lost, but the search ended with an error and had to be run again by hand. The cause is not known, and it happened once in about eight searches.

Now, when the engine stops on one of the plugin's questions about the part, the plugin waits a moment and asks the same question again, up to three tries. In most cases you will not notice anything. If the engine still does not answer, the plugin shows a plain message saying that nothing was lost and to press the button again, and the edges it had already checked are not checked again.

- `run` catches PhysCAD's "modeling engine stopped" error. For a command that only reads the model (`inspect.*`) it waits 1.5 seconds, then 3 seconds, and asks again, up to 3 tries in all.
- A command that changes the file, such as the one that creates a toolpath, is never repeated, so a retry cannot make a duplicate toolpath.
- After the last try the error reads: "PhysCAD's modeling engine stopped while working on this and did not recover. Nothing was lost. Try again: edges already checked are not checked again."
- `findEdges` reports `timing.engineRestarts`: how many times the engine stopped during the search.
- Tested with a simulated engine stop (two stops then an answer; three stops; a stop on a command that changes the file; an unrelated error). A normal search still runs clean in PhysCAD. Not tested against a real engine stop, which cannot be caused on demand.

## 3d-deburr 0.6.4 (2026-11-25)

The plugin now cuts wavy edges instead of refusing them. Until this version it left out any wavy or sloped edge it could not break at an even width, which on the wavy test part was five of the six top edges, so in practice it did very little. Now Find edges and Create deburr include those edges, and Deburr selected edges cuts every edge you pick.

The break on those edges is not an even width, and that is the known problem. PhysCAD's Path toolpath runs the tool's point straight below the edge at one fixed depth. That only gives an even break where the edge is level and the faces beside it are a flat top and a straight wall. Where the edge climbs or the faces lean, the same depth cuts wider or narrower: on the test part, asking for 0.25 mm gives 0.21 to 0.65 mm. The panel says how wide each group of edges will cut, so the result is no surprise.

The fix is waiting on PhysCAD. An even break needs the tool to move up, down and a little sideways as it follows the edge, and a plugin cannot yet give PhysCAD a path like that. PhysCAD's developer has been asked for a way to hand a Path toolpath the exact tool positions to follow. The plugin already works out the depth needed at each point. When that lands, the uneven breaks go away. Until then, check every deburr toolpath in simulation before cutting; PhysCAD shows in red where a Path toolpath cuts into the part.

- Find edges and Create deburr keep 3D edges whose only fault is an uneven cut width. They are marked `uneven: true` and counted in `uneven`. New `keepUneven` option (default true) and an Uneven edges checkbox in the panel; off leaves them out as before.
- Find edges and Create deburr still leave out an edge that climbs too steeply for the tool, where the tool would cut a groove, hit a nearby face or dig into a face beside the edge.
- Deburr selected edges cuts every picked edge, including ones where the tool gouges or hits the part, inside corners and edges that face down. `keepFlagged` now defaults to true; false leaves the failed edges out. The edges with a problem are still listed with the reason, and Show left out highlights them. A picked edge that is not on the part is skipped.
- The panel message gives the cut widths of the even and the uneven 3D edges separately, and Create deburr reports them too.
- The panel has a note that the break on wavy edges is uneven for now.
- README has a section on the problem and what it is waiting on.
- Tested on the wavy test part: Find edges returns all six top edges (five uneven); Deburr selected edges made one Path toolpath on seven picked edges, one of them an inside corner. Not tested: Create deburr, and the panel on screen.

## 3d-deburr 0.6.3 (2026-11-25)

Find edges is faster. On the wavy test part it now takes about 3.4 seconds, down from about 7 seconds on the same PhysCAD version, and it finds exactly the same edges with exactly the same cut widths as before. (An older measurement of 48 seconds no longer holds: PhysCAD itself has become much faster at answering the plugin's questions about curved surfaces.)

A second search is close to instant. The plugin now remembers what it worked out for each edge, so pressing Create deburr right after Find edges no longer repeats the whole search. It forgets those results as soon as the part changes or the setup points a different way, so a changed part is always checked again.

- `cutCheck` finds where each face leaves the tool by halving the distance, about 5 surface lookups per point where it used to make 16 or more. A face still inside the tool at the last step is reported as digging in, as before.
- Which side of an edge a face lies on is tried at every sixth point first, and at every point only when those disagree.
- An edge that is too smooth to need a deburr is dropped before any of that is asked. The side of the first face is only worked out for edges that pass.
- Results are kept per edge until the body (its faces, edges and size) or the setup's tool direction changes. The search reports how many edges it reused.
- `findEdges` returns `timing`: the total time and, for each PhysCAD command, how many calls, how many points and how long.
- Surface lookups are made one at a time; two used to run together in places.
- Test part: 14,156 surface points asked before, 7,360 now. A repeat search takes about 0.03 seconds. `evenDepth` on the pocket rim still gives 0.097 to 0.303 mm.
- Not run after this change: Create deburr and Deburr selected (they add toolpaths to the open file).

## 3d-deburr 0.6.2 (2026-11-25)

This version records a test and the decision that came out of it. Nothing changes in the panel or in the toolpaths the plugin creates.

Most wavy edges are still left out, because PhysCAD's Path toolpath runs at one depth and an even break on a wavy edge needs the depth to change along the edge. On 2026-11-24 a way around that was tried: draw a curve for the toolpath to follow in place of the edge itself. It works only when the edge lies in a flat plane. PhysCAD's Path toolpath does not accept a curve drawn in 3D, and the steep pocket rim would also need the tool moved sideways. The decision is to wait for the requested PhysCAD feature and not build the workaround.

To run that test, the developer command that works out the depth at each point of an edge can now also report where the tool tip would be and how wide a break those positions would cut.

- `evenDepth` has a new `points` option. It returns the tip position at each point of the edge (world mm), whether the edge is a closed loop, and the break those positions would cut (`wouldCut`: width, cut on each face, and the steep, notch, digs and hit counts). It returns them only when every point of the edge has a workable depth.
- `cutCheck` takes an optional list of depths, one per edge point, and checks the edge at those depths. Without it, it checks one depth everywhere, as before.
- `nearFaceHits` uses the same per-point depths when they are given.
- CLAUDE.md records the workaround test and the decision to wait for PhysCAD.

## 3d-deburr 0.6.1 (2026-11-24)

The plugin now has a license. Until now the code was public to read, but nobody else had the legal right to reuse it. It is now under the MIT license, a short, standard license that lets anyone use, change and sell the code as long as the copyright notice stays with it. The reason is practical: PhysCAD's developer has been invited to build 3D deburring into PhysCAD itself using this code, and the license gives him clear, lasting permission to do so.

Nothing about how the plugin works has changed in this version.

- Added `LICENSE` (MIT, copyright 2026 Music City Mfg).
- `plugin.json` now declares `"license": "MIT"`, which PhysCAD shows in its plugin list.
- README has a License section.

## 3d-deburr 0.6.0 (2026-11-24)

3D Deburr now checks every wavy or sloped edge before it cuts it, and only cuts the ones it can do cleanly. Before, it sent every edge it found to a toolpath and hoped. Now it works out how wide the cut would really be at points all along the edge, and leaves an edge out when the width would stray too far from what was asked, when the edge climbs too steeply for the tool's point, when the tool would cut a groove instead of a bevel, or when the tool would run into a wall nearby. Each edge it leaves out is listed with the reason, and a new Show left out button highlights them on the part.

This version is honest rather than complete. On the wavy test part, with a 0.25 mm break and a 1/4" 90° chamfer mill, only the hole rim passes (0.218 to 0.246 mm). The other five top edges would come out anywhere from 0.21 to 0.65 mm wide, so they are left out. An even break on those edges needs the tool to move up, down and sideways as it follows the edge, and PhysCAD's Path toolpath can only run at one depth. The plugin already works out the depth needed at every point; a feature request to PhysCAD asks for a way to hand it over.

- Width math corrected: the cut at a point now counts the tool at every position along the edge (positions 0.025 mm apart), not only the one beside it. Where an edge climbs, the wide part of the cone a little way down the slope cuts too: at a 37.8° climb a 90° tool cuts 1.59 times wider on the top face. Checked against hand-worked cases.
- New reasons a 3D edge is left out: it climbs as steeply as the tool's side; both faces slope away from it (the tip would be buried and cut a V groove); another face nearby ends up inside the tool; a face beside it rises into the tool; the width varies more than the tolerance.
- New Tolerance % setting (default 20): how far the cut width may differ from Width before an edge is left out.
- The bevel width is measured across the bevel face, as the width of a square corner's chamfer with the same face.
- Level edges go to 2D Chamfer only when they are a flat top over a vertical wall all the way along. Any other level edge is treated as a 3D edge and checked.
- New Wall clear setting for the level edges' chamfer toolpath (PhysCAD's 2D Chamfer wall clearance).
- Picked edges get the same checks, plus the inside-corner and facing-down tests. `keepFlagged` cuts them anyway.
- Tool choice: with Tool # blank it prefers a pointed tool the setup already uses, then one with a real tool number. Tools are assigned by id, so a repeated tool number can't pick the wrong tool. The panel names the tool chosen.
- Toolpath names use one more than the highest sequence number in the setup, so they no longer repeat after a delete.
- Edges skipped because only part of them qualifies are listed (`partial`) and shown by Show left out.
- Results give lengths in the document's units in the panel.
- Skip holes and Skip chamfered now work on parts with more than 300 faces.
- Multiple passes on a Path toolpath tested: two passes step down evenly to the full depth.
- PhysCAD is asked for points in batches of 1,500 at most, one request at a time. A heavier version stopped the modeling engine once.
- Developer command `evenDepth`: the tip depth at each point of an edge that would give an even bevel (0.097 to 0.303 mm along the test part's pocket rim for a 0.25 mm break).
- Known limits: Find edges takes about 48 seconds on the wavy test part. Create deburr from the panel, Show left out, and the changed level-edge rule have not been run on a real part yet.

## 3d-deburr 0.5.0 (2026-11-24)

3D Deburr now finds wavy and sloped edges by itself. Before, the automatic search only found edges that sat at one height, so a part with a wavy top had to have its edges clicked one by one. The plugin now walks along every edge of the part, checking it about every 2 mm, and looks at which way the two faces on either side of the edge are pointing at each spot. From that it decides whether the edge is a sharp outside corner that needs a burr removed and whether the tool can reach it from above. This works on every kind of surface, including freeform (spline) surfaces, using the surface-normal and edge-point tools that PhysCAD added for plugins in its latest update.

Create deburr now makes up to two toolpaths. Edges that sit at one height get a regular chamfer toolpath, as before. Wavy or sloped edges get a Path toolpath that runs the tip of a pointed chamfer mill along each edge, just below it. The panel reports how many level and 3D edges it found.

- Edge check rewritten: samples each edge with `inspect.edgePoints` and reads both faces' outward directions with `inspect.surfaceNormals`. Replaces the old flat/cylinder-only math and the spline-wall probe.
- Outside-corner test: steps 0.05 mm across one face to see which way it runs from the edge, then checks it falls away behind the other face.
- An edge is skipped if any point along it is too smooth, an inside corner, or facing down or sideways. Partial cases are reported as "partly ...".
- Edges whose height varies less than 0.01 mm are "level"; the rest are "3D".
- `createDeburr` returns `ops` (a list) instead of a single `name`. It checks that the tool is pointed when 3D edges are found.
- Path-op building and pointed-tool checks are shared between `createDeburr` and `deburrSelected`.
- Panel: "Auto (flat edges)" heading is now "Auto"; Find edges and Create deburr messages show level vs. 3D counts and every op made.
- Tested on the wavy test part: finds all 6 top edges (4 outside edges, the pocket rim and the hole rim). Before, it found none.

## 3d-deburr 0.4.0 (2026-11-23)

First version in this repo: automatic deburr of level edges with a 2D Chamfer operation, deburr of picked edges with a Path operation, pick mode, hole skipping, per-document edge exclusions, multiple passes and skipping of modeled chamfers.

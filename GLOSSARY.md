# SC2 Mapping Reference

A browsable, searchable reference of StarCraft II (and Heroes of the Storm) assets for mappers:
galleries of doodads, sets, effects, terrain, tilesets, cliffs and maps.

## Galleries

**Gallery**:
A page listing every asset of one sort (doodads, sets, effects, HotS doodads, HotS effects,
terrain, tilesets, cliffs, maps) as tiles.
_Avoid_: catalog page, listing

**Searched Gallery**:
A Gallery whose search box runs a Ranked Search beside its name matches.
_Avoid_: smart gallery, AI gallery

**Plain Gallery**:
A Gallery whose search box only matches names and descriptions.
_Avoid_: basic gallery, static gallery

**Doodad Family**:
Heroes of the Storm doodad models whose names differ only in their number (`_00`, `_01`), shown as
one tile with its variations inside.
_Avoid_: group, doodad set

## Units

**Unit**:
An army unit, hero or structure a mapper can place and give to a player, from StarCraft II's melee,
campaign or co-op data, known by its unit id. An id that is only a Form of another Unit is not a Unit
of its own, but what a one-way change makes (a Baneling, a Lair) is. Eggs, cocoons, projectiles,
destructibles, pickups and cutscene characters are not Units here, though the Editor calls them
units too.
_Avoid_: model, actor, character

**Skin**:
An alternate look the game defines for a Unit, which keeps the Unit's id and stats. A co-op
commander's version with an id of its own is another Unit, however alike they look.
_Avoid_: variant, variation, reskin

**Form**:
Another state the same Unit can change into and back from in play, with an id of its own: burrowed,
sieged, lifted off, lowered.
_Avoid_: mode, morph, state

**Race**:
Which side a Unit belongs to: Terran, Protoss, Zerg or Other. Infested and primal Units are Zerg;
hybrids, Xel'Naga and critters are Other.
_Avoid_: faction, side

## Searching

**Ask**:
What a visitor typed into a gallery's search box, in any language.
_Avoid_: query, prompt, search term

**Narrowing**:
The finder's cut of a gallery's items down to the few dozen that best fit an Ask, by keyword and
embeddings, before any ranking.
_Avoid_: retrieval, candidates search

**Jev**:
The TypeSafe model that grades how well each narrowed item fits an Ask, from 0 to 3.
_Avoid_: the ranker, the LLM

**Daily Budget**:
How much the site may spend in one day on Jev's grading and on checking an Ask's language, shared
by every gallery's search.
_Avoid_: quota, spend limit

**Ranked Search**:
A gallery's search for one Ask: its Narrowing, then Jev's grades within the Daily Budget, or the
Narrowing's own order with the reason Jev didn't grade it.
_Avoid_: semantic search, AI search

**Search Index**:
What the build prepares for every Ranked Search ahead of time (each gallery's looks, their
vectors and the embeddings model), so that answering an Ask only embeds the Ask.
_Avoid_: cache, embeddings store

**Kind**:
A gallery's own category of item that a visitor can pick to keep a Ranked Search to (a set's
room or exterior, an effect's burst or beam, a Unit's army, hero or structure).
_Avoid_: type, category

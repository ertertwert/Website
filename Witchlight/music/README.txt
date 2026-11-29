Put your .mp3 files in this folder. The game looks for them by name.

Start with these seven:
  title.mp3      title screen and character creation
  world.mp3      the world map
  town.mp3       towns
  wilds.mp3      outdoor places with enemies
  cave.mp3       caves
  dungeon.mp3    vaults, crypts and the deep places
  encounter.mp3  a fight outdoors (dungeons and caves keep their own music through fights)

A place can have its own tune, which is tried first, for example
thistle.mp3 or hanginglamps.mp3. The full list of names is in the notes
at the top of js/music.js.

Missing files are fine: the game falls back to the generic tune, then to silence.

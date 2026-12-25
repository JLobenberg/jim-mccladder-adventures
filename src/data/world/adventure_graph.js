const hub = "schnitzelfritz_01";
const link = (target, spawnId, unlockFlag, lockedMessage) => ({ target, spawnId, unlockFlag, lockedMessage });
const region = (name, portals) => ({ name, status: "active", portals });
const graves = from => link("dry_graves", from, "dry_sample", "The parish is closed. Follow the leak at the farm first.");
export default {
  startingRegion: "dry_meadow", startingSpawn: "south",
  regions: {
    dry_meadow: region("Barstool Meadow", {
      north: link(hub, "south", "dry_guide", "Speak to Melvin at the bend first."),
      west: link("dry_garden", "east")
    }),
    dry_garden: region("Abandoned Garden", {
      east: link("dry_meadow", "west"), north: graves("south")
    }),
    [hub]: region("Schnitzelfritz Village", {
      south: link("dry_meadow", "north"),
      east: link("dry_farm", "west", "dry_job", "Speak to the mayor and the adviser at the eastern cottage."),
      west: graves("east"),
      north: link("dry_woods", "south", "dry_map", "Flushmore knows the way through the woods.")
    }),
    dry_farm: region("The Common Fields", { west: link(hub, "east") }),
    dry_graves: region("Old Graveyard", { east: link(hub, "west"), south: link("dry_garden","north") }),
    dry_woods: region("Rotten Woods", {
      south: link(hub, "north"),
      east: link("dry_hollow", "west", "dry_trail", "Examine the overturned cart and the eastern trail sign.")
    }),
    dry_hollow: region("The Root Cellar", { west: link("dry_woods", "east") })
  }
};

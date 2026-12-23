const creatures = new Map([
  ["Shipwright", "Slipfin"],
  ["Lorekeeper", "Quillume"],
  ["Pixel Mage", "Prismoth"],
  ["Patch Knight", "Rivetusk"],
  ["Mentor", "Lumoss"],
  ["Guildmaster", "Coronet"],
  ["Builder", "Brickback"],
]);

export function creatureFor(archetype: string) {
  return creatures.get(archetype) ?? "Brickback";
}

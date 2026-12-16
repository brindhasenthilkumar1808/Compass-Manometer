export function createTankNetwork(rig) {
  const left = rig.tanks.left;
  const right = rig.tanks.right;
  return {
    units: new Map([[left.id, left], [right.id, right]]),
    links: [{
      from: left,
      to: right,
      valveOpen: true,
      flowRate: 18,
    }],
  };
}

export function linkedPressureDifference(network) {
  const link = network.links.find((candidate) => candidate.valveOpen);
  return link ? Math.abs(link.from.pressure - link.to.pressure) : 0;
}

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

export function createCrossLink(rigs) {
  if (rigs.length < 2) return null;
  return {
    from: rigs[0].tanks.right,
    to: rigs[1].tanks.left,
    valveOpen: false,
    flowRate: 4,
  };
}

export function stepCrossLink(link, delta) {
  if (!link || !link.valveOpen) return 0;
  const difference = link.from.pressure - link.to.pressure;
  const transfer = Math.sign(difference) * Math.min(Math.abs(difference) / 2, link.flowRate * delta);
  link.from.pressure -= transfer;
  link.to.pressure += transfer;
  return transfer;
}

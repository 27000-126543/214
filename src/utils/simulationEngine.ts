import {
  ParticleTrack,
  EnergyDeposition,
  ChargeCollectionData,
  ParticleType,
  RadiationParams,
  DeviceStructure,
  SensitiveNode,
} from '../types';

const generateId = (): string => Math.random().toString(36).substring(2, 11);

interface ParticleGenerationParams {
  particleType: ParticleType;
  minEnergy: number;
  maxEnergy: number;
  flux: number;
  structure: DeviceStructure;
}

export const generateParticleTrack = (
  params: ParticleGenerationParams,
  particleIndex: number
): ParticleTrack => {
  const { particleType, minEnergy, maxEnergy, structure } = params;
  
  const initialEnergy = minEnergy + Math.random() * (maxEnergy - minEnergy);
  
  const layers = structure.layers;
  const totalThickness = layers.reduce((sum, l) => sum + l.thickness, 0);
  
  const startX = (Math.random() - 0.5) * 20;
  const startY = (Math.random() - 0.5) * 20;
  const startZ = -5;
  
  const angleTheta = Math.random() * Math.PI * 0.1;
  const anglePhi = Math.random() * Math.PI * 2;
  
  const path: { x: number; y: number; z: number; energy: number }[] = [];
  
  let currentX = startX;
  let currentY = startY;
  let currentZ = startZ;
  let currentEnergy = initialEnergy;
  
  const stepSize = 0.2;
  const maxSteps = Math.ceil((totalThickness + 10) / stepSize);
  
  path.push({ x: currentX, y: currentY, z: currentZ, energy: currentEnergy });
  
  for (let i = 0; i < maxSteps && currentEnergy > 0.1; i++) {
    const dx = Math.sin(angleTheta) * Math.cos(anglePhi) * stepSize;
    const dy = Math.sin(angleTheta) * Math.sin(anglePhi) * stepSize;
    const dz = Math.cos(angleTheta) * stepSize;
    
    currentX += dx + (Math.random() - 0.5) * 0.05;
    currentY += dy + (Math.random() - 0.5) * 0.05;
    currentZ += dz;
    
    const energyLoss = stepSize * (0.5 + Math.random() * 0.5) * (initialEnergy / 100);
    currentEnergy = Math.max(0, currentEnergy - energyLoss);
    
    if (i % 3 === 0 || currentEnergy <= 0.1) {
      path.push({ x: currentX, y: currentY, z: currentZ, energy: currentEnergy });
    }
  }
  
  return {
    id: generateId(),
    simulationId: 'sim-current',
    particleId: `p-${particleIndex}`,
    particleType,
    initialEnergy,
    path,
  };
};

export const generateParticleTracks = (
  radiationParams: RadiationParams,
  structure: DeviceStructure,
  count: number = 100
): ParticleTrack[] => {
  const tracks: ParticleTrack[] = [];
  const energySpectrum = radiationParams.energySpectrum;
  const minEnergy = Math.min(...energySpectrum.map(e => e.energy));
  const maxEnergy = Math.max(...energySpectrum.map(e => e.energy));
  
  for (let i = 0; i < count; i++) {
    tracks.push(
      generateParticleTrack(
        {
          particleType: radiationParams.particleType,
          minEnergy,
          maxEnergy,
          flux: radiationParams.flux,
          structure,
        },
        i
      )
    );
  }
  
  return tracks;
};

export const generateEnergyDepositions = (
  tracks: ParticleTrack[],
  structure: DeviceStructure
): EnergyDeposition[] => {
  const depositions: EnergyDeposition[] = [];
  
  tracks.forEach((track) => {
    track.path.forEach((point, index) => {
      if (index > 0 && Math.random() > 0.7) {
        const prevPoint = track.path[index - 1];
        const energyDeposited = prevPoint.energy - point.energy;
        
        if (energyDeposited > 0.01) {
          depositions.push({
            id: generateId(),
            simulationId: track.simulationId,
            position: {
              x: (point.x + prevPoint.x) / 2,
              y: (point.y + prevPoint.y) / 2,
              z: (point.z + prevPoint.z) / 2,
            },
            energy: energyDeposited,
            particleType: track.particleType,
          });
        }
      }
    });
  });
  
  return depositions;
};

export const calculateChargeCollection = (
  tracks: ParticleTrack[],
  sensitiveNodes: SensitiveNode[],
  progress: number
): ChargeCollectionData[] => {
  const collectionEfficiency = 0.1 + progress * 0.008;
  
  return sensitiveNodes.map((node) => {
    let totalCharge = 0;
    
    tracks.forEach((track) => {
      track.path.forEach((point) => {
        const distance = Math.sqrt(
          Math.pow(point.x - node.position.x, 2) +
          Math.pow(point.y - node.position.y, 2) +
          Math.pow(point.z - node.position.z, 2)
        );
        
        if (distance < 1.5) {
          const chargeFraction = (1 - distance / 1.5) * collectionEfficiency;
          totalCharge += point.energy * chargeFraction * 0.01;
        }
      });
    });
    
    const noise = (Math.random() - 0.5) * 0.02;
    const finalCharge = Math.max(0.01, totalCharge + noise);
    
    return {
      nodeId: node.id,
      nodeName: node.name,
      charge: parseFloat(finalCharge.toFixed(4)),
      threshold: node.threshold,
      exceeded: finalCharge > node.threshold,
    };
  });
};

export const calculateErrorRate = (
  chargeCollection: ChargeCollectionData[],
  hardeningLevel: number = 0
): number => {
  const exceededCount = chargeCollection.filter((c) => c.exceeded).length;
  const totalNodes = chargeCollection.length;
  const baseErrorRate = (exceededCount / totalNodes) * 1e-5;
  const hardeningFactor = 1 - hardeningLevel * 0.15;
  
  return Math.max(1e-10, baseErrorRate * hardeningFactor);
};

export const calculateCrossSection = (
  tracks: ParticleTrack[],
  errorRate: number
): number => {
  const avgEnergy = tracks.reduce((sum, t) => sum + t.initialEnergy, 0) / tracks.length;
  const baseCrossSection = 1e-8 * (avgEnergy / 50) * 0.5;
  
  return baseCrossSection * (1 + errorRate * 1e5);
};

export const calculateLatchupProbability = (
  chargeCollection: ChargeCollectionData[],
  structure: DeviceStructure
): number => {
  const maxCharge = Math.max(...chargeCollection.map((c) => c.charge));
  const avgCharge = chargeCollection.reduce((sum, c) => sum + c.charge, 0) / chargeCollection.length;
  const layerCount = structure.layers.length;
  
  const baseProbability = (maxCharge * avgCharge * layerCount) / 100;
  
  return Math.min(0.5, Math.max(0.001, baseProbability));
};

export const runSimulationStep = (
  currentProgress: number,
  radiationParams: RadiationParams,
  structure: DeviceStructure,
  existingTracks: ParticleTrack[] = [],
  existingChargeData: ChargeCollectionData[] = []
): {
  progress: number;
  tracks: ParticleTrack[];
  chargeCollection: ChargeCollectionData[];
  energyDepositions: EnergyDeposition[];
} => {
  const newProgress = Math.min(100, currentProgress + Math.random() * 5 + 2);
  
  const tracksToGenerate = Math.floor(newProgress / 2) - existingTracks.length;
  const newTracks = tracksToGenerate > 0
    ? generateParticleTracks(radiationParams, structure, Math.min(tracksToGenerate, 20))
    : [];
  
  const allTracks = [...existingTracks, ...newTracks];
  
  const chargeCollection = calculateChargeCollection(
    allTracks,
    structure.sensitiveNodes,
    newProgress
  );
  
  const energyDepositions = generateEnergyDepositions(allTracks, structure);
  
  return {
    progress: newProgress,
    tracks: allTracks,
    chargeCollection,
    energyDepositions,
  };
};

export const simulateHardeningEffect = (
  baseChargeCollection: ChargeCollectionData[],
  appliedMeasureCount: number
): ChargeCollectionData[] => {
  const reductionFactor = 1 - appliedMeasureCount * 0.12;
  
  return baseChargeCollection.map((c) => ({
    ...c,
    charge: parseFloat((c.charge * reductionFactor).toFixed(4)),
    exceeded: c.charge * reductionFactor > c.threshold,
  }));
};

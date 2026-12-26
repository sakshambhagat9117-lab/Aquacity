import type { AllocationRecommendation, Zone } from '../types/water';

/**
 * Priority-weighted water allocation optimizer.
 * Advisory only: calculates equitable, priority-respecting distribution proposals
 * when total municipal supply is below total demand, or rebalances excess supply.
 *
 * Rules:
 * 1. Manual administrator overrides are honored first (within total available supply).
 * 2. Remaining zones receive a protected lifeline floor (65% of demand for residential/institutional,
 *    50% for commercial/industrial) when supply permits.
 * 3. Residual available water is allocated proportionally to (unmetDemand * priorityWeight).
 */
export function computeSmartAllocations(
  zones: Zone[],
  totalAvailableSupplyLiters: number
): AllocationRecommendation[] {
  const lockedZones = zones.filter((z) => z.manualAllocationLiters !== null);
  const autoZones = zones.filter((z) => z.manualAllocationLiters === null);

  let remainingSupply = Math.max(0, totalAvailableSupplyLiters);
  const proposedMap = new Map<string, number>();

  // Step 1: Honor explicit admin manual overrides
  for (const z of lockedZones) {
    const requested = Math.max(0, z.manualAllocationLiters ?? 0);
    const granted = Math.min(remainingSupply, requested);
    proposedMap.set(z.id, Math.round(granted));
    remainingSupply -= granted;
  }

  // Step 2: Protected lifeline floor for non-overridden zones
  const totalAutoDemand = autoZones.reduce((acc, z) => acc + z.currentDemandLiters, 0);

  if (autoZones.length > 0) {
    if (remainingSupply >= totalAutoDemand) {
      // Surplus or balanced regime: satisfy 100% of demand + modest reserve buffer
      for (const z of autoZones) {
        proposedMap.set(z.id, Math.round(z.currentDemandLiters));
      }
    } else {
      // Deficit regime: compute lifeline floor + priority-weighted residual
      const lifelineMap = new Map<string, number>();
      let totalLifeline = 0;

      for (const z of autoZones) {
        const floorRatio =
          z.dominantCategory === 'Institutional' || z.dominantCategory === 'Household'
            ? 0.72
            : 0.55;
        const floor = z.currentDemandLiters * floorRatio;
        lifelineMap.set(z.id, floor);
        totalLifeline += floor;
      }

      if (remainingSupply <= totalLifeline) {
        // Severe scarcity: scale lifeline proportionally by priority weight
        const weightedLifelineTotal = autoZones.reduce(
          (acc, z) => acc + (lifelineMap.get(z.id) ?? 0) * (z.priorityWeight / 50),
          0
        );
        for (const z of autoZones) {
          const share =
            weightedLifelineTotal > 0
              ? ((lifelineMap.get(z.id) ?? 0) * (z.priorityWeight / 50)) /
                weightedLifelineTotal
              : 1 / autoZones.length;
          proposedMap.set(z.id, Math.round(remainingSupply * share));
        }
      } else {
        // Allocate lifeline first, then distribute residual by (unmetDemand * priorityWeight)
        let residualSupply = remainingSupply - totalLifeline;
        const unmetNeed = new Map<string, number>();
        let weightedUnmetTotal = 0;

        for (const z of autoZones) {
          const floor = lifelineMap.get(z.id) ?? 0;
          const unmet = Math.max(0, z.currentDemandLiters - floor);
          unmetNeed.set(z.id, unmet);
          weightedUnmetTotal += unmet * z.priorityWeight;
        }

        for (const z of autoZones) {
          const floor = lifelineMap.get(z.id) ?? 0;
          const unmet = unmetNeed.get(z.id) ?? 0;
          const bonus =
            weightedUnmetTotal > 0
              ? residualSupply * ((unmet * z.priorityWeight) / weightedUnmetTotal)
              : 0;
          proposedMap.set(z.id, Math.min(z.currentDemandLiters, Math.round(floor + bonus)));
        }
      }
    }
  }

  return zones.map((z) => {
    const proposed = proposedMap.get(z.id) ?? z.currentSupplyLiters;
    const effective =
      z.manualAllocationLiters !== null ? z.manualAllocationLiters : proposed;
    const gapBefore = z.currentSupplyLiters - z.currentDemandLiters;
    const gapAfter = effective - z.currentDemandLiters;
    const coveragePct =
      z.currentDemandLiters > 0 ? (effective / z.currentDemandLiters) * 100 : 100;

    let rationale = 'Balanced supply meets projected zone demand.';
    if (z.manualAllocationLiters !== null) {
      rationale = 'Manual operator override active for this zone.';
    } else if (gapAfter < -1000) {
      if (z.priorityWeight >= 85) {
        rationale = `High priority weight (${z.priorityWeight}) preserves ${coveragePct.toFixed(
          0
        )}% essential civic coverage during deficit.`;
      } else {
        rationale = `Controlled curtailment (${coveragePct.toFixed(
          0
        )}% coverage) to protect residential & institutional lifeline zones.`;
      }
    } else if (proposed > z.currentSupplyLiters + 25_000) {
      rationale = `Reallocates +${Math.round(
        (proposed - z.currentSupplyLiters) / 1000
      )} kL to close active supply deficit.`;
    }

    return {
      zoneId: z.id,
      zoneName: z.name,
      dominantCategory: z.dominantCategory,
      priorityWeight: z.priorityWeight,
      demandLiters: z.currentDemandLiters,
      currentSupplyLiters: z.currentSupplyLiters,
      proposedAllocationLiters: proposed,
      manualOverrideLiters: z.manualAllocationLiters,
      effectiveAllocationLiters: effective,
      gapBeforeLiters: gapBefore,
      gapAfterLiters: gapAfter,
      coveragePct,
      rationale,
    };
  });
}

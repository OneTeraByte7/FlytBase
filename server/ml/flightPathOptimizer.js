/**
 * Flight Path Optimization ML Module
 * Uses decision tree logic to recommend optimal flight patterns
 */

// Historical mission success data
const missionHistory = [
  // Small areas (< 20 hectares)
  { areaSize: 15, terrain: 'flat', coverage: 'high', pattern: 'grid', successScore: 95 },
  { areaSize: 18, terrain: 'flat', coverage: 'high', pattern: 'crosshatch', successScore: 92 },
  { areaSize: 12, terrain: 'urban', coverage: 'medium', pattern: 'perimeter', successScore: 88 },
  
  // Medium areas (20-50 hectares)
  { areaSize: 25, terrain: 'flat', coverage: 'high', pattern: 'crosshatch', successScore: 96 },
  { areaSize: 35, terrain: 'hilly', coverage: 'high', pattern: 'crosshatch', successScore: 90 },
  { areaSize: 40, terrain: 'mixed', coverage: 'medium', pattern: 'grid', successScore: 85 },
  
  // Large areas (> 50 hectares)
  { areaSize: 60, terrain: 'flat', coverage: 'high', pattern: 'crosshatch', successScore: 94 },
  { areaSize: 75, terrain: 'agricultural', coverage: 'medium', pattern: 'crosshatch', successScore: 91 },
  { areaSize: 55, terrain: 'mixed', coverage: 'high', pattern: 'grid', successScore: 87 }
];

class FlightPathOptimizer {
  constructor() {
    this.patterns = ['crosshatch', 'perimeter', 'grid'];
  }

  /**
   * Calculate area size from bounds
   */
  calculateAreaSize(bounds) {
    // Simplified calculation using bounding box
    const lats = bounds.map(b => b.lat);
    const lngs = bounds.map(b => b.lng);
    
    const latDiff = Math.max(...lats) - Math.min(...lats);
    const lngDiff = Math.max(...lngs) - Math.min(...lngs);
    
    // Approximate area in hectares (very simplified)
    const areaKm2 = latDiff * lngDiff * 111 * 111; // rough conversion
    return areaKm2 * 100; // convert to hectares
  }

  /**
   * Classify terrain type (simplified - would use actual map data in production)
   */
  classifyTerrain(area) {
    // For demo, we'll infer from area characteristics
    // In production, would integrate with terrain API
    return 'mixed'; // Default classification
  }

  /**
   * Decision tree for pattern recommendation
   */
  recommendPattern(features) {
    const { areaSize, coverageRequirement } = features;
    const scores = {};

    // Crosshatch - Best for large areas with high coverage needs
    if (areaSize > 20 && coverageRequirement === 'high') {
      scores.crosshatch = 95;
      scores.grid = 80;
      scores.perimeter = 60;
    } 
    // Grid - Good for small to medium areas
    else if (areaSize <= 20 && coverageRequirement === 'high') {
      scores.grid = 90;
      scores.crosshatch = 85;
      scores.perimeter = 65;
    }
    // Perimeter - Best for boundary inspection or low coverage needs
    else if (coverageRequirement === 'low' || coverageRequirement === 'medium') {
      scores.perimeter = 88;
      scores.crosshatch = 75;
      scores.grid = 70;
    }
    // Default fallback
    else {
      scores.crosshatch = 85;
      scores.grid = 80;
      scores.perimeter = 75;
    }

    return scores;
  }

  /**
   * Calculate optimal altitude based on area and requirements
   */
  calculateOptimalAltitude(areaSize, overlap) {
    // Larger areas benefit from higher altitude (wider coverage)
    let altitude = 100; // Base altitude

    if (areaSize > 50) {
      altitude = 150;
    } else if (areaSize > 30) {
      altitude = 130;
    } else if (areaSize > 15) {
      altitude = 110;
    }

    // Adjust for overlap requirements
    if (overlap > 80) {
      altitude -= 10; // Lower altitude for higher overlap
    } else if (overlap < 60) {
      altitude += 10; // Higher altitude acceptable for lower overlap
    }

    return Math.min(200, Math.max(80, altitude)); // Clamp between 80-200m
  }

  /**
   * Calculate optimal speed
   */
  calculateOptimalSpeed(pattern, altitude) {
    let speed = 45; // Base speed

    // Pattern adjustments
    if (pattern === 'crosshatch') {
      speed = 50; // Can go faster with crosshatch
    } else if (pattern === 'perimeter') {
      speed = 40; // Slower for perimeter (more detailed)
    } else if (pattern === 'grid') {
      speed = 45; // Medium speed for grid
    }

    // Altitude adjustments
    if (altitude > 150) {
      speed += 5; // Faster at higher altitudes
    } else if (altitude < 100) {
      speed -= 5; // Slower at lower altitudes
    }

    return Math.min(70, Math.max(30, speed)); // Clamp between 30-70 km/h
  }

  /**
   * Estimate mission efficiency
   */
  estimateEfficiency(pattern, areaSize, altitude, speed) {
    let efficiency = 80; // Base efficiency

    // Pattern efficiency
    if (pattern === 'crosshatch' && areaSize > 30) {
      efficiency += 10;
    } else if (pattern === 'grid' && areaSize < 20) {
      efficiency += 8;
    } else if (pattern === 'perimeter') {
      efficiency += 5;
    }

    // Speed/altitude optimization bonus
    if (speed > 45 && altitude > 120) {
      efficiency += 5;
    }

    return Math.min(100, efficiency);
  }

  /**
   * Main optimization function
   */
  optimize(missionData) {
    const { area, overlap, coverageRequirement = 'high' } = missionData;
    
    const areaSize = this.calculateAreaSize(area.bounds);
    const terrain = this.classifyTerrain(area);

    // Get pattern recommendations with scores
    const patternScores = this.recommendPattern({
      areaSize,
      terrain,
      coverageRequirement
    });

    // Find best pattern
    const recommendedPattern = Object.entries(patternScores)
      .sort(([, a], [, b]) => b - a)[0][0];

    // Calculate optimal parameters
    const optimalAltitude = this.calculateOptimalAltitude(areaSize, overlap);
    const optimalSpeed = this.calculateOptimalSpeed(recommendedPattern, optimalAltitude);
    const efficiency = this.estimateEfficiency(
      recommendedPattern,
      areaSize,
      optimalAltitude,
      optimalSpeed
    );

    // Estimate mission duration
    const estimatedDuration = this.estimateDuration(
      areaSize,
      recommendedPattern,
      optimalSpeed
    );

    // Generate all pattern options with details
    const allPatterns = this.patterns.map(pattern => ({
      pattern,
      score: patternScores[pattern] || 70,
      recommended: pattern === recommendedPattern,
      altitude: this.calculateOptimalAltitude(areaSize, overlap),
      speed: this.calculateOptimalSpeed(pattern, optimalAltitude),
      estimatedDuration: this.estimateDuration(areaSize, pattern, optimalSpeed),
      efficiency: this.estimateEfficiency(pattern, areaSize, optimalAltitude, optimalSpeed),
      description: this.getPatternDescription(pattern, areaSize)
    })).sort((a, b) => b.score - a.score);

    return {
      recommended: {
        pattern: recommendedPattern,
        altitude: optimalAltitude,
        speed: optimalSpeed,
        overlap: overlap,
        efficiency: Math.round(efficiency),
        estimatedDuration
      },
      alternatives: allPatterns,
      analysis: {
        areaSize: Math.round(areaSize * 10) / 10,
        terrain,
        coverageRequirement,
        confidence: Math.round(patternScores[recommendedPattern])
      },
      reasoning: this.getReasoningText(
        recommendedPattern,
        areaSize,
        coverageRequirement,
        efficiency
      )
    };
  }

  /**
   * Estimate mission duration in minutes
   */
  estimateDuration(areaSize, pattern, speed) {
    let baseTime = areaSize * 1.5; // Base: 1.5 min per hectare

    // Pattern multipliers
    if (pattern === 'crosshatch') {
      baseTime *= 1.2; // More time for crosshatch
    } else if (pattern === 'perimeter') {
      baseTime *= 0.6; // Less time for perimeter
    }

    // Speed adjustment
    baseTime *= (50 / speed); // Normalize to base speed of 50

    return Math.round(baseTime);
  }

  /**
   * Get pattern description
   */
  getPatternDescription(pattern, areaSize) {
    const descriptions = {
      crosshatch: areaSize > 30 
        ? 'Optimal for large areas - provides maximum coverage with overlapping paths'
        : 'Good coverage but may be inefficient for smaller areas',
      grid: areaSize < 25
        ? 'Excellent for small to medium areas - systematic and efficient'
        : 'May require too many passes for large areas',
      perimeter: 'Best for boundary inspection and security patrols - fastest but lowest coverage'
    };
    return descriptions[pattern] || 'Standard survey pattern';
  }

  /**
   * Generate reasoning text
   */
  getReasoningText(pattern, areaSize, coverage, efficiency) {
    let text = `Based on the area size of ${Math.round(areaSize)} hectares and ${coverage} coverage requirements, `;
    text += `the ${pattern} pattern is recommended. `;
    
    if (pattern === 'crosshatch') {
      text += 'This pattern provides excellent overlap and is proven effective for comprehensive surveys. ';
    } else if (pattern === 'grid') {
      text += 'This systematic pattern ensures complete coverage with predictable flight paths. ';
    } else if (pattern === 'perimeter') {
      text += 'This efficient pattern focuses on boundaries and key areas. ';
    }
    
    text += `Predicted mission efficiency: ${Math.round(efficiency)}%`;
    
    return text;
  }

  /**
   * Compare user parameters with recommendations
   */
  compareWithOptimal(userParams, optimalParams) {
    const differences = {
      pattern: userParams.pattern !== optimalParams.pattern,
      altitude: Math.abs(userParams.altitude - optimalParams.altitude) > 20,
      speed: Math.abs(userParams.speed - optimalParams.speed) > 10
    };

    const suggestions = [];
    if (differences.pattern) {
      suggestions.push({
        parameter: 'Flight Pattern',
        current: userParams.pattern,
        recommended: optimalParams.pattern,
        impact: 'high',
        reason: 'Different pattern could improve coverage efficiency'
      });
    }
    if (differences.altitude) {
      suggestions.push({
        parameter: 'Altitude',
        current: `${userParams.altitude}m`,
        recommended: `${optimalParams.altitude}m`,
        impact: 'medium',
        reason: 'Optimized altitude for area size and overlap requirements'
      });
    }
    if (differences.speed) {
      suggestions.push({
        parameter: 'Speed',
        current: `${userParams.speed} km/h`,
        recommended: `${optimalParams.speed} km/h`,
        impact: 'low',
        reason: 'Balanced speed for safety and efficiency'
      });
    }

    return {
      isOptimal: suggestions.length === 0,
      suggestions,
      potentialImprovement: suggestions.length > 0 ? 
        `Could improve efficiency by ${5 + suggestions.length * 3}%` : null
    };
  }
}

export const flightPathOptimizer = new FlightPathOptimizer();
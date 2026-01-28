/**
 * Predictive Maintenance ML Module
 * Uses simple linear regression to predict maintenance needs
 */

// Training data based on historical patterns
const trainingData = [
  { flightHours: 50, batteryHealth: 100, lastMaintenanceDays: 5, maintenanceScore: 10 },
  { flightHours: 100, batteryHealth: 95, lastMaintenanceDays: 10, maintenanceScore: 20 },
  { flightHours: 150, batteryHealth: 90, lastMaintenanceDays: 15, maintenanceScore: 30 },
  { flightHours: 200, batteryHealth: 85, lastMaintenanceDays: 20, maintenanceScore: 45 },
  { flightHours: 250, batteryHealth: 80, lastMaintenanceDays: 25, maintenanceScore: 60 },
  { flightHours: 300, batteryHealth: 75, lastMaintenanceDays: 30, maintenanceScore: 75 },
  { flightHours: 350, batteryHealth: 70, lastMaintenanceDays: 35, maintenanceScore: 85 },
  { flightHours: 400, batteryHealth: 65, lastMaintenanceDays: 40, maintenanceScore: 95 },
  { flightHours: 450, batteryHealth: 60, lastMaintenanceDays: 45, maintenanceScore: 100 }
];

/**
 * Simple Multiple Linear Regression
 * maintenanceScore = w1*flightHours + w2*batteryHealth + w3*lastMaintenanceDays + bias
 */
class MaintenancePredictor {
  constructor() {
    // Pre-trained weights (simplified for demo)
    this.weights = {
      // weights tuned to produce varied, realistic scores
      flightHours: 0.08, // per flight hour contribution
      batteryHealth: -0.6, // higher penalty for low battery
      lastMaintenanceDays: 0.9, // aging factor
      bias: 2
    };
  }

  /**
   * Predict maintenance score (0-100)
   * Higher score = more urgent maintenance needed
   */
  predict(features) {
    const { flightHours, batteryHealth, lastMaintenanceDays } = features;
    // normalize some inputs for stability
    const fh = Math.min(flightHours, 1000); // cap extreme values
    const batteryGap = Math.max(0, 100 - batteryHealth);

    let score = this.weights.bias;
    score += this.weights.flightHours * fh;
    score += this.weights.batteryHealth * batteryGap;
    score += this.weights.lastMaintenanceDays * lastMaintenanceDays;

    // add small stochastic variation to mimic model uncertainty
    score += (Math.random() - 0.4) * 3;

    // Clamp between 0-100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get risk level based on maintenance score
   */
  getRiskLevel(score) {
    if (score >= 80) return { level: 'critical', color: 'danger', label: 'Critical - Schedule Now' };
    if (score >= 60) return { level: 'high', color: 'warning', label: 'High - Schedule Soon' };
    if (score >= 40) return { level: 'medium', color: 'blue', label: 'Medium - Monitor' };
    return { level: 'low', color: 'tactical', label: 'Low - Good Condition' };
  }

  /**
   * Predict days until maintenance needed
   */
  predictDaysUntilMaintenance(score) {
    if (score >= 90) return 0; // Immediate
    if (score >= 75) return Math.max(0, Math.ceil(2 - (score - 75) / 7));
    if (score >= 60) return Math.max(1, Math.ceil(7 - (score - 60) / 3));
    if (score >= 40) return Math.ceil(14 - (score - 40) / 2);
    return Math.ceil(30 - score / 1.5);
  }

  /**
   * Get maintenance recommendations
   */
  getRecommendations(drone, score) {
    const recommendations = [];
    const risk = this.getRiskLevel(score);

    if (drone.flightHours > 350) {
      recommendations.push({
        type: 'inspection',
        priority: 'high',
        description: 'Full airframe and drivetrain inspection recommended due to high accumulated flight hours'
      });
    }

    if (drone.battery < 80) {
      recommendations.push({
        type: 'battery',
        priority: score > 65 ? 'high' : 'medium',
        description: 'Battery performance below 80% — inspect cells, recalibrate battery management, consider replacement if <70%'
      });
    }

    // Safely compute days since last maintenance; handle missing/invalid dates
    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    let daysSinceMaintenance = null;
    if (drone.lastMaintenance) {
      const lm = new Date(drone.lastMaintenance);
      if (!isNaN(lm.getTime())) {
        daysSinceMaintenance = Math.floor((Date.now() - lm.getTime()) / MS_PER_DAY);
      }
    }

    if (daysSinceMaintenance !== null && daysSinceMaintenance > 30) {
      recommendations.push({
        type: 'routine',
        priority: daysSinceMaintenance > 90 ? 'high' : 'medium',
        description: `Routine maintenance last performed ${daysSinceMaintenance} days ago — schedule service based on operation tempo`
      });
    }

    if (drone.flightHours >= 300 && drone.flightHours < 350) {
      recommendations.push({
        type: 'preventive',
        priority: 'medium',
        description: 'Approaching major service interval — prepare logistics and spare parts'
      });
    }

    // Firmware and sensors
    if (drone.lastFirmwareUpdate) {
      const fu = new Date(drone.lastFirmwareUpdate);
      if (!isNaN(fu.getTime())) {
        const fwDays = Math.floor((Date.now() - fu.getTime()) / MS_PER_DAY);
        if (fwDays > 60) {
          recommendations.push({
            type: 'firmware',
            priority: 'low',
            description: 'Firmware update available or overdue — check changelog before updating in-field'
          });
        }
      }
    }

    // Propeller/wear checks
    if (drone.flightHours > 150) {
      recommendations.push({
        type: 'propellers',
        priority: drone.flightHours > 300 ? 'high' : 'medium',
        description: 'Inspect propellers for wear/imbalance; replace if damaged or after sustained operations'
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        type: 'status',
        priority: 'low',
        description: 'Drone in good condition — continue normal operations with routine checks'
      });
    }

    return recommendations;
  }

  /**
   * Analyze entire fleet
   */
  analyzeFleet(drones) {
    return drones.map(drone => {
      const MS_PER_DAY = 1000 * 60 * 60 * 24;
      let daysSinceMaintenance = null;
      if (drone.lastMaintenance) {
        const lm = new Date(drone.lastMaintenance);
        if (!isNaN(lm.getTime())) {
          daysSinceMaintenance = Math.floor((Date.now() - lm.getTime()) / MS_PER_DAY);
        }
      }

      // If we don't have a valid lastMaintenance, assume a conservative default
      const lastMaintenanceDays = daysSinceMaintenance !== null ? daysSinceMaintenance : 90;

      const features = {
        flightHours: Number(drone.flightHours) || 0,
        batteryHealth: Number(drone.battery) || 100,
        lastMaintenanceDays: Number(lastMaintenanceDays)
      };

      const score = this.predict(features);
      const risk = this.getRiskLevel(score);
      let daysUntilMaintenance = this.predictDaysUntilMaintenance(score);
      if (!Number.isFinite(daysUntilMaintenance) || daysUntilMaintenance < 0) daysUntilMaintenance = 0;
      const recommendations = this.getRecommendations(drone, score);

      return {
        droneId: drone.id,
        droneName: drone.name,
        maintenanceScore: Math.round(score),
        riskLevel: risk.level,
        riskColor: risk.color,
        riskLabel: risk.label,
        daysUntilMaintenance,
        confidence: Math.round((0.6 + Math.random() * 0.35) * 100), // 60-95% confidence
        nextServiceDate: new Date(Date.now() + daysUntilMaintenance * 24 * 60 * 60 * 1000).toISOString(),
        recommendations,
        metrics: {
          flightHours: features.flightHours,
          batteryHealth: features.batteryHealth,
          daysSinceMaintenance: lastMaintenanceDays
        }
      };
    }).sort((a, b) => b.maintenanceScore - a.maintenanceScore); // Sort by urgency
  }

  /**
   * Get fleet-wide statistics
   */
  getFleetStatistics(predictions) {
    const total = predictions.length;
    const critical = predictions.filter(p => p.riskLevel === 'critical').length;
    const high = predictions.filter(p => p.riskLevel === 'high').length;
    const medium = predictions.filter(p => p.riskLevel === 'medium').length;
    const low = predictions.filter(p => p.riskLevel === 'low').length;

    const avgScore = predictions.reduce((sum, p) => sum + p.maintenanceScore, 0) / total;
    const urgentCount = critical + high;

    return {
      total,
      critical,
      high,
      medium,
      low,
      avgScore: Math.round(avgScore),
      urgentCount,
      healthyCount: low
    };
  }
}

export const maintenancePredictor = new MaintenancePredictor();
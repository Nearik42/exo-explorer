export interface PlanetHabitability {
  id: string;
  name: string;
  subtitle: string;
  type: "moon" | "planet" | "exoplanet";
  parent?: string;
  theme: "ocean" | "cosmic";
  conditions: {
    surfaceTemp: { min: number; max: number; unit: "K" };
    pressure: { value: number; unit: "atm" };
    gravity: { value: number; unit: "g" };
    atmosphere: string[];
    water: "confirmed" | "likely" | "possible" | "none";
    energySources: string[];
  };
  habitability: {
    score: number;
    confidence: "high" | "medium" | "low";
    factors: {
      water: number;
      energy: number;
      chemistry: number;
      stability: number;
    };
  };
  biosignatures: {
    detected: string[];
    theoretical: string[];
  };
  speculativeBiology: {
    mostLikely: string;
    scenarios: Array<{
      name: string;
      description: string;
      expertDetail: string;
      plausibility: number;
      earthAnalog: string;
      sources: string[];
    }>;
  };
  missions: Array<{
    name: string;
    agency: string;
    status: "active" | "planned" | "completed";
    year: number;
    relevance: string;
  }>;
  articles: string[];
}

import type { z } from 'zod';
import {
  PlantAnalysisSchema,
  PlantIdentificationSchema,
  VisualObservationSchema,
  PossibleIssueSchema,
  PlantRecommendationSchema,
  OverallAssessmentSchema,
} from '../schemas/plant-analysis.schema.js';

export type PlantAnalysis = z.infer<typeof PlantAnalysisSchema>;
export type PlantIdentification = z.infer<typeof PlantIdentificationSchema>;
export type VisualObservation = z.infer<typeof VisualObservationSchema>;
export type PossibleIssue = z.infer<typeof PossibleIssueSchema>;
export type PlantRecommendation = z.infer<typeof PlantRecommendationSchema>;
export type OverallAssessment = z.infer<typeof OverallAssessmentSchema>;

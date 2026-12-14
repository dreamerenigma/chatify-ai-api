
import { z } from 'zod';

export const ConfidenceSchema = z.enum(['low', 'medium', 'high']);
export const SeveritySchema = z.enum(['none', 'mild', 'moderate', 'severe', 'unknown']);
export const PrioritySchema = z.enum(['low', 'normal', 'high', 'urgent']);

// --------------------------------------------------
// Plant identification
// --------------------------------------------------
export const PlantIdentificationSchema = z.object({
  commonName: z.string().nullable(),
  scientificName: z.string().nullable(),
  confidence: ConfidenceSchema,
  evidence: z.array(z.string().max(150)).max(3),
  alternatives: z.array(z.string().max(100)).max(3),
}).strict();

// --------------------------------------------------
// Visual observations
// --------------------------------------------------
export const VisualObservationSchema = z.object({
  category: z.enum(['color', 'shape', 'stem', 'leaves', 'spines', 'flowers', 'spots', 'damage', 'pests', 'soil_surface', 'growth', 'other']),
  description: z.string().min(1).max(250),
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
}).strict();

// --------------------------------------------------
// Possible issues
// --------------------------------------------------
export const PossibleIssueSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  evidence: z.array(z.string()),
  confidence: ConfidenceSchema,
  severity: SeveritySchema,
  needsVerification: z.boolean(),
  verificationMethod: z.string().nullable(),
}).strict();

// --------------------------------------------------
// Recommendations
// --------------------------------------------------
export const PlantRecommendationSchema = z.object({
  action: z.string().min(1),
  description: z.string(),
  priority: PrioritySchema,
  reason: z.string(),
  relatedIssue: z.string().nullable(),
  requiresUserConfirmation: z.boolean(),
}).strict();

// --------------------------------------------------
// Overall assessment
// --------------------------------------------------
export const OverallAssessmentSchema = z.object({
  status: z.enum(['no_obvious_visual_issues', 'possible_concern', 'visible_concern', 'insufficient_information']),
  confidence: ConfidenceSchema,
  summary: z.string().min(1),
}).strict();

// --------------------------------------------------
// Main analysis schema
// --------------------------------------------------
export const PlantAnalysisSchema = z.object({
  schemaVersion: z.literal('1.0'),
  plantIdentification: PlantIdentificationSchema,
  visualObservations: z.array(VisualObservationSchema).max(5),
  possibleIssues: z.array(PossibleIssueSchema).max(3),
  recommendations: z.array(PlantRecommendationSchema).max(3),
  overallAssessment: OverallAssessmentSchema,
  limitations: z.array(z.string().max(200)).max(4),
}).strict();

// --------------------------------------------------
// Runtime validation helper
// --------------------------------------------------
export function validatePlantAnalysis(input: unknown) {
  return PlantAnalysisSchema.safeParse(input);
}

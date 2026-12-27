import { body, param } from 'express-validator';

const THREAT_CATEGORIES = [
  'Data Breach',
  'Ransomware',
  'Unauthorized Access',
  'Service Outage',
  'Compliance Violation',
  'Insider Threat',
] as const;

const RISK_STATUSES = ['Open', 'Mitigating', 'Accepted', 'Closed'] as const;

export const riskIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid risk ID'),
];

export const createRiskValidator = [
  body('title').trim().notEmpty().withMessage('Risk title is required'),
  body('asset').isMongoId().withMessage('Valid linked asset ID is required'),
  body('threatCategory')
    .optional()
    .isIn([...THREAT_CATEGORIES])
    .withMessage('Invalid threat category'),
  body('assetValue')
    .isFloat({ min: 0 })
    .withMessage('Asset value must be a non-negative number'),
  body('exposureFactor')
    .isFloat({ min: 0, max: 1 })
    .withMessage('Exposure Factor (EF) must be between 0 and 1'),
  body('aro')
    .isFloat({ min: 0 })
    .withMessage('Annualized Rate of Occurrence (ARO) must be >= 0'),
  body('mitigationPlan').optional().trim(),
];

export const updateRiskValidator = [
  ...riskIdParamValidator,
  body('title').optional().trim().notEmpty().withMessage('Risk title cannot be empty'),
  body('threatCategory')
    .optional()
    .isIn([...THREAT_CATEGORIES])
    .withMessage('Invalid threat category'),
  body('assetValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Asset value must be a non-negative number'),
  body('exposureFactor')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Exposure Factor (EF) must be between 0 and 1'),
  body('aro')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Annualized Rate of Occurrence (ARO) must be >= 0'),
  body('status')
    .optional()
    .isIn([...RISK_STATUSES])
    .withMessage('Invalid risk status'),
  body('mitigationPlan').optional().trim(),
];

export const updateRiskStatusValidator = [
  ...riskIdParamValidator,
  body('status')
    .isIn([...RISK_STATUSES])
    .withMessage('Invalid risk status'),
];

import { body, param } from 'express-validator';

const ASSET_TYPES = [
  'Database',
  'Server',
  'Application',
  'Cloud Storage',
  'Endpoint',
  'Network Device',
  'Document',
] as const;

const CLASSIFICATIONS = [
  'Restricted',
  'Confidential',
  'Internal',
  'Public',
  'Unclassified',
] as const;

export const assetIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid asset ID'),
];

export const createAssetValidator = [
  body('name').trim().notEmpty().withMessage('Asset name is required'),
  body('assetType')
    .optional()
    .isIn([...ASSET_TYPES])
    .withMessage('Invalid asset type'),
  body('owner').trim().notEmpty().withMessage('Asset owner is required'),
  body('department').optional().trim(),
  body('classification')
    .optional()
    .isIn([...CLASSIFICATIONS])
    .withMessage('Invalid classification level'),
  body('sensitivityScore')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Sensitivity score must be between 1 and 5'),
  body('assetValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Asset value must be a positive number'),
  body('description').optional().trim(),
];

export const updateAssetValidator = [
  ...assetIdParamValidator,
  body('name').optional().trim().notEmpty().withMessage('Asset name cannot be empty'),
  body('assetType')
    .optional()
    .isIn([...ASSET_TYPES])
    .withMessage('Invalid asset type'),
  body('owner').optional().trim().notEmpty().withMessage('Asset owner cannot be empty'),
  body('department').optional().trim(),
  body('classification')
    .optional()
    .isIn([...CLASSIFICATIONS])
    .withMessage('Invalid classification level'),
  body('sensitivityScore')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Sensitivity score must be between 1 and 5'),
  body('assetValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Asset value must be a positive number'),
  body('description').optional().trim(),
];

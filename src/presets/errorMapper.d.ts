/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

import { Request } from 'express';
import { AppError } from '../errors/AppError';

export function mapErrorNameToPreset(err: any, req?: Request, isDevEnvironment?: boolean): AppError
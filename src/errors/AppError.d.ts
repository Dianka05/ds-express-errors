/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

export class AppError extends Error {
    constructor(message: string, statusCode: number, isOperational?: boolean);
    statusCode: number;
    isOperational: boolean;
}
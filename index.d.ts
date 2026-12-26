/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

import { AppError } from './src/errors/AppError'

export * from './src/errors/AppError'
export * from './src/logger/logger'
export * from './src/middleware/errorHandler'
export * from './src/middleware/asyncHandler' 
export * from './src/presets/presets'
export * from './src/config/config'

export const Errors: {
    BadRequest(message?: string): AppError
    Unauthorized(message?: string): AppError
    PaymentRequired(message?: string): AppError
    Forbidden(message?: string): AppError
    NotFound(message?: string): AppError
    Conflict(message?: string): AppError
    TooManyRequests(message?: string): AppError
    InternalServerError(message?: string, isOperational?: boolean): AppError
    NotImplemented(message?: string): AppError
    BadGateway(message?: string): AppError
    ServiceUnavailable(message?: string): AppError
    UnprocessableContent(message?: string): AppError
    GatewayTimeout(message?: string): AppError
}
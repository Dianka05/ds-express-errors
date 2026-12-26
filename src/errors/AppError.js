/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

class AppError extends Error {
    constructor(message, statusCode, isOperational = true) {
        super(message)
        this.statusCode = statusCode
        this.isOperational = isOperational
        Error.captureStackTrace(this, this.constructor) // exclude constructor from stack trace
    }
}

module.exports = AppError
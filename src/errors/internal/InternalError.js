/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

class InternalError extends Error {
    constructor(message, code, caller) {
        super(message)
        this.name = this.constructor.name
        this.code = code || 'ERR_DS_EXPRESS_ERRORS_INTERNAL'

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, caller || this.constructor)
        }
    }
}

module.exports = InternalError
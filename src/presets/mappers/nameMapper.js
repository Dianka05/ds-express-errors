/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const HttpStatus = require("../../constants/httpStatus")
const { BadRequest } = require("../presets")

const nameMapper = (err, req, isDevEnvironment) => {
    const { name, message } = err

    if (name === 'CastError' && !isDevEnvironment) {
        return BadRequest(`Invalid value for field: ${err.path}`)
    }

    if (name === 'SyntaxError') {
        const isBadRequestCode = err.status === HttpStatus.BAD_REQUEST || err.statusCode === HttpStatus.BAD_REQUEST
        const isJsonError = message.includes('JSON')
        if (isBadRequestCode || isJsonError) {
            return BadRequest(isDevEnvironment ? message : "Invalid JSON format")        
        }
    }
}

module.exports = {nameMapper}
/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { safeStringify } = require("../../utils/safeStringify")
const { BadRequest, Conflict } = require("../presets")

const mongooseMapper = (err, req, isDevEnvironment) => {
    const { name, code } = err

    if (code === 11000 || code === 11001) { //MONGOOSE
        return Conflict(`Duplicate field value entered${isDevEnvironment ? ": "+ safeStringify(err.keyValue).replace(/"/g, '') : ''}`)
    } else if (name === 'ValidationError' && err.errors) {
        const {errors} = err
        const formattedMessage = Object.values(errors)
            .map(e => {
                return `${e.message} = [Value]: "${e.value}"`
            }).join('; ')
        const formattedMessageProd = Object.values(errors)
            .map(e => {
                return e.message
            }).join('; ')
        return BadRequest(`${isDevEnvironment ? formattedMessage : formattedMessageProd}`)
    } else if (name === 'CastError') {
        return BadRequest(`${isDevEnvironment ? `${name}: ` + err.message : 'Invalid value provided'}`)
    }
}

module.exports = {mongooseMapper}
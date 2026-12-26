/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { config } = require("../../config/config")
const { checkIsDebug } = require("../../config/config")
const { logDebug } = require("../../logger/logger")
const { BadRequest } = require("../presets")

const zodMapper = (err, req) => {

    const zodErrorClass = config?.errorClasses?.Zod;
    if (zodErrorClass && err instanceof zodErrorClass.ZodError) {
        return sendResponseForMappedError(err, req)
    }

    if (Array.isArray(err.issues) && err.issues[0]?.path) {
        return sendResponseForMappedError(err, req)
    }
}

const sendResponseForMappedError = (err, req) => {
    const formattedMessages = getFormattedMessage(err)

    checkIsDebug() && logDebug(`Zod validation error issues: ${formattedMessages}`, req)

    return BadRequest(`[Validation error]: ${formattedMessages}`)
}

const getFormattedMessage = (err) => {
    const formattedMessages = err.issues.map(issue => {
        const path = issue.path.join('.')
        return `${path ? path + ': '  : ''}${issue.message}`
    }).join('; ')

    return formattedMessages
}



module.exports = {zodMapper}
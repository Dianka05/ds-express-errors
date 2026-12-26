/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { config } = require("../config/config")
const { checkIsDebug } = require("../config/config")
const { logWarning, logDebug } = require("../logger/logger")
const { safeStringify } = require("../utils/safeStringify")
const { customMapper } = require("./mappers/customMapper")
const { expressValidatorMapper } = require("./mappers/expressValidatorMapper")
const { joiMapper } = require("./mappers/joiMapper")
const { mongooseMapper } = require("./mappers/mongooseMapper")
const { nameMapper } = require("./mappers/nameMapper")
const { jwtMapper } = require("./mappers/jwtMapper")
const { prismaMapper } = require("./mappers/prismaMapper")
const { sequelizeMapper } = require("./mappers/sequelizeMapper")
const { zodMapper } = require("./mappers/zodMapper")
const { presetErrors, InternalServerError } = require("./presets")

const allMappers = {
    zod: zodMapper,
    joi: joiMapper,
    mongoose: mongooseMapper,
    prisma: prismaMapper,
    sequelize: sequelizeMapper,
    expressValidator: expressValidatorMapper,
    jwt: jwtMapper
};

const mapErrorNameToPreset = (err, req, isDevEnvironment) => {

    if (!err || typeof err !== 'object') {
        logWarning(`Non-object error received in mapErrorNameToPreset: ${safeStringify(err)}`, req)
        return InternalServerError(isDevEnvironment ? `Non-object error received: ${safeStringify(err)}` : "An unexpected error occurred.")
    }

    const { name, code, message } = err
    const saveMessage = isDevEnvironment ? message : "An unexpected error occurred."

    const getActiveMappers = () => {
        const needMappers = config?.needMappers
        if (needMappers === null && !Array.isArray(needMappers)) {
            return Object.values(allMappers)
        }

        return needMappers.map(n => allMappers[n]).filter(Boolean)
    }

    const mappers = getActiveMappers()
    
    const mapperFuncCustom = customMapper(err, req)
    if (mapperFuncCustom) return mapperFuncCustom

    for (const mapper of mappers) {
        const mapperFunc = mapper(err, req, isDevEnvironment)
        if (mapperFunc) return mapperFunc
    }

    const mapperFuncName = nameMapper(err, req, isDevEnvironment)
    if (mapperFuncName) return mapperFuncName

    const presetError = presetErrors[name]

    if (presetError) {
        return presetError(`${name}: ${saveMessage}`)
    }
    if (isDevEnvironment || checkIsDebug()) {
        logDebug(`[Unknown error mapping]: => Name: ${name}, ${code ? `| Code: ${code}`: ''}, | Message: ${saveMessage}`, req)
    }
    
    return InternalServerError(saveMessage)
}

module.exports = {mapErrorNameToPreset}
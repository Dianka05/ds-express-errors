import { config, checkIsDebug } from '../config/config'
import { Request } from 'express'
import AppError from '../errors/AppError'
import safeStringify from '../utils/safeStringify'
import { InternalServerError, presetErrors } from './presets'
import { logDebug, logWarning } from './../logger/logger'
import zodMapper from './mappers/zodMapper'
import joiMapper from './mappers/joiMapper'
import mongooseMapper from './mappers/mongooseMapper'
import prismaMapper from './mappers/prismaMapper'
import sequelizeMapper from './mappers/sequelizeMapper'
import expressValidatorMapper from './mappers/expressValidatorMapper'
import jwtMapper from './mappers/jwtMapper'
import customMapper from './mappers/customMapper'
import nameMapper from './mappers/nameMapper'

const allMappers: Record<string, Function> = {
    zod: zodMapper,
    joi: joiMapper,
    mongoose: mongooseMapper,
    prisma: prismaMapper,
    sequelize: sequelizeMapper,
    expressValidator: expressValidatorMapper,
    jwt: jwtMapper,
}
const mapErrorNameToPreset = (
    err: any,
    req: Request,
    isDevEnvironment?: boolean,
): AppError => {
    if (!err || typeof err !== 'object') {
        logWarning(
            `Non-object error received in mapErrorNameToPreset: ${safeStringify(err)}`,
            req,
        )
        return InternalServerError(
            isDevEnvironment
                ? `Non-object error received: ${safeStringify(err)}`
                : 'An unexpected error occurred.',
        )
    }

    const { name, code, message } = err
    const saveMessage = isDevEnvironment
        ? message
        : 'An unexpected error occurred.'

    const getActiveMappers = () => {
        const needMappers = config?.needMappers
        if (!needMappers) {
            return
        }
        if (needMappers === null && !Array.isArray(needMappers)) {
            return Object.values(allMappers)
        }

        return needMappers.map((n: string) => allMappers[n]).filter(Boolean)
    }

    const mappers = getActiveMappers()

    const mapperFuncCustom = customMapper(err, req)
    if (mapperFuncCustom) return mapperFuncCustom

    if (mappers) {
        for (const mapper of mappers) {
            const mapperFunc = mapper(err, req, isDevEnvironment)
            if (mapperFunc) return mapperFunc
        }
    }

    const mapperFuncName = nameMapper(err, req, isDevEnvironment)
    if (mapperFuncName) return mapperFuncName

    const presetError = presetErrors[name]

    if (presetError) {
        return presetError(`${name}: ${saveMessage}`)
    }
    if (isDevEnvironment || checkIsDebug()) {
        logDebug(
            `[Unknown error mapping]: => Name: ${name}, ${code ? `| Code: ${code}` : ''}, | Message: ${saveMessage}`,
            req,
        )
    }

    return InternalServerError(saveMessage)
}

export default mapErrorNameToPreset
